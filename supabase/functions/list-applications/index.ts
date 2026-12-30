// ============================================================
// GuideNX Recruit — list-applications Edge Function (DB #2)
// Securely lets signed-in admins from /admin.html view submitted
// resumes & download PDF/DOC/DOCX files via 5-min signed URLs.
//
// Cross-DB auth: verifies the admin's DB #1 (Jobs) JWT directly
// against DB #1 /auth/v1/user + public.admin_users (is_active=true).
// ZERO extra secrets needed!
// ============================================================
import {
  apiError,
  getCorsHeaders,
  getServiceClient,
  json
} from '../_shared/common.ts';

async function verifyJobsAdmin(token: string): Promise<string | null> {
  const jobsUrl = (Deno.env.get('JOBS_SUPABASE_URL') || '').replace(/\/+$/, '');
  const jobsAnon = Deno.env.get('JOBS_SUPABASE_ANON_KEY') || '';
  if (!jobsUrl || !jobsAnon) return null;

  try {
    // 1. Validate JWT directly with DB #1 Auth
    const userRes = await fetch(`${jobsUrl}/auth/v1/user`, {
      headers: {
        apikey: jobsAnon,
        Authorization: `Bearer ${token}`
      }
    });
    if (!userRes.ok) return null;
    const user = await userRes.json();
    if (!user?.id) return null;

    // 2. Confirm user is an active admin in DB #1 public.admin_users (RLS allows self-read)
    const adminRes = await fetch(
      `${jobsUrl}/rest/v1/admin_users?select=id,email,is_active&id=eq.${encodeURIComponent(user.id)}&is_active=eq.true`,
      {
        headers: {
          apikey: jobsAnon,
          Authorization: `Bearer ${token}`
        }
      }
    );
    if (!adminRes.ok) return null;
    const rows = await adminRes.json();
    if (!Array.isArray(rows) || rows.length === 0) return null;
    return String(rows[0].email || user.email || 'admin');
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: getCorsHeaders(req) });
  if (req.method !== 'POST' && req.method !== 'GET') {
    return apiError(req, 405, 'METHOD_NOT_ALLOWED', 'Only GET or POST is supported.');
  }

  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) return apiError(req, 401, 'UNAUTHORIZED', 'Missing admin session token.');

  const adminEmail = await verifyJobsAdmin(token);
  if (!adminEmail) return apiError(req, 403, 'FORBIDDEN', 'Active admin login required.');

  const sb = getServiceClient();

  try {
    const { data, error } = await sb
      .from('applications')
      .select('id, source, job_reference, job_title, status, cv_file_path, cv_original_name, cv_size_bytes, created_at, candidates(full_name, email, phone, current_title, experience_years)')
      .neq('status', 'pending_upload')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) throw error;

    const items = await Promise.all((data || []).map(async (a: Record<string, unknown>) => {
      let downloadUrl: string | null = null;
      const filePath = a.cv_file_path as string | null;
      const origName = (a.cv_original_name as string | null) || 'resume.pdf';
      if (filePath) {
        const { data: signed } = await sb.storage
          .from('candidate-cvs')
          .createSignedUrl(filePath, 300, { download: origName });
        downloadUrl = signed?.signedUrl || null;
      }
      const cand = a.candidates as {
        full_name?: string; email?: string; phone?: string;
        current_title?: string; experience_years?: number | null;
      } | null;

      return {
        id: a.id,
        reference: 'GNX-APP-' + String(a.id || '').slice(0, 6).toUpperCase(),
        source: a.source,
        job_reference: a.job_reference || null,
        job_title: a.job_title || null,
        status: a.status,
        cv_original_name: origName,
        cv_size_kb: a.cv_size_bytes ? Math.round(Number(a.cv_size_bytes) / 1024) : 0,
        cv_download_url: downloadUrl,
        created_at: a.created_at,
        candidate_name: cand?.full_name || 'Candidate',
        email: cand?.email || '',
        phone: cand?.phone || '',
        current_title: cand?.current_title || '',
        experience_years: cand?.experience_years ?? null
      };
    }));

    return json(req, 200, { applications: items, count: items.length });
  } catch (err) {
    console.error('list-applications error:', err);
    return apiError(req, 500, 'INTERNAL', 'Could not load submitted resumes.');
  }
});
