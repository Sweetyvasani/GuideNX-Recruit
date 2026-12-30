// ============================================================
// GuideNX Recruit — submit-application Edge Function
// Runs on DATABASE 2 (Applications & Resumes DB — standalone!).
// Does NOT depend on Jobs DB; accepts job_reference & job_title
// directly from the website.
//
// Routes:
//   POST /functions/v1/submit-application/init
//   POST /functions/v1/submit-application/confirm
// ============================================================
import {
  ALLOWED_CV_MIMES,
  MAX_CV_BYTES,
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

function fileExt(name: string, mime: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith('.docx') || mime.includes('wordprocessingml')) return 'docx';
  if (lower.endsWith('.doc') || mime === 'application/msword') return 'doc';
  return 'pdf';
}

function matchesMagicBytes(bytes: Uint8Array, mime: string): boolean {
  if (bytes.length < 4) return false;
  if (mime === 'application/pdf') {
    return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46; // %PDF
  }
  if (mime.includes('wordprocessingml')) {
    return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04; // PK\x03\x04
  }
  if (mime === 'application/msword') {
    return bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0; // OLE2
  }
  return false;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: getCorsHeaders(req) });
  if (req.method !== 'POST') return apiError(req, 405, 'METHOD_NOT_ALLOWED', 'Only POST is supported.');

  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '');
  const sb = getServiceClient();

  try {
    const body = await req.json();

    /* -------------------- STEP 1: INIT -------------------- */
    if (path.endsWith('/init')) {
      // Honeypot check
      if (body.website && String(body.website).trim() !== '') {
        return json(req, 200, { application_id: 'ignored', upload: null });
      }

      const ip = getClientIp(req);
      const okTurnstile = await verifyTurnstile(body.turnstile_token, ip);
      if (!okTurnstile) {
        return apiError(req, 403, 'TURNSTILE_FAILED', 'Spam check failed. Please refresh and try again.');
      }

      const allowedIp = await sb.rpc('check_rate_limit', { p_key: `app_ip:${ip}`, p_limit: 10, p_window_seconds: 3600 });
      if (allowedIp.data === false) {
        return apiError(req, 429, 'RATE_LIMITED', 'Too many submissions from this network. Please try again later.');
      }

      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const phone = body.phone ? String(body.phone).trim() : null;
      const currentRole = String(body.current_role || '').trim();
      const expYears = body.experience_years === '' || body.experience_years == null ? null : Number(body.experience_years);
      const jobReference = body.job_reference ? String(body.job_reference).trim().slice(0, 40) : null;
      const jobTitle = body.job_title ? String(body.job_title).trim().slice(0, 160) : null;
      const consent = body.consent === true;
      const consentVersion = String(body.consent_version || 'privacy-v1-2026-12').trim();
      const file = body.file || {};
      const fileName = String(file.name || '').trim();
      const mimeType = String(file.mime_type || '').trim();
      const sizeBytes = Number(file.size_bytes || 0);

      const fields: Record<string, string> = {};
      if (name.length < 2 || name.length > 120) fields.name = 'Enter your full name.';
      if (!isValidEmail(email)) fields.email = 'Enter a valid email address.';
      if (!consent) fields.consent = 'Please confirm confidentiality consent.';
      if (expYears !== null && (Number.isNaN(expYears) || expYears < 0 || expYears > 60)) {
        fields.experience_years = 'Enter a valid number of years (0–60).';
      }
      if (!fileName || !ALLOWED_CV_MIMES.has(mimeType)) {
        fields.file = 'Upload a PDF, DOC, or DOCX file.';
      }
      if (!sizeBytes || sizeBytes > MAX_CV_BYTES) {
        return apiError(req, 413, 'FILE_INVALID', 'CV must be 10 MB or smaller.');
      }
      if (Object.keys(fields).length) {
        return apiError(req, 400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', fields);
      }

      // Upsert candidate by email
      const { data: candidate, error: candErr } = await sb
        .from('candidates')
        .upsert({
          full_name: name,
          email,
          phone,
          current_title: currentRole || null,
          experience_years: expYears
        }, { onConflict: 'email' })
        .select('id')
        .single();
      if (candErr || !candidate) throw candErr || new Error('Candidate upsert failed.');

      const isJobApply = Boolean(jobReference || jobTitle);
      const { data: app, error: appErr } = await sb
        .from('applications')
        .insert({
          candidate_id: candidate.id,
          source: isJobApply ? 'job_application' : 'talent_pool',
          job_reference: jobReference,
          job_title: jobTitle,
          status: 'pending_upload',
          cv_original_name: fileName.slice(0, 200),
          cv_mime_type: mimeType,
          cv_size_bytes: sizeBytes,
          consent_version: consentVersion,
          submitted_ip: ip,
          user_agent: (req.headers.get('user-agent') || '').slice(0, 300)
        })
        .select('id')
        .single();

      if (appErr) {
        if (appErr.code === '23505') {
          return apiError(req, 409, 'ALREADY_APPLIED', 'You have already applied for this role.');
        }
        throw appErr;
      }

      const now = new Date();
      const yyyy = now.getUTCFullYear();
      const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
      const ext = fileExt(fileName, mimeType);
      const storagePath = `${isJobApply ? 'applications' : 'talent-pool'}/${yyyy}/${mm}/${app.id}/${crypto.randomUUID()}.${ext}`;

      const { data: signed, error: signErr } = await sb.storage
        .from('candidate-cvs')
        .createSignedUploadUrl(storagePath);
      if (signErr || !signed) throw signErr || new Error('Signed upload URL failed.');

      await sb.from('applications').update({ cv_file_path: storagePath }).eq('id', app.id);

      return json(req, 201, {
        application_id: app.id,
        upload: {
          signed_url: signed.signedUrl,
          path: storagePath,
          expires_in_seconds: 600
        }
      });
    }

    /* -------------------- STEP 3: CONFIRM -------------------- */
    if (path.endsWith('/confirm')) {
      const applicationId = String(body.application_id || '').trim();
      if (!applicationId) return apiError(req, 400, 'VALIDATION_ERROR', 'Missing application_id.');

      const { data: app, error: appErr } = await sb
        .from('applications')
        .select('id, status, source, job_reference, job_title, cv_file_path, cv_original_name, cv_mime_type, candidates(full_name, email, phone, current_title, experience_years)')
        .eq('id', applicationId)
        .maybeSingle();

      if (appErr || !app) return apiError(req, 404, 'NOT_FOUND', 'Application not found.');
      const shortRef = 'GNX-APP-' + app.id.slice(0, 6).toUpperCase();

      if (app.status !== 'pending_upload') {
        return json(req, 200, {
          application_id: app.id,
          reference: shortRef,
          job_reference: app.job_reference || null,
          status: app.status,
          message: 'Thank you. Your CV has already been received.'
        });
      }

      if (!app.cv_file_path || !app.cv_mime_type) {
        return apiError(req, 400, 'FILE_INVALID', 'Upload path missing.');
      }

      const { data: fileBlob, error: dlErr } = await sb.storage.from('candidate-cvs').download(app.cv_file_path);
      if (dlErr || !fileBlob) {
        return apiError(req, 400, 'FILE_INVALID', 'Uploaded CV file could not be verified.');
      }

      const buf = new Uint8Array(await fileBlob.arrayBuffer());
      if (buf.byteLength === 0 || buf.byteLength > MAX_CV_BYTES || !matchesMagicBytes(buf, app.cv_mime_type)) {
        await sb.storage.from('candidate-cvs').remove([app.cv_file_path]);
        return apiError(req, 400, 'FILE_INVALID', 'Uploaded file did not match PDF/DOC/DOCX format.');
      }

      const cand = app.candidates as { full_name?: string; email?: string; phone?: string; current_title?: string; experience_years?: number } | null;
      const isJobApply = app.source === 'job_application' && Boolean(app.job_title);
      const roleLine = isJobApply ? `${app.job_title}${app.job_reference ? ` (${app.job_reference})` : ''}` : 'Talent Pool (General CV Drop)';
      const sizeKb = Math.round(buf.byteLength / 1024);

      // Optional RecruitPro webhook forwarding
      const rpUrl = Deno.env.get('RECRUITPRO_WEBHOOK_URL') || '';
      const rpKey = Deno.env.get('RECRUITPRO_API_KEY') || '';
      let synced = false;
      if (rpUrl) {
        try {
          const { data: cvLink } = await sb.storage
            .from('candidate-cvs')
            .createSignedUrl(app.cv_file_path, 86400, { download: app.cv_original_name || true });
          const headers: Record<string, string> = { 'Content-Type': 'application/json' };
          if (rpKey) headers['Authorization'] = `Bearer ${rpKey}`;
          const rpRes = await fetch(rpUrl, {
            method: 'POST',
            headers,
            body: JSON.stringify({
              source: isJobApply ? 'website_job_application' : 'website_drop_cv',
              reference: shortRef,
              job_role: app.job_title || null,
              job_reference: app.job_reference || null,
              name: cand?.full_name || '',
              email: cand?.email || '',
              phone: cand?.phone || '',
              current_role: cand?.current_title || '',
              experience_years: cand?.experience_years ?? null,
              cv_file_name: app.cv_original_name || '',
              cv_download_url: cvLink?.signedUrl || null,
              submitted_at: new Date().toISOString()
            })
          });
          synced = rpRes.ok;
        } catch (rpErr) {
          console.error('RecruitPro webhook error:', rpErr);
        }
      }

      await sb.from('applications').update({
        status: synced ? 'synced_recruitpro' : 'new',
        cv_size_bytes: buf.byteLength,
        consent_at: new Date().toISOString(),
        ...(synced ? { synced_at: new Date().toISOString() } : {})
      }).eq('id', app.id);

      const hrEmail = Deno.env.get('ADMIN_ALERT_EMAIL') || 'hr@guidenx.com';
      const adminSubject = isJobApply
        ? `New application received for "${app.job_title}"`
        : `New CV received — Talent Pool (${cand?.full_name || 'Candidate'})`;

      await queueAndSendEmail(sb, {
        template: 'admin_new_application',
        to: hrEmail,
        replyTo: cand?.email,
        subject: adminSubject,
        text: `Candidate: ${cand?.full_name}\nEmail: ${cand?.email}\nRole: ${cand?.current_title || '-'}\nExperience: ${cand?.experience_years ?? '-'} yrs\nType: ${roleLine}\nCV: ${app.cv_original_name} (${sizeKb} KB)\nRef: ${shortRef}\nRecruitPro sync: ${synced ? 'Created' : (rpUrl ? 'Check logs' : 'Pending webhook URL')}`,
        html: `<p><strong>${escHtml(adminSubject)}</strong></p>
          <p><strong>Candidate:</strong> ${escHtml(cand?.full_name)}<br/>
          <strong>Email:</strong> ${escHtml(cand?.email)}<br/>
          <strong>Current role:</strong> ${escHtml(cand?.current_title || '-')}<br/>
          <strong>Experience:</strong> ${escHtml(cand?.experience_years ?? '-')} years<br/>
          <strong>Type:</strong> ${escHtml(roleLine)}<br/>
          <strong>CV file:</strong> ${escHtml(app.cv_original_name)} (${sizeKb} KB)<br/>
          <strong>Reference:</strong> ${escHtml(shortRef)}<br/>
          <strong>RecruitPro sync:</strong> ${synced ? 'Candidate created' : (rpUrl ? 'Failed — check logs' : 'Not connected yet')}</p>`,
        payload: { shortRef, roleLine, synced },
        relatedApplicationId: app.id
      });

      if (cand?.email) {
        await queueAndSendEmail(sb, {
          template: 'candidate_confirmation',
          to: cand.email,
          replyTo: hrEmail,
          subject: `We've received your CV — GuideNX Recruit (${shortRef})`,
          text: `Dear ${cand.full_name},\n\nThank you for ${isJobApply ? `applying for ${roleLine}` : 'sharing your CV with GuideNX Recruit'}.\nReference: ${shortRef}\n\nOur team will review your profile confidentially.\n\nWarm regards,\nGuideNX Recruit\n${hrEmail}`,
          html: `<p>Dear ${escHtml(cand.full_name)},</p>
            <p>Thank you for ${isJobApply ? `applying for <strong>${escHtml(roleLine)}</strong>` : 'sharing your CV with GuideNX Recruit'}.</p>
            <p>Your CV (<strong>${escHtml(app.cv_original_name)}</strong>) has been received securely.<br/>Reference: <strong>${escHtml(shortRef)}</strong></p>
            <p>Our consultants review every profile confidentially.</p>
            <p>Warm regards,<br/>GuideNX Recruit · ${escHtml(hrEmail)}</p>`,
          payload: { shortRef, roleLine },
          relatedApplicationId: app.id
        });
      }

      return json(req, 201, {
        application_id: app.id,
        reference: shortRef,
        job_reference: app.job_reference || null,
        status: synced ? 'synced_recruitpro' : 'new',
        message: 'Thank you. Your CV has been received confidentially.'
      });
    }

    return apiError(req, 404, 'NOT_FOUND', 'Unknown endpoint. Use /init or /confirm.');
  } catch (err) {
    console.error('submit-application error:', err);
    return apiError(req, 500, 'INTERNAL', 'Something went wrong. Please try again.');
  }
});
