/* ============================================================
   GuideNX Recruit — Simple Open Positions Manager
   Only what is needed: Sign in -> Add / Edit / Hide / Remove roles.
   No dashboard, no ATS inbox — candidate processing stays in RecruitPro.
   ============================================================ */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  /* ---------- Canonical 16 Industries (matches redesign.js) ---------- */
  const INDUSTRIES = [
    'Aerospace & Defence',
    'Automotive & Auto Components',
    'Banking & Insurance',
    'Chemicals, Glass & Paints',
    'Consumer Products & FMCG',
    'Healthcare, Pharma & Life Sciences',
    'Education & Universities',
    'Engineering & Manufacturing',
    'Logistics & Supply Chain',
    'Media & Entertainment',
    'Metals, Minerals & Mining',
    'Oil, Gas & Petrochemicals',
    'IT & Software Services',
    'Construction & Infrastructure',
    'Professional Services',
    'Retail & E-Commerce'
  ];
  const JOB_TYPES = ['Full-Time', 'Part-Time', 'Contract', 'Interim'];

  /* ---------- Local Preview Seed (matches live website roles) ---------- */
  let jobs = [
    { id: 'job-1', reference_code: 'GNX-2401', title: 'Plant Head', location: 'Pune', work_mode: 'onsite', experience_label: '15–20 years', employment_type: 'Full-Time', sectors: ['Engineering & Manufacturing', 'Automotive & Auto Components'], is_featured: true, status: 'open', description: 'Lead multi-plant operations, P&L delivery, and lean transformation initiatives.', requirements: 'B.E./B.Tech in Mechanical or Industrial Engineering. 15–20 years in manufacturing leadership.' },
    { id: 'job-2', reference_code: 'GNX-2402', title: 'Chief Financial Officer (CFO)', location: 'Mumbai', work_mode: 'hybrid', experience_label: '18–25 years', employment_type: 'Full-Time', sectors: ['Banking & Insurance', 'Professional Services'], is_featured: true, status: 'open', description: 'Strategic financial leadership covering fundraising, compliance, and board reporting.', requirements: 'CA and/or MBA Finance. 18–25 years in finance leadership.' },
    { id: 'job-3', reference_code: 'GNX-2403', title: 'Head of HR', location: 'Bengaluru', work_mode: 'hybrid', experience_label: '12–18 years', employment_type: 'Full-Time', sectors: ['IT & Software Services', 'Professional Services'], is_featured: false, status: 'open', description: 'Shape organisation design, leadership development, and strategic talent acquisition.', requirements: 'MBA in HR. 12–18 years in strategic HR leadership.' },
    { id: 'job-4', reference_code: 'GNX-2404', title: 'Regional Sales Manager', location: 'Delhi NCR', work_mode: 'hybrid', experience_label: '8–12 years', employment_type: 'Full-Time', sectors: ['Consumer Products & FMCG', 'Engineering & Manufacturing'], is_featured: false, status: 'open', description: 'Drive regional B2B revenue expansion and distributor partnerships.', requirements: 'Graduate/MBA Sales & Marketing. 8–12 years B2B sales leadership.' },
    { id: 'job-5', reference_code: 'GNX-2405', title: 'Senior Software Engineer', location: 'Bengaluru', work_mode: 'remote', experience_label: '6–10 years', employment_type: 'Full-Time', sectors: ['IT & Software Services'], is_featured: false, status: 'open', description: 'Architect resilient cloud-native platforms and mentor engineering teams.', requirements: 'B.Tech/M.Tech CS. 6–10 years building distributed systems.' },
    { id: 'job-6', reference_code: 'GNX-2406', title: 'Quality Head', location: 'Ahmedabad', work_mode: 'onsite', experience_label: '12–16 years', employment_type: 'Full-Time', sectors: ['Healthcare, Pharma & Life Sciences', 'Chemicals, Glass & Paints'], is_featured: false, status: 'open', description: 'Oversee regulatory audits, QA systems, and continuous quality improvement.', requirements: 'M.Pharm / M.Sc Chemistry. 12–16 years in pharma/chemical QA.' },
    { id: 'job-7', reference_code: 'GNX-2407', title: 'Branch Manager', location: 'Mumbai', work_mode: 'onsite', experience_label: '7–11 years', employment_type: 'Full-Time', sectors: ['Banking & Insurance'], is_featured: false, status: 'open', description: 'Grow HNI book size, team performance, and branch compliance standards.', requirements: 'Graduate / MBA Finance. 7–11 years in retail/wealth banking.' },
    { id: 'job-8', reference_code: 'GNX-2408', title: 'Supply Chain Manager', location: 'Pune', work_mode: 'hybrid', experience_label: '8–14 years', employment_type: 'Full-Time', sectors: ['Logistics & Supply Chain', 'Retail & E-Commerce'], is_featured: false, status: 'open', description: 'Optimise end-to-end fulfilment, vendor SLAs, and network inventory turns.', requirements: 'Engineering/MBA Operations. 8–14 years managing multi-node supply chains.' },
    { id: 'job-9', reference_code: 'GNX-2409', title: 'Production Supervisor', location: 'Ahmedabad', work_mode: 'onsite', experience_label: '5–9 years', employment_type: 'Full-Time', sectors: ['Engineering & Manufacturing', 'Automotive & Auto Components'], is_featured: false, status: 'open', description: 'Manage shift throughput, EHS compliance, and shop-floor Kaizen goals.', requirements: 'Diploma/B.E. Mechanical or Production. 5–9 years supervising manufacturing shifts.' }
  ];
  let nextRefNum = 2410;

  /* ---------- Supabase Mode Detection (DB #1 Jobs + DB #2 Resumes) ---------- */
  const cfg = window.GUIDENX_CONFIG || {};
  const jobsUrl = cfg.jobsSupabaseUrl || cfg.supabaseUrl || '';
  const jobsKey = cfg.jobsSupabaseAnonKey || cfg.supabaseAnonKey || '';
  const appsUrl = (cfg.appsSupabaseUrl || '').replace(/\/+$/, '');
  const appsKey = cfg.appsSupabaseAnonKey || '';
  const isLive = Boolean(jobsUrl && jobsKey && window.supabase);
  const appsLive = Boolean(appsUrl && appsKey);
  const sb = isLive ? window.supabase.createClient(jobsUrl, jobsKey) : null;

  let resumes = [
    { id: 'demo-1', reference: 'GNX-APP-DEMO1', source: 'job_application', job_reference: 'GNX-2401', job_title: 'Plant Head', candidate_name: 'Sample Candidate A', email: 'sample.a@example.com', current_title: 'VP Operations', experience_years: 18, cv_original_name: 'Sample_Operations_CV.pdf', cv_size_kb: 412, cv_download_url: null, created_at: '2026-12-24' },
    { id: 'demo-2', reference: 'GNX-APP-DEMO2', source: 'talent_pool', job_reference: null, job_title: null, candidate_name: 'Sample Candidate B', email: 'sample.b@example.com', current_title: 'Finance Director', experience_years: 15, cv_original_name: 'Sample_Finance_CV.docx', cv_size_kb: 288, cv_download_url: null, created_at: '2026-12-24' }
  ];
  let resumesLoaded = false;
  let resumesError = '';

  const modeLabel = m => m === 'remote' ? 'Work From Home' : m === 'hybrid' ? 'Hybrid' : 'Work From Office';

  /* ---------- Toast ---------- */
  let toastT;
  function toast(msg, isError = false) {
    const el = $('#toast');
    const icon = el.querySelector('.material-symbols-outlined');
    $('#toast-msg').textContent = msg;
    icon.textContent = isError ? 'error' : 'check_circle';
    icon.className = `material-symbols-outlined text-[20px] ${isError ? 'text-red-300' : 'text-gold-bright'}`;
    el.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('show'), 3400);
  }

  /* ---------- Populate Sector Filter ---------- */
  $('#job-sector-filter').innerHTML = '<option value="">All 16 industries</option>' +
    INDUSTRIES.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('');

  if (isLive) {
    $('#mode-pill').textContent = 'Live';
    $('#mode-pill').className = 'badge badge-open';
    $('#conn-badge').textContent = 'Live · Website Connected';
    $('#conn-badge').className = 'hidden sm:inline-flex badge badge-open';
    $('#login-mode-note').textContent = 'Connected to your live website. Changes save instantly.';
    $('#demo-enter-btn').classList.add('hidden');
  }

  /* ---------- Auth ---------- */
  async function loadLiveJobs() {
    if (!isLive) return;
    const { data, error } = await sb.from('jobs').select('*').order('created_at', { ascending: false });
    if (error) { toast(error.message, true); return; }
    jobs = (data || []).map(j => ({
      ...j,
      experience_label: j.experience_label || (j.experience_min ? `${j.experience_min}–${j.experience_max || ''} years` : ''),
      sectors: Array.isArray(j.sectors) ? j.sectors : []
    }));
  }

  function enterApp() {
    $('#login-screen').classList.add('hidden');
    $('#admin-app').classList.remove('hidden');
    renderJobs();
    updateResumeCount();
    if (isLive && appsLive) loadResumes(false);
    else renderResumes();
  }

  function updateResumeCount() {
    const el = $('#resumes-tab-count');
    if (el) el.textContent = resumes.length;
  }

  async function loadResumes(showToast = false) {
    if (!isLive || !appsLive) {
      renderResumes();
      return;
    }
    resumesError = '';
    const container = $('#resumes-container');
    if (container && !resumesLoaded) {
      container.innerHTML = `<div class="p-10 text-center text-sm text-ink-mute">Loading submitted resumes from DB #2...</div>`;
    }
    try {
      const { data: sessionData } = await sb.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (!token) throw new Error('Session expired — please sign in again.');

      const res = await fetch(`${appsUrl}/functions/v1/list-applications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: appsKey,
          Authorization: `Bearer ${token}`
        }
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error?.message || `HTTP ${res.status}`);
      resumes = Array.isArray(payload.applications) ? payload.applications : [];
      resumesLoaded = true;
      updateResumeCount();
      renderResumes();
      if (showToast) toast(`Refreshed — ${resumes.length} resume${resumes.length === 1 ? '' : 's'} found.`);
    } catch (err) {
      resumesError = err.message || 'Could not load resumes.';
      renderResumes();
      if (showToast) toast(resumesError, true);
    }
  }

  function renderResumes() {
    const container = $('#resumes-container');
    if (!container) return;

    if (resumesError) {
      container.innerHTML = `<div class="p-10 text-center space-y-2">
        <p class="font-display font-bold text-base text-red-700">Could not load resumes from DB #2</p>
        <p class="text-sm text-ink-mute">${esc(resumesError)}</p>
        <p class="text-xs text-ink-mute">Make sure <code>supabase functions deploy list-applications --no-verify-jwt</code> has been run on your Applications DB project.</p>
      </div>`;
      return;
    }

    const q = ($('#resume-search')?.value || '').toLowerCase().trim();
    const src = $('#resume-source-filter')?.value || '';
    const list = resumes.filter(r =>
      (!q ||
        (r.candidate_name || '').toLowerCase().includes(q) ||
        (r.email || '').toLowerCase().includes(q) ||
        (r.job_title || '').toLowerCase().includes(q) ||
        (r.reference || '').toLowerCase().includes(q) ||
        (r.current_title || '').toLowerCase().includes(q)) &&
      (!src || r.source === src)
    );

    if (!list.length) {
      container.innerHTML = `<div class="p-12 text-center">
        <p class="font-display font-bold text-lg text-navy-900">No resumes submitted yet</p>
        <p class="text-sm text-ink-mute mt-1">New submissions from <strong>Apply Now</strong> and <strong>Drop Your CV</strong> will appear here automatically.</p>
      </div>`;
      return;
    }

    container.innerHTML = `<div class="overflow-x-auto">
      <table class="data-table">
        <thead>
          <tr>
            <th>Ref</th>
            <th>Candidate</th>
            <th>Applied For / Source</th>
            <th>Date</th>
            <th class="text-right">Resume</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(r => {
            const isJob = r.source === 'job_application' && r.job_title;
            const dateStr = String(r.created_at || '').slice(0, 10);
            return `
              <tr>
                <td class="text-xs font-bold text-sky-deep whitespace-nowrap tnum">${esc(r.reference)}</td>
                <td>
                  <p class="font-semibold text-navy-900">${esc(r.candidate_name)}</p>
                  <p class="text-xs text-ink-mute">${esc(r.email)}${r.current_title ? ` · ${esc(r.current_title)}` : ''}${r.experience_years != null && r.experience_years !== '' ? ` · ${esc(r.experience_years)} yrs` : ''}</p>
                </td>
                <td>
                  ${isJob
                    ? `<span class="font-semibold text-ink">${esc(r.job_title)}</span><span class="block text-[11px] font-bold text-sky-deep tnum">${esc(r.job_reference || '')}</span>`
                    : `<span class="badge badge-gold">Drop Your CV · Talent Pool</span>`}
                </td>
                <td class="text-xs text-ink-mute tnum whitespace-nowrap">${esc(dateStr)}</td>
                <td class="text-right whitespace-nowrap">
                  ${r.cv_download_url
                    ? `<a href="${esc(r.cv_download_url)}" target="_blank" rel="noopener" class="btn-gold inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs">
                        <span class="material-symbols-outlined text-[16px]">download</span>
                        <span>Download CV</span>
                      </a>`
                    : `<button type="button" data-demo-cv="${esc(r.cv_original_name)}" class="btn-outline inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs">
                        <span class="material-symbols-outlined text-[16px]">picture_as_pdf</span>
                        <span>${esc(r.cv_original_name)}</span>
                      </button>`}
                </td>
              </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`;

    $$('[data-demo-cv]', container).forEach(b => b.onclick = () => {
      toast(`Preview mode: real PDF download links appear once signed in live (${b.dataset.demoCv}).`);
    });
  }

  /* ---------- Tab Switching ---------- */
  $$('[data-admin-tab]').forEach(btn => btn.addEventListener('click', () => {
    const tab = btn.dataset.adminTab;
    $$('[data-admin-tab]').forEach(b => {
      const on = b === btn;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    $('#tab-jobs').classList.toggle('hidden', tab !== 'jobs');
    $('#tab-resumes').classList.toggle('hidden', tab !== 'resumes');
    if (tab === 'resumes') {
      if (isLive && appsLive) loadResumes(false);
      else renderResumes();
    }
  }));

  if ($('#refresh-resumes-btn')) $('#refresh-resumes-btn').addEventListener('click', () => loadResumes(true));
  if ($('#resume-search')) $('#resume-search').addEventListener('input', renderResumes);
  if ($('#resume-source-filter')) $('#resume-source-filter').addEventListener('change', renderResumes);

  $('#demo-enter-btn').addEventListener('click', () => {
    enterApp();
    toast('Preview mode — click Add, Edit, or Remove to try it out.');
  });

  $('#login-form').addEventListener('submit', async e => {
    e.preventDefault();
    const errEl = $('#login-error');
    errEl.classList.add('hidden');
    if (!isLive) {
      enterApp();
      toast('Preview mode — connect Supabase in assets/js/config.js to save live.');
      return;
    }
    const btn = $('#login-submit');
    btn.disabled = true;
    try {
      const { data, error } = await sb.auth.signInWithPassword({
        email: $('#login-email').value.trim(),
        password: $('#login-password').value
      });
      if (error) throw error;
      const { data: admin, error: aErr } = await sb
        .from('admin_users')
        .select('is_active')
        .eq('id', data.user.id)
        .single();
      if (aErr || !admin || !admin.is_active) {
        await sb.auth.signOut();
        throw new Error('This account does not have permission to edit website positions.');
      }
      await loadLiveJobs();
      enterApp();
    } catch (err) {
      errEl.textContent = err.message || 'Sign-in failed.';
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
    }
  });

  $('#signout-btn').addEventListener('click', async () => {
    if (isLive) await sb.auth.signOut();
    $('#admin-app').classList.add('hidden');
    $('#login-screen').classList.remove('hidden');
    closeModal();
  });

  /* ---------- Render Clean Roles Grid ---------- */
  function renderJobs() {
    const q = $('#job-search').value.toLowerCase().trim();
    const sec = $('#job-sector-filter').value;
    const liveN = jobs.filter(j => j.status === 'open').length;
    $('#live-count').textContent = `${liveN} live on website`;

    const list = jobs.filter(j =>
      (!q || j.title.toLowerCase().includes(q) || (j.reference_code || '').toLowerCase().includes(q) || (j.location || '').toLowerCase().includes(q)) &&
      (!sec || (j.sectors || []).includes(sec))
    );

    const grid = $('#jobs-list');
    if (!list.length) {
      grid.innerHTML = `<div class="md:col-span-2 lg:col-span-3 panel p-12 text-center">
        <p class="font-display font-bold text-lg text-navy-900">No open positions found</p>
        <p class="text-sm text-ink-mute mt-1">Click <strong>Add Open Position</strong> to publish a new role to the website.</p>
      </div>`;
      return;
    }

    grid.innerHTML = list.map(j => `
      <article class="panel p-6 flex flex-col justify-between gap-5 ${j.status !== 'open' ? 'opacity-70' : ''}">
        <div>
          <div class="flex items-center justify-between gap-2 mb-3">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="badge badge-mint tnum">${esc(j.reference_code || 'ROLE')}</span>
              ${j.is_featured ? '<span class="badge badge-gold">Featured</span>' : ''}
            </div>
            <span class="badge ${j.status === 'open' ? 'badge-open' : 'badge-draft'}">${j.status === 'open' ? 'Live' : 'Hidden'}</span>
          </div>

          <h2 class="font-display font-bold text-lg text-navy-900 leading-snug">${esc(j.title)}</h2>
          <p class="text-xs font-semibold text-ink-mute mt-1">GuideNX Mandate · ${esc(j.employment_type || 'Full-Time')}</p>

          <ul class="mt-4 space-y-1.5 text-sm text-ink-mute">
            <li class="flex items-center gap-2"><span class="material-symbols-outlined text-[16px] text-sky-deep">work</span>${esc(modeLabel(j.work_mode))}</li>
            <li class="flex items-center gap-2"><span class="material-symbols-outlined text-[16px] text-sky-deep">location_on</span>${esc(j.location)}</li>
            <li class="flex items-center gap-2"><span class="material-symbols-outlined text-[16px] text-sky-deep">schedule</span>${esc(j.experience_label || 'Experience flexible')}</li>
            <li class="flex items-center gap-2"><span class="material-symbols-outlined text-[16px] text-gold-deep">category</span>${esc((j.sectors || [])[0] || '—')}</li>
          </ul>
        </div>

        <div class="pt-4 border-t border-ink-line grid grid-cols-3 gap-2">
          <button type="button" data-edit="${esc(j.id)}" class="btn-outline py-2 px-2 rounded-lg text-xs">Edit</button>
          <button type="button" data-toggle="${esc(j.id)}" class="btn-outline py-2 px-2 rounded-lg text-xs">${j.status === 'open' ? 'Hide' : 'Show'}</button>
          <button type="button" data-remove="${esc(j.id)}" class="py-2 px-2 rounded-lg text-xs font-semibold text-red-700 border border-red-200 bg-red-50 hover:bg-red-100 transition-colors">Remove</button>
        </div>
      </article>
    `).join('');

    $$('[data-edit]', grid).forEach(b => b.onclick = () => {
      const j = jobs.find(x => x.id === b.dataset.edit);
      if (j) openJobModal(j);
    });
    $$('[data-toggle]', grid).forEach(b => b.onclick = async () => {
      const j = jobs.find(x => x.id === b.dataset.toggle);
      if (!j) return;
      const next = j.status === 'open' ? 'closed' : 'open';
      if (isLive) {
        const { error } = await sb.from('jobs').update({ status: next, published_at: next === 'open' ? new Date().toISOString() : j.published_at }).eq('id', j.id);
        if (error) { toast(error.message, true); return; }
      }
      j.status = next;
      renderJobs();
      toast(next === 'open' ? `"${j.title}" is now LIVE on the website.` : `"${j.title}" hidden from the website.`);
    });
    $$('[data-remove]', grid).forEach(b => b.onclick = async () => {
      const j = jobs.find(x => x.id === b.dataset.remove);
      if (!j) return;
      if (!confirm(`Remove "${j.title}" (${j.reference_code}) from the website?`)) return;
      if (isLive) {
        const { error } = await sb.from('jobs').delete().eq('id', j.id);
        if (error) { toast(error.message, true); return; }
      }
      jobs = jobs.filter(x => x.id !== j.id);
      renderJobs();
      toast(`Removed "${j.title}" from the website.`);
    });
  }

  $('#job-search').addEventListener('input', renderJobs);
  $('#job-sector-filter').addEventListener('change', renderJobs);
  $('#new-job-btn').addEventListener('click', () => openJobModal(null));

  /* ---------- Modal ---------- */
  const modalWrap = $('#modal-wrap');
  function openModal(title, html) {
    $('#modal-title').textContent = title;
    $('#modal-body').innerHTML = html;
    modalWrap.classList.add('open');
    modalWrap.setAttribute('aria-hidden', 'false');
  }
  function closeModal() {
    modalWrap.classList.remove('open');
    modalWrap.setAttribute('aria-hidden', 'true');
  }
  $('#modal-close').addEventListener('click', closeModal);
  $('#modal-backdrop').addEventListener('click', closeModal);
  addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  function openJobModal(job) {
    const isNew = !job;
    const j = job || {
      title: '', location: '', work_mode: 'onsite', experience_label: '',
      employment_type: 'Full-Time', sectors: [], is_featured: false,
      status: 'open', description: '', requirements: ''
    };
    const picked = new Set(j.sectors || []);

    openModal(isNew ? 'Add Open Position' : `Edit ${j.reference_code}`, `
      <form id="job-form" class="space-y-4">
        <div class="grid sm:grid-cols-2 gap-4">
          <div class="sm:col-span-2">
            <label class="block text-xs font-bold text-ink-mute mb-1">Job Role Title *</label>
            <input name="title" required value="${esc(j.title)}" placeholder="e.g. Deputy Manager (Risk &amp; Compliance)" class="w-full rounded-xl border-ink-line bg-paper px-3.5 py-2.5 text-sm focus:border-sky focus:ring-sky" />
          </div>
          <div>
            <label class="block text-xs font-bold text-ink-mute mb-1">Location *</label>
            <input name="location" required value="${esc(j.location)}" placeholder="e.g. Mumbai / Pune / Remote" class="w-full rounded-xl border-ink-line bg-paper px-3.5 py-2.5 text-sm focus:border-sky focus:ring-sky" />
          </div>
          <div>
            <label class="block text-xs font-bold text-ink-mute mb-1">Work Mode</label>
            <select name="work_mode" class="w-full rounded-xl border-ink-line bg-paper px-3.5 py-2.5 text-sm focus:border-sky focus:ring-sky">
              <option value="onsite" ${j.work_mode === 'onsite' ? 'selected' : ''}>Work From Office</option>
              <option value="hybrid" ${j.work_mode === 'hybrid' ? 'selected' : ''}>Hybrid</option>
              <option value="remote" ${j.work_mode === 'remote' ? 'selected' : ''}>Work From Home</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-ink-mute mb-1">Experience *</label>
            <input name="experience_label" required value="${esc(j.experience_label || '')}" placeholder="e.g. 3–5 years" class="w-full rounded-xl border-ink-line bg-paper px-3.5 py-2.5 text-sm focus:border-sky focus:ring-sky" />
          </div>
          <div>
            <label class="block text-xs font-bold text-ink-mute mb-1">Employment Type</label>
            <select name="employment_type" class="w-full rounded-xl border-ink-line bg-paper px-3.5 py-2.5 text-sm focus:border-sky focus:ring-sky">
              ${JOB_TYPES.map(t => `<option value="${t}" ${j.employment_type === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-bold text-ink-mute mb-1.5">Industry Sectors * <span class="font-normal">(pick 1 to 4)</span></label>
            <div class="flex flex-wrap gap-1.5">
              ${INDUSTRIES.map(s => `<button type="button" data-pick="${esc(s)}" class="sector-chip ${picked.has(s) ? 'selected' : ''}">${esc(s)}</button>`).join('')}
            </div>
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-bold text-ink-mute mb-1">Job Description *</label>
            <textarea name="description" rows="6" required placeholder="Paste the full Job Description &amp; numbered responsibilities..." class="w-full rounded-xl border-ink-line bg-paper p-3 text-sm focus:border-sky focus:ring-sky">${esc(j.description || '')}</textarea>
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-bold text-ink-mute mb-1">Requirements &amp; Qualifications</label>
            <textarea name="requirements" rows="3" placeholder="Optional qualifications, background &amp; key criteria..." class="w-full rounded-xl border-ink-line bg-paper p-3 text-sm focus:border-sky focus:ring-sky">${esc(j.requirements || '')}</textarea>
          </div>
          <div class="sm:col-span-2 flex flex-wrap gap-5 pt-1">
            <label class="inline-flex items-center gap-2 text-sm text-ink-mute cursor-pointer">
              <input name="is_featured" type="checkbox" ${j.is_featured ? 'checked' : ''} class="rounded border-ink-line text-sky focus:ring-sky" />
              Show <strong>Featured</strong> badge
            </label>
            <label class="inline-flex items-center gap-2 text-sm text-ink-mute cursor-pointer">
              <input name="is_live" type="checkbox" ${j.status === 'open' ? 'checked' : ''} class="rounded border-ink-line text-sky focus:ring-sky" />
              Visible on website immediately
            </label>
          </div>
        </div>
        <div class="pt-4 border-t border-ink-line flex justify-end gap-2.5">
          <button type="button" id="job-cancel" class="btn-outline px-4 py-2 rounded-xl text-sm">Cancel</button>
          <button type="submit" class="btn-gold px-5 py-2.5 rounded-xl text-sm">${isNew ? 'Save &amp; Publish Position' : 'Save Changes'}</button>
        </div>
      </form>
    `);

    $('#job-cancel').onclick = closeModal;
    $$('[data-pick]').forEach(chip => {
      chip.onclick = () => {
        const s = chip.dataset.pick;
        if (picked.has(s)) { picked.delete(s); chip.classList.remove('selected'); }
        else if (picked.size < 4) { picked.add(s); chip.classList.add('selected'); }
        else toast('Pick up to 4 sectors per role.', true);
      };
    });

    $('#job-form').onsubmit = async e => {
      e.preventDefault();
      if (!picked.size) { toast('Please pick at least 1 industry sector.', true); return; }
      const f = e.target;
      const desc = f.description.value.trim();
      const payload = {
        title: f.title.value.trim(),
        location: f.location.value.trim(),
        work_mode: f.work_mode.value,
        experience_label: f.experience_label.value.trim(),
        employment_type: f.employment_type.value,
        sectors: [...picked],
        description: desc,
        summary: desc.slice(0, 580),
        requirements: f.requirements.value.trim(),
        is_featured: f.is_featured.checked,
        status: f.is_live.checked ? 'open' : 'closed',
        published_at: f.is_live.checked ? new Date().toISOString() : null
      };

      if (isNew) {
        if (isLive) {
          const slug = `${payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
          const { data, error } = await sb.from('jobs').insert({ ...payload, slug }).select().single();
          if (error) { toast(error.message, true); return; }
          jobs.unshift(data);
        } else {
          jobs.unshift({ id: `job-${Date.now()}`, reference_code: `GNX-${nextRefNum++}`, ...payload });
        }
        toast(payload.status === 'open' ? `"${payload.title}" published to website.` : `"${payload.title}" saved as hidden.`);
      } else {
        if (isLive) {
          const { error } = await sb.from('jobs').update(payload).eq('id', j.id);
          if (error) { toast(error.message, true); return; }
        }
        Object.assign(j, payload);
        toast(`Updated "${payload.title}".`);
      }
      closeModal();
      renderJobs();
    };
  }
})();
