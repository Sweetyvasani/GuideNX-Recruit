/* ============================================================
   GuideNX Recruit — Dual Supabase Backend Config (Template)
   Add your own TWO separate Supabase project URLs + public
   publishable/anon keys below (or leave blank for preview mode):
     1) jobsSupabase* -> Database #1 (Open Positions & /admin.html)
     2) appsSupabase* -> Database #2 (Apply Now + Drop Your CV)

   SECURITY: Only PUBLIC publishable/anon keys belong here.
   NEVER put service_role keys, secret keys, Resend keys, or
   webhook secrets in frontend files or GitHub.
   ============================================================ */
window.GUIDENX_CONFIG = {
  // DATABASE #1 — Jobs DB (Admin Portal Add/Edit/Hide/Remove + #openings)
  jobsSupabaseUrl: '',
  jobsSupabaseAnonKey: '',

  // DATABASE #2 — Applications & Resumes DB (Optional if using apply.guidenx.com)
  appsSupabaseUrl: '',
  appsSupabaseAnonKey: '',

  // EXTERNAL APPLY SWITCH — LIVE (https://apply.guidenx.com/)
  // All "Drop Your CV" and "Apply Now" buttons open in the same tab.
  recruitProApplyEnabled: true,
  recruitProApplyUrl: 'https://apply.guidenx.com/',

  consentVersion: 'privacy-v1-2026-12'
};
