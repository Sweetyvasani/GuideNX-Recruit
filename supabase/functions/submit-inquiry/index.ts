// ============================================================
// GuideNX Recruit — submit-inquiry Edge Function
// Handles:
//   - general (employer hiring requirement from #contact)
//   - psychometric_early_access (waitlist from #psychometric-portal / modal)
// ============================================================
import {
  apiError,
  escHtml,
  getClientIp,
  getCorsHeaders,
  getServiceClient,
  isValidEmail,
  json,
  queueAndSendEmail,
  verifyTurnstile
} from '../_shared/common.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: getCorsHeaders(req) });
  if (req.method !== 'POST') return apiError(req, 405, 'METHOD_NOT_ALLOWED', 'Only POST is supported.');

  const sb = getServiceClient();

  try {
    const body = await req.json();

    // Honeypot trap
    if (body.website && String(body.website).trim() !== '') {
      return json(req, 200, { inquiry_id: 'ignored', status: 'new', message: 'Thank you.' });
    }

    const ip = getClientIp(req);
    const okTurnstile = await verifyTurnstile(body.turnstile_token, ip);
    if (!okTurnstile) {
      return apiError(req, 403, 'TURNSTILE_FAILED', 'Spam check failed. Please refresh and try again.');
    }

    const allowedIp = await sb.rpc('check_rate_limit', { p_key: `inq_ip:${ip}`, p_limit: 8, p_window_seconds: 3600 });
    if (allowedIp.data === false) {
      return apiError(req, 429, 'RATE_LIMITED', 'Too many inquiries from this network. Please try again later.');
    }

    const inquiryType = body.inquiry_type === 'psychometric_early_access' ? 'psychometric_early_access' : 'general';
    const name = String(body.name || '').trim();
    const company = String(body.company || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = body.phone ? String(body.phone).trim() : null;
    const roleTitle = String(body.role_title || '').trim();
    const message = String(body.message || '').trim().slice(0, 4000);
    const sourcePage = String(body.source_page || '#contact').trim().slice(0, 80);
    const consent = body.consent !== false; // true when checked or legacy omitted
    const consentVersion = String(body.consent_version || 'privacy-v1-2026-12').trim();

    const fields: Record<string, string> = {};
    if (name.length < 2 || name.length > 120) fields.name = 'Enter your name.';
    if (!isValidEmail(email)) fields.email = 'Enter a valid work email.';
    if (!company) fields.company = 'Enter your company name.';
    if (!consent) fields.consent = 'Please confirm privacy consent.';
    if (Object.keys(fields).length) {
      return apiError(req, 400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', fields);
    }

    const { data: inq, error } = await sb.from('hiring_inquiries').insert({
      inquiry_type: inquiryType,
      name,
      company,
      email,
      phone,
      role_title: roleTitle || (inquiryType === 'psychometric_early_access' ? 'Psychometric Assessment Portal' : null),
      message: message || null,
      status: 'new',
      source_page: sourcePage,
      consent_at: new Date().toISOString(),
      consent_version: consentVersion,
      submitted_ip: ip
    }).select('id').single();

    if (error || !inq) throw error || new Error('Insert failed.');

    const hrEmail = Deno.env.get('ADMIN_ALERT_EMAIL') || 'hr@guidenx.com';
    const isWaitlist = inquiryType === 'psychometric_early_access';

    // Admin alert
    await queueAndSendEmail(sb, {
      template: 'admin_new_inquiry',
      to: hrEmail,
      replyTo: email,
      subject: isWaitlist
        ? `Psychometric early access — ${company}`
        : `New hiring requirement — ${roleTitle || 'Mandate'} · ${company}`,
      text: `Type: ${inquiryType}\nName: ${name}\nCompany: ${company}\nEmail: ${email}\nRole: ${roleTitle || '-'}\nSource: ${sourcePage}\n\n${message || '-'}`,
      html: `<p><strong>Type:</strong> ${escHtml(inquiryType)}<br/>
        <strong>Name:</strong> ${escHtml(name)}<br/>
        <strong>Company:</strong> ${escHtml(company)}<br/>
        <strong>Email:</strong> ${escHtml(email)}<br/>
        <strong>Role:</strong> ${escHtml(roleTitle || '-')}<br/>
        <strong>Source:</strong> ${escHtml(sourcePage)}</p>
        <p>${escHtml(message || 'No additional brief provided.').replace(/\n/g, '<br/>')}</p>`,
      payload: { inquiryType, company, roleTitle },
      relatedInquiryId: inq.id
    });

    // Confirmation email
    await queueAndSendEmail(sb, {
      template: isWaitlist ? 'psychometric_waitlist_confirmation' : 'employer_confirmation',
      to: email,
      replyTo: hrEmail,
      subject: isWaitlist
        ? "You're on the list — GuideNX Psychometric Assessment Portal"
        : 'Thank you — your hiring requirement is with GuideNX Recruit',
      text: isWaitlist
        ? `Dear ${name},\n\nThank you for registering your interest in the GuideNX Psychometric Assessment Portal. We will notify you before launch with early-access details.\n\nWarm regards,\nGuideNX Recruit`
        : `Dear ${name},\n\nThank you for sharing your requirement${roleTitle ? ` for ${roleTitle}` : ''} with GuideNX Recruit. A consultant will respond within two business days.\n\nWarm regards,\nGuideNX Recruit`,
      html: isWaitlist
        ? `<p>Dear ${escHtml(name)},</p><p>Thank you for registering your interest in the <strong>GuideNX Psychometric Assessment Portal</strong>. You are on our early-access list, and we will write to you before launch.</p><p>Warm regards,<br/>GuideNX Recruit</p>`
        : `<p>Dear ${escHtml(name)},</p><p>Thank you for sharing your requirement${roleTitle ? ` for <strong>${escHtml(roleTitle)}</strong>` : ''} with GuideNX Recruit. A consultant from our team will respond within two business days.</p><p>Warm regards,<br/>GuideNX Recruit</p>`,
      payload: { inquiryType, company },
      relatedInquiryId: inq.id
    });

    return json(req, 201, {
      inquiry_id: inq.id,
      inquiry_type: inquiryType,
      status: 'new',
      message: isWaitlist
        ? "You're on the early-access list for the Psychometric Assessment Portal."
        : 'Thank you. Our team will respond within two business days.'
    });
  } catch (err) {
    console.error('submit-inquiry error:', err);
    return apiError(req, 500, 'INTERNAL', 'Could not submit inquiry. Please try again.');
  }
});
