# GuideNX Recruit — Two Separate Supabase Databases Setup

This website uses **two completely independent Supabase projects** so job listings and candidate resumes stay strictly separated:

| Database | Folder | Purpose |
|---|---|---|
| **DB #1 — Jobs DB** | [`db1-jobs/`](./db1-jobs/) | Website open positions (`jobs` + `admin_users`). Powers `#openings`, `#job/<ref>`, and `/admin.html`. |
| **DB #2 — Applications & Resumes DB** | [`db2-applications/`](./db2-applications/) | Candidate applications (*Apply Now*) + general CV drops (*Drop Your CV*) + private `candidate-cvs` bucket + email alerts to `hr@guidenx.com` + optional RecruitPro webhook. |

---

## Setup (5 Minutes Total)

### Project #1 — Jobs DB
1. Create a Supabase project (e.g. `guidenx-jobs`).
2. In **SQL Editor**, paste and run:
   - `supabase/db1-jobs/schema.sql`
   - `supabase/db1-jobs/seed.sql` *(optional — seeds initial 9 positions)*
3. In **Authentication → Users → Add user**, create Sweety's login (disable public sign-ups), copy the **User UUID**, and run:
   ```sql
   insert into public.admin_users (id, email, display_name, is_active)
   values ('PASTE-USER-UUID', 'hr@guidenx.com', 'Sweety Vasani', true);
   ```
4. Copy **Project URL** + **anon public key**.

### Project #2 — Applications & Resumes DB
1. Create a second Supabase project (e.g. `guidenx-applications`).
2. In **SQL Editor**, paste and run:
   - `supabase/db2-applications/schema.sql`
3. Deploy the 2 Edge Functions **to Project #2**:
   ```bash
   supabase login
   supabase link --project-ref YOUR_APPS_PROJECT_REF

   supabase secrets set \
     SUPABASE_SERVICE_ROLE_KEY=YOUR_APPS_SERVICE_ROLE_KEY \
     RESEND_API_KEY=YOUR_RESEND_API_KEY \
     RESEND_FROM_EMAIL="GuideNX Recruit <notifications@guidenx.com>" \
     ADMIN_ALERT_EMAIL=hr@guidenx.com \
     RECRUITPRO_WEBHOOK_URL=https://YOUR-RECRUITPRO-ENDPOINT \
     RECRUITPRO_API_KEY=YOUR_RECRUITPRO_API_KEY \
     ALLOWED_ORIGINS=https://guidenx.vercel.app,https://recruit.guidenx.com,http://127.0.0.1:4173

   supabase functions deploy submit-application
   supabase functions deploy submit-inquiry
   ```
4. Copy **Project URL** + **anon public key**.

---

### Connect BOTH Databases in ONE File
Open [`assets/js/config.js`](../assets/js/config.js) and paste both pairs:
```js
window.GUIDENX_CONFIG = {
  // DATABASE 1: Jobs DB
  jobsSupabaseUrl: 'https://YOUR-JOBS-PROJECT.supabase.co',
  jobsSupabaseAnonKey: 'YOUR-JOBS-ANON-KEY',

  // DATABASE 2: Applications & Resumes DB
  appsSupabaseUrl: 'https://YOUR-APPS-PROJECT.supabase.co',
  appsSupabaseAnonKey: 'YOUR-APPS-ANON-KEY',

  consentVersion: 'privacy-v1-2026-12'
};
```
Commit & push — **https://guidenx.vercel.app/** and **https://guidenx.vercel.app/admin.html** go live instantly!
