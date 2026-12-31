// ============================================================
// GuideNX Recruit — Shared Edge Function utilities (Deno)
// ============================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const MAX_CV_BYTES = 10 * 1024 * 1024; // 10 MB
export const ALLOWED_CV_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]);

export function getServiceClient() {
  const url = Deno.env.get('SUPABASE_URL') || '';
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  return createClient(url, key, { auth: { persistSession: false } });
}

export function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') || '';
  const rawAllowed = Deno.env.get('ALLOWED_ORIGINS') ||
    'https://recruit.guidenx.com,http://127.0.0.1:4173,http://localhost:4173';
  const allowed = rawAllowed.split(',').map(s => s.trim()).filter(Boolean);
  const isVercelPreview = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin);
  const allowOrigin = allowed.includes(origin) || isVercelPreview ? origin : allowed[0] || 'https://recruit.guidenx.com';

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin'
  };
}

export function json(req: Request, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' }
  });
}

export function apiError(
  req: Request,
  status: number,
  code: string,
  message: string,
  fields?: Record<string, string>
): Response {
  return json(req, status, { error: { code, message, ...(fields ? { fields } : {}) } });
}

export function escHtml(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c] || c));
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for') || '';
  return fwd.split(',')[0].trim() || req.headers.get('cf-connecting-ip') || '0.0.0.0';
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

export async function verifyTurnstile(token: string | undefined, ip: string): Promise<boolean> {
  const secret = Deno.env.get('TURNSTILE_SECRET_KEY') || '';
  // Allow dev/staging without Turnstile only when secret is not configured.
  if (!secret) return true;
  if (!token) return false;
  try {
    const fd = new FormData();
    fd.append('secret', secret);
    fd.append('response', token);
    fd.append('remoteip', ip);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: fd
    });
    const out = await res.json();
    return Boolean(out?.success);
  } catch {
    return false;
  }
}

export async function queueAndSendEmail(
  sb: ReturnType<typeof getServiceClient>,
  params: {
    template: string;
    to: string;
    replyTo?: string;
    subject: string;
    html: string;
    text: string;
    payload?: Record<string, unknown>;
    relatedApplicationId?: string;
    relatedInquiryId?: string;
  }
): Promise<void> {
  const { data: outbox } = await sb.from('email_outbox').insert({
    template: params.template,
    to_email: params.to,
    reply_to: params.replyTo || null,
    subject: params.subject,
    payload: params.payload || {},
    status: 'queued',
    attempts: 1,
    related_application_id: params.relatedApplicationId || null,
    related_inquiry_id: params.relatedInquiryId || null
  }).select('id').single();

  const resendKey = Deno.env.get('RESEND_API_KEY') || '';
  const fromEmail = Deno.env.get('RESEND_FROM_EMAIL') || 'GuideNX Recruit <notifications@guidenx.com>';
  if (!resendKey) return;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [params.to],
        reply_to: params.replyTo || undefined,
        subject: params.subject,
        html: params.html,
        text: params.text
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.message || `Resend HTTP ${res.status}`);
    if (outbox?.id) {
      await sb.from('email_outbox').update({
        status: 'sent',
        provider_id: data?.id || null,
        sent_at: new Date().toISOString()
      }).eq('id', outbox.id);
    }
  } catch (err) {
    if (outbox?.id) {
      await sb.from('email_outbox').update({
        status: 'failed',
        error: String(err instanceof Error ? err.message : err)
      }).eq('id', outbox.id);
    }
  }
}
