// ============================================================
// GuideNX Recruit — sign-cv-url Edge Function
// Generates a 5-minute signed download URL for active admins only
// and logs every download to audit_log.
// ============================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { apiError, getCorsHeaders, getServiceClient, json } from '../_shared/common.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: getCorsHeaders(req) });
  if (req.method !== 'POST') return apiError(req, 405, 'METHOD_NOT_ALLOWED', 'Only POST is supported.');

  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) return apiError(req, 401, 'UNAUTHORIZED', 'Missing access token.');

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false }
  });

  const { data: userData, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userData?.user) return apiError(req, 401, 'UNAUTHORIZED', 'Invalid or expired session.');

  const sb = getServiceClient();
  const { data: admin } = await sb
    .from('admin_users')
    .select('id, email, is_active')
    .eq('id', userData.user.id)
    .maybeSingle();

  if (!admin || !admin.is_active) {
    return apiError(req, 403, 'FORBIDDEN', 'Active admin access required.');
  }

  try {
    const body = await req.json();
    const applicationId = String(body.application_id || '').trim();
    if (!applicationId) return apiError(req, 400, 'VALIDATION_ERROR', 'Missing application_id.');

    const { data: app } = await sb
      .from('applications')
      .select('id, cv_file_path, cv_original_name')
      .eq('id', applicationId)
      .maybeSingle();

    if (!app || !app.cv_file_path) {
      return apiError(req, 404, 'NOT_FOUND', 'CV file not found.');
    }

    const { data: signed, error: signErr } = await sb.storage
      .from('candidate-cvs')
      .createSignedUrl(app.cv_file_path, 300, { download: app.cv_original_name || true });

    if (signErr || !signed) throw signErr || new Error('Signed URL failed.');

    await sb.from('audit_log').insert({
      actor_id: admin.id,
      actor_email: admin.email,
      action: 'cv.downloaded',
      entity_type: 'application',
      entity_id: app.id,
      details: { file_name: app.cv_original_name }
    });

    return json(req, 200, {
      download_url: signed.signedUrl,
      file_name: app.cv_original_name,
      expires_in_seconds: 300
    });
  } catch (err) {
    console.error('sign-cv-url error:', err);
    return apiError(req, 500, 'INTERNAL', 'Could not generate download link.');
  }
});
