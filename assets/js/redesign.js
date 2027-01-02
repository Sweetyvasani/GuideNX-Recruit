/* ============================================================
   GuideNX Recruit — Redesign v8 Interactive Logic
   Loaded only by index.html so legacy subpages remain intact.
   ============================================================ */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Configuration (2 Separate Supabase Databases) ---------- */
  const MAIL_TO = 'hr@guidenx.com';
  const FORMSPREE_ENDPOINT = 'https://formspree.io/f/mqpkpqpw';
  const CFG = window.GUIDENX_CONFIG || {};
  const JOBS_URL = CFG.jobsSupabaseUrl || CFG.supabaseUrl || '';
  const JOBS_KEY = CFG.jobsSupabaseAnonKey || CFG.supabaseAnonKey || '';
  const APPS_URL = CFG.appsSupabaseUrl || CFG.supabaseUrl || '';
  const APPS_KEY = CFG.appsSupabaseAnonKey || CFG.supabaseAnonKey || '';
  const JOBS_LIVE = Boolean(JOBS_URL && JOBS_KEY && window.supabase);
  const APPS_LIVE = Boolean(APPS_URL && APPS_KEY);
  const JOBS_SB = JOBS_LIVE ? window.supabase.createClient(JOBS_URL, JOBS_KEY) : null;
  const APPS_FUNCTIONS_URL = APPS_LIVE ? `${APPS_URL.replace(/\/+$/, '')}/functions/v1` : '';
  const EXT_APPLY_ENABLED = Boolean(CFG.recruitProApplyEnabled);
  const EXT_APPLY_BASE = (CFG.recruitProApplyUrl || 'https://apply.guidenx.com/').replace(/\/+$/, '') + '/';
  const buildExternalApplyUrl = job => job
    ? `${EXT_APPLY_BASE}?job=${encodeURIComponent(job.title)}&ref=${encodeURIComponent(job.id)}`
    : EXT_APPLY_BASE;
  const SOCIAL = {
    linkedin: 'https://www.linkedin.com/company/guidenx/',
    instagram: 'https://www.instagram.com/guide_nx?utm_source=qr&evlk=d200bGkyNXl6ZTZq'
  };

  /* ---------- Toast ---------- */
  let toastT;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    $('#toast-msg').textContent = msg;
    el.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('show'), 4500);
  }

  /* ---------- Header, Scroll Progress, Back-to-Top ---------- */
  const header = $('#site-header');
  const prog = $('#progress');
  const topBtn = $('#to-top');
  function onScroll() {
    const y = scrollY;
    const h = document.documentElement.scrollHeight - innerHeight;
    prog.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    header.classList.toggle('scrolled', y > 24);
    topBtn.style.opacity = y > 700 ? '1' : '0';
    topBtn.style.pointerEvents = y > 700 ? 'auto' : 'none';
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  topBtn.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  /* ---------- Mobile Menu ---------- */
  const burger = $('#burger');
  const mm = $('#mobile-menu');
  function closeMenu() {
    mm.classList.add('hidden');
    burger.setAttribute('aria-expanded', 'false');
    burger.querySelector('span').textContent = 'menu';
    onScroll();
  }
  burger.addEventListener('click', () => {
    const open = mm.classList.toggle('hidden') === false;
    burger.setAttribute('aria-expanded', String(open));
    burger.querySelector('span').textContent = open ? 'close' : 'menu';
    if (open) header.classList.add('scrolled');
    else onScroll();
  });
  $$('.m-link').forEach(a => a.addEventListener('click', closeMenu));

  /* ---------- Social Links ---------- */
  $$('[data-social]').forEach(a => {
    const key = a.dataset.social;
    const url = SOCIAL[key];
    if (url) {
      a.href = url;
    } else {
      a.addEventListener('click', e => {
        e.preventDefault();
        toast('This page link will be added soon.');
      });
    }
  });

  /* ---------- Active Nav Observer ---------- */
  const navLinks = $$('.nav-link');
  const secObs = new IntersectionObserver(es => {
    if (curView !== 'home') return;
    es.forEach(e => {
      if (e.isIntersecting) {
        navLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + e.target.id));
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['industries', 'services', 'why-guidenx', 'feedback'].forEach(id => {
    const el = document.getElementById(id);
    if (el) secObs.observe(el);
  });

  /* ---------- Scroll Reveals ---------- */
  const revObs = new IntersectionObserver(es => {
    es.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        revObs.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  const observeReveals = (root = document) =>
    $$('.reveal:not(.in),.reveal-left:not(.in),.reveal-right:not(.in)', root).forEach(el => revObs.observe(el));

  /* ---------- Animated Counters ---------- */
  function countUp(el) {
    const target = +(el.dataset.viewCount || el.dataset.count || 0);
    if (reduce) {
      el.textContent = target;
      return;
    }
    const t0 = performance.now();
    const dur = 1500;
    (function tick(t) {
      const p = Math.min((t - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(target * eased);
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }
  $$('[data-view-count]').forEach(el => {
    new IntersectionObserver((es, o) => {
      es.forEach(e => {
        if (e.isIntersecting) {
          countUp(el);
          o.disconnect();
        }
      });
    }, { threshold: 0.5 }).observe(el);
  });

  function tween(el, from, to, fmt, dur = 650) {
    if (reduce) {
      el.textContent = fmt(to);
      return;
    }
    const t0 = performance.now();
    (function tick(t) {
      const p = Math.min((t - t0) / dur, 1);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }

  /* ---------- Spotlight Hover ---------- */
  document.addEventListener('mousemove', e => {
    const c = e.target.closest && e.target.closest('.spot');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--x', (e.clientX - r.left) + 'px');
    c.style.setProperty('--y', (e.clientY - r.top) + 'px');
  }, { passive: true });

  /* ---------- Local Industry Image Assets (16 verticals) ---------- */
  const inds = [
    ['Aerospace & Defence', 'assets/images/industries/aerospace.jpg'],
    ['Automotive & Auto Components', 'assets/images/industries/automotive.jpg'],
    ['Banking & Insurance', 'assets/images/industries/banking.jpg'],
    ['Chemicals, Glass & Paints', 'assets/images/industries/chemicals.png'],
    ['Consumer Products & FMCG', 'assets/images/industries/consumer.png'],
    ['Healthcare, Pharma & Life Sciences', 'assets/images/industries/healthcare.png'],
    ['Education & Universities', 'assets/images/industries/education.png'],
    ['Engineering & Manufacturing', 'assets/images/industries/engineering.png'],
    ['Logistics & Supply Chain', 'assets/images/industries/logistics.png'],
    ['Media & Entertainment', 'assets/images/industries/media.png'],
    ['Metals, Minerals & Mining', 'assets/images/industries/mining.png'],
    ['Oil, Gas & Petrochemicals', 'assets/images/industries/oilgas.png'],
    ['IT & Software Services', 'assets/images/industries/IT.png'],
    ['Construction & Infrastructure', 'assets/images/industries/construction.png'],
    ['Professional Services', 'assets/images/industries/professional.png'],
    ['Retail & E-Commerce', 'assets/images/industries/retail.png']
  ];
  const indImg = name => (inds.find(i => i[0] === name) || inds[7])[1];
  const slug = t => t.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  /* ---------- Marquee Ticker ---------- */
  const tickItems = inds.map(i => `<span>${esc(i[0])}</span><span class="text-gold-bright">◆</span>`).join('');
  $('#ticker').innerHTML = tickItems + tickItems;

  /* ---------- Jobs Data (JD + Requirements, No Skills on Site, No Posted Date) ---------- */
  const jobsRaw = [
    ['GNX-2401', 'Plant Head', 'Pune', 'Full-Time', 52, '₹ 48–56 LPA', ['P&L', 'Lean Ops', 'Multi-Plant'], ['Engineering & Manufacturing', 'Automotive & Auto Components']],
    ['GNX-2402', 'Chief Financial Officer (CFO)', 'Mumbai', 'Full-Time', 85, '₹ 75–95 LPA', ['M&A', 'Treasury', 'IPO Readiness'], ['Banking & Insurance', 'Professional Services']],
    ['GNX-2403', 'Head of HR', 'Bengaluru', 'Full-Time', 46, '₹ 42–50 LPA', ['OD', 'Talent Strategy', 'Culture'], ['IT & Software Services', 'Professional Services']],
    ['GNX-2404', 'Regional Sales Manager', 'Delhi NCR', 'Full-Time', 28, '₹ 24–32 LPA', ['B2B', 'Channel Growth', 'Key Accounts'], ['Consumer Products & FMCG', 'Engineering & Manufacturing']],
    ['GNX-2405', 'Senior Software Engineer', 'Bengaluru', 'Full-Time', 38, '₹ 34–42 LPA', ['Distributed Systems', 'Go', 'Cloud'], ['IT & Software Services']],
    ['GNX-2406', 'Quality Head', 'Ahmedabad', 'Full-Time', 35, '₹ 30–38 LPA', ['ISO/GMP', 'Six Sigma', 'Audits'], ['Healthcare, Pharma & Life Sciences', 'Chemicals, Glass & Paints']],
    ['GNX-2407', 'Branch Manager', 'Mumbai', 'Full-Time', 24, '₹ 20–28 LPA', ['Wealth', 'Retail Banking', 'Compliance'], ['Banking & Insurance']],
    ['GNX-2408', 'Supply Chain Manager', 'Pune', 'Full-Time', 30, '₹ 26–34 LPA', ['S&OP', '3PL', 'Inventory'], ['Logistics & Supply Chain', 'Retail & E-Commerce']],
    ['GNX-2409', 'Production Supervisor', 'Ahmedabad', 'Full-Time', 16, '₹ 14–18 LPA', ['Shift Ops', 'Safety', 'Kaizen'], ['Engineering & Manufacturing', 'Automotive & Auto Components']]
  ];
  const jobMetaExtras = {
    'GNX-2401': {
      featured: true, experience: '15–20 years', workMode: 'Work From Office',
      description: 'We are seeking an accomplished Plant Head to lead multi-plant operations, P&L delivery, and lean transformation initiatives across key manufacturing corridors.\nResponsibilities:\n1. Own overall plant P&L, production output, quality benchmarks, and on-time delivery.\n2. Drive Lean Manufacturing, TPM, and OEE improvement initiatives across production lines.\n3. Lead EHS compliance, preventive maintenance, and workforce safety culture.\n4. Build high-performing shift, engineering, and quality leadership teams.\n5. Partner with supply chain and procurement on capacity planning and cost optimisation.\n6. Present monthly operational KPIs and capex roadmaps to executive leadership.',
      requirements: 'B.E. / B.Tech in Mechanical or Industrial Engineering (MBA in Operations preferred).\n15–20 years of progressive manufacturing leadership with at least 5 years owning full plant P&L.\nProven track record in multi-plant operations, lean turnaround, and unionised workforce management.\nStrong commercial acumen and stakeholder communication at board level.'
    },
    'GNX-2402': {
      featured: true, experience: '18–25 years', workMode: 'Hybrid',
      description: 'Strategic financial leadership mandate overseeing fundraising, treasury, M&A readiness, governance, and board reporting.\nResponsibilities:\n1. Lead long-range financial planning, capital allocation, and EBITDA expansion.\n2. Oversee IPO readiness, statutory audits, SEBI/regulatory compliance, and investor relations.\n3. Structure debt/equity fundraising and evaluate strategic M&A opportunities.\n4. Strengthen treasury operations, cash flow forecasting, and risk management frameworks.\n5. Partner with the CEO and Board on business unit performance reviews.',
      requirements: 'Chartered Accountant (CA) and/or MBA Finance from a premier institution.\n18–25 years of finance leadership, including prior CFO or Group Finance Director tenure.\nDirect experience in capital markets, M&A due diligence, and governance frameworks.\nExecutive presence with proven credibility with boards, lenders, and institutional investors.'
    },
    'GNX-2403': {
      featured: false, experience: '12–18 years', workMode: 'Hybrid',
      description: 'Mandate to shape organisation design, leadership development, culture, and strategic talent acquisition for a scaling technology enterprise.\nResponsibilities:\n1. Build and execute the multi-year people strategy aligned with business growth goals.\n2. Lead organisation design, succession planning, and leadership capability programs.\n3. Oversee performance management, total rewards philosophy, and engagement initiatives.\n4. Partner with business heads on strategic hiring for critical leadership and specialist roles.\n5. Strengthen employer branding and diversity, equity, and inclusion commitments.',
      requirements: 'Postgraduate degree / MBA in Human Resources from a reputed institute.\n12–18 years in strategic HR leadership across fast-scaling technology or professional services firms.\nStrong grounding in OD, change management, and executive coaching.\nData-driven approach to workforce analytics and retention planning.'
    },
    'GNX-2404': {
      featured: false, experience: '8–12 years', workMode: 'Hybrid',
      description: 'Drive regional B2B revenue expansion, distributor networks, and strategic enterprise account growth.\nResponsibilities:\n1. Deliver quarterly and annual regional revenue, margin, and market-share targets.\n2. Expand and manage distributor, dealer, and key-account relationships.\n3. Coach field sales managers and track funnel conversion metrics.\n4. Gather competitor and pricing intelligence to refine go-to-market execution.\n5. Coordinate with marketing and supply chain on launches and inventory availability.',
      requirements: 'Graduate in any discipline; MBA in Sales & Marketing preferred.\n8–12 years of proven B2B / channel sales leadership in FMCG or industrial products.\nStrong negotiation skills and track record of exceeding regional quota targets.\nWillingness to travel across the assigned territory.'
    },
    'GNX-2405': {
      featured: false, experience: '6–10 years', workMode: 'Work From Home',
      description: 'Architect resilient cloud-native platforms and mentor core engineering teams on high-throughput distributed systems.\nResponsibilities:\n1. Design, build, and scale backend services with strong reliability and observability.\n2. Lead technical design reviews and establish engineering best practices.\n3. Optimise database performance, caching layers, and API latency under peak load.\n4. Collaborate closely with product, security, and DevOps teams on continuous delivery.\n5. Mentor mid-level engineers through code reviews and architecture pairing.',
      requirements: 'B.Tech / M.Tech in Computer Science or equivalent practical experience.\n6–10 years building production distributed systems on modern cloud infrastructure.\nStrong fundamentals in API design, concurrency, fault tolerance, and automated testing.\nClear written communication and comfort operating in a remote-first engineering culture.'
    },
    'GNX-2406': {
      featured: false, experience: '12–16 years', workMode: 'Work From Office',
      description: 'Oversee quality assurance systems, regulatory audits, and continuous improvement across pharma and specialty chemical operations.\nResponsibilities:\n1. Lead QA/QC operations ensuring full adherence to ISO, GMP, and international regulatory norms.\n2. Manage customer, statutory, and third-party regulatory inspections with zero critical observations.\n3. Drive CAPA, root-cause investigations, and Six Sigma quality improvement programs.\n4. Approve batch releases, validation protocols, and vendor quality audits.\n5. Develop site quality teams and embed a zero-defect mindset.',
      requirements: 'M.Pharm / M.Sc Chemistry / B.Tech Chemical Engineering.\n12–16 years in pharmaceutical or specialty chemical quality leadership.\nHands-on experience facing major regulatory audits and maintaining QMS documentation.\nStrong analytical discipline and cross-functional leadership.'
    },
    'GNX-2407': {
      featured: false, experience: '7–11 years', workMode: 'Work From Office',
      description: 'Lead branch profitability, HNI wealth relationship growth, service quality, and regulatory compliance.\nResponsibilities:\n1. Grow deposits, wealth assets under management, and cross-sell revenue across retail & HNI segments.\n2. Ensure strict adherence to KYC, AML, audit, and operational risk guidelines.\n3. Lead, train, and motivate relationship managers and branch operations staff.\n4. Deepen local business networks to acquire high-value corporate and individual relationships.\n5. Maintain superior customer satisfaction and turnaround times.',
      requirements: 'Graduate / MBA in Finance or Banking.\n7–11 years in retail/wealth banking with at least 3 years managing a full branch.\nDemonstrated track record in HNI client acquisition and clean audit scores.\nStrong regulatory awareness and team leadership.'
    },
    'GNX-2408': {
      featured: false, experience: '8–14 years', workMode: 'Hybrid',
      description: 'Optimise end-to-end fulfilment, S&OP planning, vendor SLAs, and network inventory turns.\nResponsibilities:\n1. Run monthly S&OP cycles aligning demand forecasts with procurement and warehouse capacity.\n2. Manage 3PL partners, freight contracts, and SLA performance across regional hubs.\n3. Reduce lead times, stock-outs, and logistics cost per unit while improving fill rates.\n4. Drive ERP/WMS adoption and real-time supply chain visibility dashboards.\n5. Lead strategic vendor negotiations and dual-sourcing risk mitigation.',
      requirements: 'Engineering degree and/or MBA in Supply Chain / Operations.\n8–14 years managing multi-node supply chains, logistics, or e-commerce fulfilment.\nProficiency in inventory optimisation models, S&OP governance, and 3PL management.\nStrong commercial negotiation and analytical capability.'
    },
    'GNX-2409': {
      featured: false, experience: '5–9 years', workMode: 'Work From Office',
      description: 'Manage shift throughput, EHS compliance, operator scheduling, and shop-floor Kaizen goals.\nResponsibilities:\n1. Supervise daily shift production plans to hit output, yield, and quality targets.\n2. Enforce safety protocols, PPE compliance, and 5S housekeeping standards.\n3. Coordinate quick changeovers and escalate equipment downtime to maintenance teams.\n4. Train line operators and lead daily Kaizen huddle improvements.\n5. Maintain accurate shift logs, scrap reports, and handover documentation.',
      requirements: 'Diploma / B.E. in Mechanical, Production, or Industrial Engineering.\n5–9 years supervising high-volume discrete or automotive component manufacturing shifts.\nSolid knowledge of safety norms, SPC/quality checks, and shop-floor team coordination.\nComfort working in rotational shifts.'
    }
  };
  let jobs = jobsRaw.map(r => {
    const ext = jobMetaExtras[r[0]] || {};
    return {
      id: r[0], dbId: null, title: r[1], location: r[2], type: r[3], ctc: r[4], ctcLabel: r[5],
      skills: r[6], sectors: r[7], industry: r[7][0],
      featured: Boolean(ext.featured),
      experience: ext.experience || '8–15 years',
      workMode: ext.workMode || 'Work From Office',
      description: ext.description || '',
      requirements: ext.requirements || ''
    };
  });
  const roleCount = name => jobs.filter(j => j.sectors.includes(name)).length;

  function renderIndustriesGrid() {
    $('#nav-count').textContent = jobs.length;
    $('#industries-grid').innerHTML = inds.map((i, n) => {
      const c = roleCount(i[0]);
      return `
        <a href="#openings/${slug(i[0])}" class="reveal ind-card group relative block overflow-hidden rounded-2xl aspect-[4/3] border border-ink-line shadow-sm hover:shadow-2xl hover:shadow-navy-900/20 transition-shadow" style="--d:${(n % 4) * 0.06}s" aria-label="${esc(i[0])}: ${c ? c + (c > 1 ? ' open roles' : ' open role') : 'join the talent pool'}">
          <img loading="lazy" src="${i[1]}" alt="${esc(i[0])}" class="w-full h-full object-cover"/>
          <div class="ind-overlay absolute inset-0"></div>
          <span class="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-md ${c ? 'bg-gold-bright text-[#2a1d00]' : 'bg-navy-950/70 text-white border border-white/25 backdrop-blur-sm'}">${c ? c + (c > 1 ? ' open roles' : ' open role') : 'Talent pool'}</span>
          <div class="absolute inset-x-4 bottom-4">
            <p class="font-display font-bold text-white leading-tight">${esc(i[0])}</p>
            <span class="inline-flex items-center gap-1 text-xs font-semibold text-gold-bright mt-1.5">View open roles <span class="material-symbols-outlined text-[14px] group-hover:translate-x-1 transition-transform">arrow_forward</span></span>
          </div>
        </a>`;
    }).join('');
  }
  renderIndustriesGrid();

  /* ---------- Openings View ---------- */
  let activeInd = 'All';
  function updateOpHero() {
    const sel = activeInd !== 'All';
    const c = sel ? roleCount(activeInd) : jobs.length;
    $('#op-kicker').textContent = sel ? 'Sector openings' : 'Live mandates';
    $('#op-title').textContent = sel ? activeInd : 'Current openings';
    $('#op-sub').textContent = !sel
      ? 'Leadership and specialist roles we are hiring for right now. Every application is confidential.'
      : c
        ? 'Open leadership and specialist roles in this sector. Apply in under two minutes, in confidence.'
        : 'No live mandates here at the moment. Join our talent pool and we will reach out when a role opens.';
    $('#op-bg').src = indImg(sel ? activeInd : 'Engineering & Manufacturing');
    $('#op-n').textContent = c;
    $('#op-s').textContent = new Set(jobs.flatMap(j => j.sectors)).size;
    $('#op-n-label').textContent = sel ? 'Roles in this sector' : 'Active mandates';
  }

  function formatWorkMode(mode) {
    if (!mode) return 'Work From Office';
    const m = String(mode).toLowerCase();
    if (m === 'remote' || m === 'wfh' || m.includes('home')) return 'Work From Home';
    if (m === 'hybrid') return 'Hybrid';
    return 'Work From Office';
  }

  function formatJdText(raw) {
    const lines = String(raw || '').split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) return '<p>Full job description details will be shared during the confidential briefing call.</p>';
    return lines.map(line => {
      if (/^responsibilities:?$/i.test(line) || /^key responsibilities:?$/i.test(line)) {
        return `<p class="font-display font-bold text-navy-900 pt-2">${esc(line)}</p>`;
      }
      if (/^\d+\.\s+/.test(line)) {
        return `<p class="pl-4 flex items-start gap-2"><span class="text-sky-deep font-bold shrink-0">${esc(line.match(/^\d+\./)[0])}</span><span>${esc(line.replace(/^\d+\.\s+/, ''))}</span></p>`;
      }
      return `<p>${esc(line)}</p>`;
    }).join('');
  }

  function applyToJob(job) {
    if (!job) return;
    if (EXT_APPLY_ENABLED) {
      location.href = buildExternalApplyUrl(job); // same tab, exact ?job=...&ref=... URL-encoded
      return;
    }
    const cvForm = $('#cv-form');
    if (cvForm) {
      cvForm.job_id.value = job.dbId || '';
      cvForm.job_reference.value = job.id || '';
      cvForm.job_title.value = job.title || '';
      cvForm.form_type.value = `Job Application — ${job.title} (${job.id})`;
      $('#applying-for-label').textContent = `${job.title} (${job.id})`;
      $('#applying-for').classList.remove('hidden');
      $('#applying-for').classList.add('flex');
    }
    location.hash = '#drop-cv';
  }

  // When apply.guidenx.com goes live (recruitProApplyEnabled: true), automatically
  // switch every "Drop Your CV" link to open https://apply.guidenx.com/ in the same tab.
  if (EXT_APPLY_ENABLED) {
    $$('a[href="#drop-cv"], a[href="index.html#drop-cv"]').forEach(a => {
      a.href = EXT_APPLY_BASE;
      a.removeAttribute('target');
    });
  }

  function renderJobs() {
    const q = $('#job-search-input').value.toLowerCase().trim();
    const loc = $('#job-location-filter').value;
    const type = $('#job-type-filter').value;
    const sort = $('#job-sort-select').value;
    let f = jobs.filter(j =>
      (!q || j.title.toLowerCase().includes(q) || j.id.toLowerCase().includes(q) || j.industry.toLowerCase().includes(q) || j.location.toLowerCase().includes(q)) &&
      (!loc || j.location === loc) &&
      (!type || j.type === type) &&
      (activeInd === 'All' || j.sectors.includes(activeInd))
    );
    if (sort === 'salary-desc') f.sort((a, b) => b.ctc - a.ctc);
    $('#jobs-count-label').textContent = `Showing ${f.length} of ${jobs.length} active mandates`;
    updateOpHero();
    $('#jobs-grid').innerHTML = f.length ? f.map((j, n) => `
      <article class="group pop spot lift p-6 rounded-2xl bg-white border border-ink-line shadow-sm hover:shadow-xl hover:shadow-navy-900/10 flex flex-col justify-between transition-shadow" style="animation-delay:${n * 0.04}s">
        <div>
          <div class="flex items-start justify-between gap-3 mb-4">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1.5 mb-2">
                <span class="px-2.5 py-0.5 rounded-full bg-sky-mist border border-sky/25 text-navy-900 text-[11px] font-bold tnum">${esc(j.id)}</span>
                ${j.featured ? `<span class="px-2.5 py-0.5 rounded-full bg-gold-bright text-[#2a1d00] text-[10.5px] font-bold">Featured</span>` : ''}
              </div>
              <p class="text-xs font-semibold text-ink-mute inline-flex items-center gap-1">
                <span class="material-symbols-outlined text-[15px] text-sky-deep">business</span>
                <span>GuideNX Mandate · ${esc(j.type)}</span>
              </p>
            </div>
            <div class="w-11 h-11 rounded-xl border border-ink-line bg-paper overflow-hidden shrink-0">
              <img loading="lazy" src="${indImg(activeInd !== 'All' ? activeInd : j.sectors[0])}" alt="" class="w-full h-full object-cover" />
            </div>
          </div>

          <h3 class="font-display font-bold text-xl text-navy-900 leading-snug group-hover:text-sky-deep transition-colors">${esc(j.title)}</h3>

          <ul class="mt-4 space-y-2 text-sm text-ink-mute">
            <li class="flex items-center gap-2"><span class="material-symbols-outlined text-[17px] text-sky-deep shrink-0">work</span><span>${esc(j.workMode)}</span></li>
            <li class="flex items-center gap-2"><span class="material-symbols-outlined text-[17px] text-sky-deep shrink-0">location_on</span><span>${esc(j.location)}</span></li>
            <li class="flex items-center gap-2"><span class="material-symbols-outlined text-[17px] text-sky-deep shrink-0">schedule</span><span>${esc(j.experience)}</span></li>
            <li class="flex items-center gap-2"><span class="material-symbols-outlined text-[17px] text-gold-deep shrink-0">category</span><span>${esc(j.industry)}</span></li>
          </ul>
        </div>

        <div class="grid grid-cols-2 gap-3 pt-5 mt-6 border-t border-ink-line">
          <a href="#job/${encodeURIComponent(j.id)}" class="jd-card-btn-outline py-2.5 px-3 rounded-xl text-sm font-bold text-center">Details</a>
          <button type="button" data-apply-job="${esc(j.id)}" class="jd-card-btn-primary py-2.5 px-3 rounded-xl text-sm font-bold text-center cursor-pointer">Apply Now</button>
        </div>
      </article>`).join('')
      : `<div class="md:col-span-2 lg:col-span-3 text-center py-14 px-6 rounded-2xl bg-white border border-dashed border-ink-line">
           <p class="font-display font-bold text-xl text-navy-900">${activeInd !== 'All' ? 'No live mandates in ' + esc(activeInd) + ' right now' : 'No mandates match these filters'}</p>
           <p class="text-ink-mute mt-2">Clear a filter, or <a href="${EXT_APPLY_ENABLED ? esc(EXT_APPLY_BASE) : '#drop-cv'}" class="text-sky-deep font-semibold hover:underline">drop your CV</a> and we will match you when a fit opens.</p>
         </div>`;
    $$('[data-apply-job]', $('#jobs-grid')).forEach(btn => btn.addEventListener('click', () => {
      applyToJob(jobs.find(x => x.id === btn.dataset.applyJob));
    }));
  }

  /* ---------- Job Detail (JD) View ---------- */
  let currentJob = null;
  function setJdTab(tab) {
    $$('[data-jd-tab]').forEach(b => {
      const on = b.dataset.jdTab === tab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    $('#jd-panel-description').classList.toggle('hidden', tab !== 'description');
    $('#jd-panel-requirements').classList.toggle('hidden', tab !== 'requirements');
  }
  $$('[data-jd-tab]').forEach(b => b.addEventListener('click', () => setJdTab(b.dataset.jdTab)));
  if ($('#jd-apply-btn')) $('#jd-apply-btn').addEventListener('click', () => applyToJob(currentJob));

  function openJobDetail(ref) {
    const job = jobs.find(j => j.id.toLowerCase() === String(ref).toLowerCase() || (j.dbId && j.dbId === ref));
    if (!job) {
      location.hash = '#openings';
      return;
    }
    currentJob = job;
    $('#jd-bg').src = indImg(job.sectors[0] || job.industry);
    $('#jd-featured').classList.toggle('hidden', !job.featured);
    $('#jd-ref').textContent = job.id;
    $('#jd-type').textContent = job.type;
    $('#jd-title').textContent = job.title;
    $('#jd-sector-meta').textContent = job.sectors.join(' · ') || job.industry;
    $('#jd-loc-meta').textContent = job.location;
    $('#jd-exp').textContent = job.experience;
    $('#jd-loc').textContent = job.location;
    $('#jd-mode').textContent = job.workMode;
    $('#jd-desc-body').innerHTML = formatJdText(job.description || job.summary);
    $('#jd-req-body').innerHTML = formatJdText(job.requirements || 'Requirements will be discussed during the initial confidential screening call.');
    setJdTab('description');
  }

  function buildChips() {
    const mk = (n, label, c) =>
      `<button type="button" class="industry-chip ${activeInd === n ? 'active' : ''}" data-industry="${esc(n)}">${esc(label)} <span class="opacity-70 tnum">${c}</span></button>`;
    $('#industry-chips').innerHTML = mk('All', 'All sectors', jobs.length) + inds.map(i => mk(i[0], i[0], roleCount(i[0]))).join('');
    $$('.industry-chip').forEach(b => b.addEventListener('click', () => {
      activeInd = b.dataset.industry;
      history.replaceState(null, '', activeInd === 'All' ? '#openings' : '#openings/' + slug(activeInd));
      buildChips();
      renderJobs();
    }));
  }

  ['input', 'change'].forEach(ev => {
    ['#job-search-input', '#job-location-filter', '#job-type-filter', '#job-sort-select'].forEach(s => {
      $(s).addEventListener(ev, renderJobs);
    });
  });

  /* ---------- SPA Hash Routing: Home <-> Openings <-> Job JD <-> About ---------- */
  const homeV = $('#home-view');
  const opV = $('#openings-view');
  const jdV = $('#job-detail-view');
  const abV = $('#about-view');
  let curView = 'home';

  function setView(v) {
    curView = v;
    homeV.classList.toggle('hidden', v !== 'home');
    opV.classList.toggle('hidden', v !== 'openings');
    if (jdV) jdV.classList.toggle('hidden', v !== 'job');
    abV.classList.toggle('hidden', v !== 'about');
    const el = v === 'openings' ? opV : v === 'job' ? jdV : v === 'about' ? abV : homeV;
    if (el) {
      el.classList.remove('page-in');
      void el.offsetWidth;
      el.classList.add('page-in');
    }
    const want = (v === 'openings' || v === 'job') ? '#openings' : v === 'about' ? '#about' : '#none';
    navLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === want));
    requestAnimationFrame(heroFlip);
  }

  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h.startsWith('job/')) {
      const ref = h.slice(4);
      openJobDetail(ref);
      setView('job');
      scrollTo({ top: 0, behavior: 'instant' });
      onScroll();
    } else if (h === 'openings' || h.startsWith('openings/')) {
      const key = h.split('/')[1] || '';
      const hit = inds.find(i => slug(i[0]) === key);
      activeInd = hit ? hit[0] : 'All';
      buildChips();
      renderJobs();
      setView('openings');
      scrollTo({ top: 0, behavior: 'instant' });
      onScroll();
    } else if (h === 'about') {
      setView('about');
      scrollTo({ top: 0, behavior: 'instant' });
      onScroll();
    } else if (curView !== 'home') {
      setView('home');
      requestAnimationFrame(() => {
        const t = h && document.getElementById(h);
        if (t) t.scrollIntoView({ behavior: 'instant', block: 'start' });
        else scrollTo({ top: 0, behavior: 'instant' });
        onScroll();
      });
    }
  }
  addEventListener('hashchange', route);
  buildChips();
  renderJobs();
  route();

  /* ---------- Why GuideNX Shortlist Bars + Pipeline Loop ---------- */
  const whyVisual = $('#why-visual');
  if (whyVisual) {
    new IntersectionObserver((es, o) => {
      es.forEach(e => {
        if (e.isIntersecting) {
          $$('.hc-bar', whyVisual).forEach(b => { b.style.width = b.dataset.w + '%'; });
          const steps = $$('.pipe-step', whyVisual);
          let ps = 0;
          const tick = () => {
            if (ps === 0) steps.forEach(s => s.classList.remove('on'));
            if (ps < steps.length) steps[ps].classList.add('on');
            ps = (ps + 1) % (steps.length + 2);
          };
          tick();
          setInterval(tick, 1450);
          o.disconnect();
        }
      });
    }, { threshold: 0.3 }).observe(whyVisual);
  }

  /* ---------- Smooth Hero Scroll Parallax (No distortion, no overlap) ---------- */
  const flipMQ = matchMedia('(min-width:1024px) and (min-height:660px) and (prefers-reduced-motion:no-preference)');
  const heroPage = $('#hero-page');
  const heroContent = $('#hero-content');
  const heroShade = $('#hero-shade');
  const cue = $('#scroll-cue');
  const heroGrid = $('#hero-page .hero-grid');

  function heroFlip() {
    if (!flipMQ.matches || curView !== 'home') {
      if (heroContent) {
        heroContent.style.transform = '';
        heroContent.style.opacity = '';
      }
      heroPage.style.transform = '';
      heroPage.style.opacity = '';
      heroPage.style.pointerEvents = '';
      heroShade.style.opacity = '0';
      return;
    }
    const hh = heroPage.offsetHeight || innerHeight;
    const p = Math.min(1, Math.max(0, scrollY / hh));
    if (heroContent) {
      heroContent.style.transform = `translate3d(0, ${(p * 64).toFixed(1)}px, 0) scale(${(1 - p * 0.04).toFixed(4)})`;
      heroContent.style.opacity = String(Math.max(0, 1 - p * 1.15).toFixed(3));
    }
    heroShade.style.opacity = (p * 0.35).toFixed(3);
    if (cue) cue.style.opacity = String(Math.max(0, 1 - scrollY / (hh * 0.18)));
  }
  addEventListener('scroll', heroFlip, { passive: true });
  addEventListener('resize', heroFlip);
  heroFlip();
  addEventListener('mousemove', e => {
    if (flipMQ.matches && curView === 'home' && scrollY < innerHeight * 0.5 && heroGrid) {
      heroGrid.style.transform = `translate(${(e.clientX / innerWidth - 0.5) * -18}px,${(e.clientY / innerHeight - 0.5) * -18}px)`;
    }
  }, { passive: true });

  /* ---------- Services (8 Exact Services from Current Website, 4×2 Grid) ---------- */
  const services = [
    {
      title: 'CXO & Board Hiring',
      icon: 'account_balance',
      desc: 'Board-ready C-suite leaders and independent directors aligned with governance, ESG and strategic scale-up mandates.',
      deliv: ['Board matrix mapping', 'Confidential outreach', 'Governance & culture fit'],
      img: 'assets/images/hiring-solutions/cxo-board-hero.jfif',
      page: 'hiring-solutions/cxo-board-hiring.html'
    },
    {
      title: 'Executive Search',
      icon: 'workspace_premium',
      desc: 'Retained, confidential leadership search for senior business heads, VPs and functional leaders across 16 verticals.',
      deliv: ['Market mapping', 'Behavioural interviews', 'Calibrated 4–6 shortlist'],
      img: 'assets/images/hiring-solutions/executive-hiring-hero.jfif',
      page: 'hiring-solutions/executive-search.html'
    },
    {
      title: 'Confidential Search',
      icon: 'lock',
      desc: 'Discreet replacement and strategic leadership mandates handled under strict confidentiality from scoping to closure.',
      deliv: ['NDA-grade discretion', 'Blind market outreach', 'Private shortlisting'],
      img: 'assets/images/hiring-solutions/confidential-hiring-hero.jfif',
      page: 'hiring-solutions/confidential-search.html'
    },
    {
      title: 'Permanent Hiring',
      icon: 'work',
      desc: 'End-to-end permanent recruitment for critical mid-to-senior roles focused on long-term performance and retention.',
      deliv: ['Role calibration', 'Structured vetting', 'Offer & onboarding support'],
      img: 'assets/images/hiring-solutions/permanent-hiring-hero.jfif',
      page: 'hiring-solutions/permanent-hiring.html'
    },
    {
      title: 'Niche Roles',
      icon: 'biotech',
      desc: 'Hard-to-find technical, R&D, regulatory and domain-specific specialist talent across industrial and tech sectors.',
      deliv: ['Direct headhunting', 'Domain screening', 'Offer advisory'],
      img: 'assets/images/hiring-solutions/niche-roles-hero.png',
      page: 'hiring-solutions/niche-roles.html'
    },
    {
      title: 'Contract Staffing',
      icon: 'groups',
      desc: 'Agile, qualified professionals for project-based requirements, peak workloads and specialised short-term needs.',
      deliv: ['Rapid deployment', 'Pre-vetted bench', 'Flexible duration'],
      img: 'assets/images/hiring-solutions/contract-staffing-hero.png',
      page: 'hiring-solutions/contract-staffing.html'
    },
    {
      title: 'Bulk & Volume Hiring',
      icon: 'layers',
      desc: 'Structured, high-volume hiring drives for greenfield plants, expansion phases and large operational teams.',
      deliv: ['Drive planning', 'Multi-stage screening', 'Fast-track onboarding'],
      img: 'assets/images/hiring-solutions/bulk-volume-hiring-hero.jfif',
      page: 'hiring-solutions/bulk-volume-hiring.html'
    },
    {
      title: 'RPO Services',
      icon: 'hub',
      desc: 'Dedicated embedded recruitment process outsourcing pods to scale and manage your end-to-end hiring pipeline.',
      deliv: ['Dedicated recruiters', 'Weekly SLA tracking', 'Pipeline readiness'],
      img: 'assets/images/hiring-solutions/rpo-services-hero.jfif',
      page: 'hiring-solutions/rpo-services.html'
    }
  ];

  let svcIdx = 0;
  function renderServices(animate) {
    $('#services-grid').innerHTML = services.map((s, i) => `
      <button type="button" data-i="${i}" aria-pressed="${i === svcIdx}" class="svc-card spot text-left p-5 rounded-2xl border transition-all duration-300 flex items-center gap-3.5 ${i === svcIdx ? 'bg-navy-900 border-navy-900 text-white shadow-xl -translate-y-0.5' : 'bg-paper border-ink-line text-navy-900 hover:border-sky hover:-translate-y-0.5 hover:shadow-lg'}">
        <span class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${i === svcIdx ? 'bg-white/10 text-gold-bright' : 'bg-white border border-ink-line text-sky-deep'}">
          <span class="material-symbols-outlined">${s.icon}</span>
        </span>
        <span class="font-display font-bold leading-snug">${esc(s.title)}</span>
      </button>`).join('');

    const c = services[svcIdx];
    $('#svc-title').textContent = c.title;
    $('#svc-desc').textContent = c.desc;
    $('#svc-img').src = c.img;
    $('#svc-img').alt = c.title;
    $('#svc-img').classList.remove('pop');
    void $('#svc-img').offsetWidth;
    $('#svc-img').classList.add('pop');
    $('#svc-deliverables').innerHTML = c.deliv.map(d =>
      `<span class="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-sm font-medium">${esc(d)}</span>`
    ).join('');

    const more = $('#svc-more');
    if (c.page) {
      more.href = c.page;
      more.classList.remove('hidden');
      more.classList.add('inline-flex');
    } else {
      more.classList.add('hidden');
      more.classList.remove('inline-flex');
    }

    if (animate) {
      const b = $('#svc-body');
      b.classList.remove('pop');
      void b.offsetWidth;
      b.classList.add('pop');
    }
    $$('.svc-card').forEach(b => b.addEventListener('click', () => {
      svcIdx = +b.dataset.i;
      renderServices(true);
    }));
  }
  renderServices(false);

  /* ---------- Process Timeline ---------- */
  const processSteps = {
    employers: [
      ['Mandate scoping', 'Deep-dive into P&L context, team culture and non-negotiable competencies.', 'assignment'],
      ['Market mapping', 'Direct headhunting across target competitors and adjacent industries.', 'travel_explore'],
      ['Precision vetting', 'Structured behavioural interviews and fit validation.', 'fact_check'],
      ['Calibrated shortlist', '4–6 high-conviction profiles with detailed executive scorecards.', 'playlist_add_check'],
      ['Offer and onboarding', 'Compensation alignment, resignation management and a 90-day check-in.', 'handshake']
    ],
    candidates: [
      ['Profile submission', 'Upload your CV once to enter our confidential GuideNX bench.', 'upload_file'],
      ['Specialist review', 'Evaluated by sector leads, never filtered out by generic keyword bots.', 'person_search'],
      ['Confidential briefing', 'Full role, culture and compensation transparency before any introduction.', 'lock'],
      ['Interview coaching', 'Structured preparation aligned with client leadership expectations.', 'record_voice_over'],
      ['Seamless transition', 'Offer negotiation support and post-joining advisory.', 'trending_up']
    ]
  };
  function renderProcess(mode) {
    $('#process-steps').innerHTML = processSteps[mode].map((s, i) => `
      <div class="pop spot lift p-6 rounded-2xl bg-paper border border-ink-line" style="animation-delay:${i * 0.07}s">
        <div class="relative w-[68px] h-[68px] rounded-2xl bg-white border border-ink-line shadow-sm flex items-center justify-center mb-4">
          <span class="material-symbols-outlined text-sky-deep text-[30px]">${s[2]}</span>
          <span class="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-navy-900 text-white text-xs font-bold flex items-center justify-center tnum">${i + 1}</span>
        </div>
        <h3 class="font-display font-bold text-lg text-navy-900">${esc(s[0])}</h3>
        <p class="text-sm text-ink-mute leading-6 mt-1.5">${esc(s[1])}</p>
      </div>`).join('');
  }
  const onCls = 'px-5 py-2 rounded-full text-sm font-semibold transition-all bg-navy-900 text-white shadow';
  const offCls = 'px-5 py-2 rounded-full text-sm font-semibold transition-all text-ink-mute hover:text-navy-900';
  $('#toggle-employers').addEventListener('click', () => {
    $('#toggle-employers').className = onCls;
    $('#toggle-candidates').className = offCls;
    renderProcess('employers');
  });
  $('#toggle-candidates').addEventListener('click', () => {
    $('#toggle-candidates').className = onCls;
    $('#toggle-employers').className = offCls;
    renderProcess('candidates');
  });
  renderProcess('employers');
  new IntersectionObserver((es, o) => {
    es.forEach(e => {
      if (e.isIntersecting) {
        $('#process-line').classList.add('in');
        o.disconnect();
      }
    });
  }, { threshold: 0.4 }).observe($('#process-steps'));

  /* ---------- Feedback Carousel ---------- */
  const fb = [
    { quote: 'They understood the requirement beyond the job description, and consistently brought us relevant profiles that aligned with what we were actually looking for.', role: 'HR Head', sector: 'Engineering', tag: 'Client' },
    { quote: 'Even on roles we needed to fill quickly, the quality of shortlisted candidates never dropped. That combination of speed and precision made a real difference to our production timelines.', role: 'Managing Director', sector: 'Manufacturing', tag: 'Client' },
    { quote: 'Their approach was consultative from the start. They took the time to understand the project, the team, and exactly the kind of person who would thrive in that environment.', role: 'CEO', sector: 'Real Estate', tag: 'Client' },
    { quote: 'It wasn’t just about filling the position quickly. The person we hired fit our culture and has stayed with us — that’s the kind of hiring partner we needed.', role: 'HR Head', sector: 'FMCG', tag: 'Client' },
    { quote: 'GuideNX delivered a shortlist of four Plant Heads within 15 days. Every single candidate was board-ready, and our final hire transformed plant OEE in six months.', role: 'Managing Director', sector: 'Precision Engineering', tag: 'Client' },
    { quote: 'From the first confidential call to my CFO onboarding, GuideNX managed every detail with rare transparency and executive respect.', role: 'Chief Financial Officer', sector: 'Leadership placement', tag: 'Candidate' },
    { quote: 'They never flood your inbox with irrelevant CVs. Three profiles, three interviews, and one outstanding Head of Quality hired.', role: 'VP Operations', sector: 'Pharma', tag: 'Client' }
  ];
  let liveFb = fb;
  let fi = 0;
  let fbTimer;
  function renderFB() {
    if (!liveFb.length) return;
    $('#feedback-grid').innerHTML = [0, 1, 2].map((o, n) => {
      const f = liveFb[(fi + o) % liveFb.length];
      return `
        <figure class="pop spot lift p-7 rounded-2xl bg-white border border-ink-line shadow-sm flex flex-col justify-between" style="animation-delay:${n * 0.08}s">
          <div>
            <span class="font-display text-5xl leading-none text-gold-bright">“</span>
            <blockquote class="-mt-2 leading-7 text-ink">${esc(f.quote)}</blockquote>
          </div>
          <figcaption class="flex items-center justify-between pt-5 mt-6 border-t border-ink-line">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full bg-gradient-to-br from-sky to-navy-700 text-white flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-[20px]">business_center</span>
              </div>
              <div>
                <p class="font-semibold text-navy-900 leading-tight">${esc(f.role)} <span class="text-ink-mute font-normal">| ${esc(f.sector)}</span></p>
              </div>
            </div>
            <span class="px-2.5 py-1 rounded-full bg-paper border border-ink-line text-[11px] font-semibold text-ink-mute">${esc(f.tag)}</span>
          </figcaption>
        </figure>`;
    }).join('');
    $('#fb-dots').innerHTML = liveFb.map((_, i) =>
      `<span class="h-2 rounded-full transition-all duration-300 ${i === fi ? 'w-6 bg-navy-900' : 'w-2 bg-ink-line'}"></span>`
    ).join('');
  }
  const goFB = d => { fi = (fi + d + liveFb.length) % liveFb.length; renderFB(); restartFB(); };
  function restartFB() {
    clearInterval(fbTimer);
    if (!reduce) fbTimer = setInterval(() => { fi = (fi + 1) % liveFb.length; renderFB(); }, 7000);
  }
  $('#fb-prev').addEventListener('click', () => goFB(-1));
  $('#fb-next').addEventListener('click', () => goFB(1));
  $('#feedback-grid').addEventListener('mouseenter', () => clearInterval(fbTimer));
  $('#feedback-grid').addEventListener('mouseleave', restartFB);
  renderFB();
  restartFB();

  /* ---------- FAQ Accordion ---------- */
  const faqs = [
    ['What makes GuideNX Recruit different from volume staffing agencies?', 'We operate on a precision-led, judgement-over-volume model. Every mandate is led by a senior sector specialist who delivers 4–6 calibrated, interview-vetted profiles rather than unscreened CV dumps.'],
    ['How long does it typically take to receive a shortlist?', 'For most leadership and specialist mandates, we present our calibrated shortlist within 10 to 18 business days, depending on seniority and market niche.'],
    ['Is my CV kept confidential when I submit to GuideNX?', 'Yes. Your profile is confidential by default and is never shared with any client organisation without your explicit prior consent.'],
    ['Which geographies and industries do you cover?', 'We run mandates across all major Indian industrial and tech hubs, as well as global leadership searches across 16 specialised industry verticals.'],
    ['Do you offer psychometric assessments?', 'We are building a psychometric assessment portal to help you identify stronger candidates, especially for leadership roles. Contact us and we will let you know as soon as it launches.'],
    ['How do we initiate a hiring mandate?', 'Submit your requirement through the contact form or email hr@guidenx.com. A practice lead will connect within 24 business hours to scope the role.'],
    ['How can I find job listings near me?', 'Use the location filter in our current openings.'],
    ['How is GuideNX Recruit different from job search sites and job searching websites?', 'We are a recruitment firm. Sector specialists review your profile and match you on fit, not just keywords.']
  ];
  $('#faq-accordion').innerHTML = faqs.map((f, i) => `
    <div class="rounded-2xl border ${i === 0 ? 'border-sky bg-sky-mist/50' : 'border-ink-line bg-paper'} overflow-hidden transition-colors duration-300">
      <button type="button" aria-expanded="${i === 0}" class="faq-btn w-full px-6 py-5 text-left flex items-center justify-between gap-4 font-display font-semibold text-navy-900">
        <span>${esc(f[0])}</span>
        <span class="material-symbols-outlined shrink-0 transition-transform duration-300 ${i === 0 ? 'caret-up' : ''}">expand_more</span>
      </button>
      <div class="faq-panel ${i === 0 ? 'open' : ''}"><div><p class="px-6 pb-5 text-ink-mute leading-7">${esc(f[1])}</p></div></div>
    </div>`).join('');
  $$('.faq-btn').forEach(b => b.addEventListener('click', () => {
    const wrap = b.parentElement;
    const panel = $('.faq-panel', wrap);
    const open = panel.classList.toggle('open');
    b.setAttribute('aria-expanded', String(open));
    $('.material-symbols-outlined', b).classList.toggle('caret-up', open);
    wrap.classList.toggle('border-sky', open);
    wrap.classList.toggle('bg-sky-mist/50', open);
    wrap.classList.toggle('border-ink-line', !open);
    wrap.classList.toggle('bg-paper', !open);
  }));

  /* ---------- CV Upload Dropzone (only when inline form is present) ---------- */
  const cvDrop = $('#cv-drop');
  const cvFile = $('#cv-file');
  if (cvDrop && cvFile) {
    function showFile() {
      const f = cvFile.files && cvFile.files[0];
      if (!f) return;
      if (f.size > 10 * 1024 * 1024) {
        toast('Please choose a file smaller than 10 MB.');
        cvFile.value = '';
        $('#cv-label').textContent = 'Click to upload your CV, or drag and drop';
        return;
      }
      $('#cv-label').textContent = '✓ ' + f.name;
    }
    cvFile.addEventListener('change', showFile);
    ['dragenter', 'dragover'].forEach(ev => cvDrop.addEventListener(ev, e => {
      e.preventDefault();
      cvDrop.classList.add('border-sky', 'bg-sky-mist');
    }));
    ['dragleave', 'drop'].forEach(ev => cvDrop.addEventListener(ev, e => {
      e.preventDefault();
      cvDrop.classList.remove('border-sky', 'bg-sky-mist');
    }));
    cvDrop.addEventListener('drop', e => {
      if (e.dataTransfer.files.length) {
        cvFile.files = e.dataTransfer.files;
        showFile();
      }
    });
  }

  /* ---------- Form Submissions (Formspree + Safe Mailto Fallback) ---------- */
  function openMailFallback(form, subject) {
    const fields = [...form.querySelectorAll('input:not([type=file]):not([type=checkbox]):not([type=hidden]),textarea,select')]
      .map(el => {
        const lab = el.closest('div')?.querySelector('label');
        return [(lab ? lab.textContent : el.placeholder || 'Field').trim(), el.value.trim()];
      })
      .filter(f => f[1]);
    const body = fields.map(f => `${f[0]}: ${f[1]}`).join('\n');
    location.href = `mailto:${MAIL_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  /* ---------- Load Live Open Positions From DATABASE #1 (Jobs DB) ---------- */
  async function loadLiveJobs() {
    if (!JOBS_LIVE) return;
    try {
      const { data, error } = await JOBS_SB
        .from('public_jobs')
        .select('*')
        .order('is_featured', { ascending: false })
        .order('published_at', { ascending: false });
      if (!error && Array.isArray(data)) {
        jobs = data.map(j => ({
          id: j.reference_code,
          dbId: j.id,
          title: j.title,
          location: j.location,
          type: j.employment_type || 'Full-Time',
          ctc: 0,
          ctcLabel: 'Confidential',
          skills: [],
          sectors: Array.isArray(j.sectors) ? j.sectors : [],
          industry: (Array.isArray(j.sectors) && j.sectors[0]) || 'Executive Search',
          featured: Boolean(j.is_featured),
          experience: j.experience_label || 'Leadership',
          workMode: formatWorkMode(j.work_mode),
          description: j.description || j.summary || '',
          requirements: j.requirements || ''
        }));
        renderIndustriesGrid();
        buildChips();
        renderJobs();
        if (curView === 'job' && currentJob) openJobDetail(currentJob.id);
      }
    } catch (_) {
      // Keep gracefully rendered listings if DB #1 is unreachable
    }
  }
  loadLiveJobs();

  /* ---------- Form Status Helper + Mode Wiring ---------- */
  function setFormStatus(elId, msg, kind = 'info') {
    const el = $(elId);
    if (!el) return;
    if (!msg) { el.classList.add('hidden'); el.textContent = ''; return; }
    el.textContent = msg;
    el.className = 'text-sm font-medium rounded-xl px-4 py-3 ' + (
      kind === 'error' ? 'bg-red-50 text-red-700 border border-red-200'
      : kind === 'success' ? 'bg-sky-mist text-navy-900 border border-sky/40'
      : 'bg-paper text-ink-mute border border-ink-line'
    );
  }

  if ($('#clear-job-btn')) {
    $('#clear-job-btn').addEventListener('click', () => {
      const cvForm = $('#cv-form');
      if (cvForm) {
        cvForm.job_id.value = '';
        cvForm.job_reference.value = '';
        cvForm.job_title.value = '';
        cvForm.form_type.value = 'CV Submission — Talent Pool';
      }
      $('#applying-for').classList.add('hidden');
      $('#applying-for').classList.remove('flex');
    });
  }

  function setHireTag(isPsycho) {
    const hf = $('#hire-form');
    if (!hf) return;
    hf.inquiry_type.value = isPsycho ? 'psychometric_early_access' : 'general';
    hf.source_page.value = isPsycho ? '#psychometric-portal' : '#contact';
    const banner = $('#hire-tag-banner');
    if (banner) {
      banner.classList.toggle('hidden', !isPsycho);
      banner.classList.toggle('flex', isPsycho);
    }
    const roleInput = $('#hf-role');
    if (isPsycho && roleInput && !roleInput.value) roleInput.value = 'Psychometric Assessment Portal';
  }
  $$('[data-psycho-lead]').forEach(el => el.addEventListener('click', () => setHireTag(true)));
  if ($('#clear-hire-tag')) $('#clear-hire-tag').addEventListener('click', () => setHireTag(false));

  $('#hire-form').addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.target;
    const btn = form.querySelector('button[type=submit]');
    const origText = btn.textContent;
    setFormStatus('#hire-status', '');
    btn.disabled = true;
    btn.textContent = 'Submitting...';

    if (APPS_LIVE) {
      try {
        const res = await fetch(`${APPS_FUNCTIONS_URL}/submit-inquiry`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: APPS_KEY },
          body: JSON.stringify({
            inquiry_type: form.inquiry_type.value || 'general',
            name: form.name.value.trim(),
            company: form.company.value.trim(),
            email: form.email.value.trim(),
            role_title: form.role_title.value.trim(),
            message: form.message.value.trim(),
            source_page: form.source_page.value || '#contact',
            consent: form.consent.checked,
            consent_version: CFG.consentVersion || 'privacy-v1-2026-12',
            website: form.hp_website.value || ''
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error?.message || 'Submission failed.');
        form.reset();
        setHireTag(false);
        setFormStatus('#hire-status', data.message || 'Thank you. Our team will respond shortly.', 'success');
        toast(data.message || 'Inquiry submitted successfully.');
      } catch (err) {
        setFormStatus('#hire-status', err.message || 'Could not submit inquiry.', 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = origText;
      }
      return;
    }

    try {
      const fd = new FormData(form);
      const res = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        body: fd,
        headers: { Accept: 'application/json' }
      });
      if (res.ok) {
        location.href = 'thank-you.html';
        return;
      }
      throw new Error('Submission rejected');
    } catch (_) {
      toast('Opening your email app as backup — press send to reach hr@guidenx.com.');
      openMailFallback(form, 'Hiring requirement — GuideNX Recruit');
      btn.disabled = false;
      btn.textContent = origText;
    }
  });

  const cvFormEl = $('#cv-form');
  if (cvFormEl) cvFormEl.addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.target;
    const btn = form.querySelector('button[type=submit]');
    const origText = btn.textContent;
    const f = cvFile.files && cvFile.files[0];
    setFormStatus('#cv-status', '');
    btn.disabled = true;
    btn.textContent = 'Submitting...';

    if (APPS_LIVE) {
      try {
        if (!f) throw new Error('Please attach your CV (PDF, DOC, or DOCX).');
        if (f.size > 10 * 1024 * 1024) throw new Error('CV must be 10 MB or smaller.');

        setFormStatus('#cv-status', 'Validating details...', 'info');
        const initRes = await fetch(`${APPS_FUNCTIONS_URL}/submit-application/init`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: APPS_KEY },
          body: JSON.stringify({
            name: form.name.value.trim(),
            email: form.email.value.trim(),
            current_role: form.current_role.value.trim(),
            experience_years: form.experience_years.value ? Number(form.experience_years.value) : null,
            job_reference: form.job_reference.value || null,
            job_title: form.job_title.value || null,
            consent: form.consent.checked,
            consent_version: CFG.consentVersion || 'privacy-v1-2026-12',
            website: form.hp_website.value || '',
            file: { name: f.name, mime_type: f.type || 'application/pdf', size_bytes: f.size }
          })
        });
        const init = await initRes.json();
        if (!initRes.ok) throw new Error(init.error?.message || 'Submission failed.');

        if (init.upload?.signed_url) {
          setFormStatus('#cv-status', 'Uploading CV securely...', 'info');
          const upRes = await fetch(init.upload.signed_url, {
            method: 'PUT',
            headers: { 'Content-Type': f.type || 'application/pdf' },
            body: f
          });
          if (!upRes.ok) throw new Error('CV upload failed. Please try again.');

          const confRes = await fetch(`${APPS_FUNCTIONS_URL}/submit-application/confirm`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', apikey: APPS_KEY },
            body: JSON.stringify({ application_id: init.application_id })
          });
          const conf = await confRes.json();
          if (!confRes.ok) throw new Error(conf.error?.message || 'Could not confirm upload.');

          form.reset();
          form.job_id.value = '';
          form.job_reference.value = '';
          form.job_title.value = '';
          $('#applying-for').classList.add('hidden');
          $('#applying-for').classList.remove('flex');
          $('#cv-label').textContent = 'Click to upload your CV, or drag and drop';
          setFormStatus('#cv-status', `Thank you! Your CV has been received confidentially. Reference: ${conf.reference}.`, 'success');
          toast(`CV submitted — Ref: ${conf.reference}`);
        }
      } catch (err) {
        setFormStatus('#cv-status', err.message || 'Could not submit CV.', 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = origText;
      }
      return;
    }

    try {
      const fd = new FormData(form);
      fd.append('_subject', 'GuideNX CV submission' + (f ? ` (${f.name})` : ''));
      const res = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        body: fd,
        headers: { Accept: 'application/json' }
      });
      if (res.ok) {
        toast('Thank you! Your profile has been received confidentially.');
        form.reset();
        $('#cv-label').textContent = 'Click to upload your CV, or drag and drop';
        btn.disabled = false;
        btn.textContent = origText;
        return;
      }
      throw new Error('File upload rejected');
    } catch (_) {
      toast('Opening your email app — please attach your CV and press send.');
      openMailFallback(form, 'GuideNX CV submission' + (f ? ` (CV: ${f.name})` : ''));
      btn.disabled = false;
      btn.textContent = origText;
    }
  });

  /* ---------- Psychometric Assessment Launch Popup ---------- */
  const psychoModal = $('#psycho-modal');
  function openPsycho() {
    if (!psychoModal) return;
    psychoModal.classList.add('open');
    psychoModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closePsycho() {
    if (!psychoModal) return;
    psychoModal.classList.remove('open');
    psychoModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    try { sessionStorage.setItem('gnx_psycho_seen', '1'); } catch (_) {}
  }
  if (psychoModal) {
    $$('[data-open-psycho]').forEach(el => el.addEventListener('click', openPsycho));
    $$('[data-close-psycho]').forEach(el => el.addEventListener('click', closePsycho));
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && psychoModal.classList.contains('open')) closePsycho();
    });
    let alreadySeen = false;
    try { alreadySeen = sessionStorage.getItem('gnx_psycho_seen') === '1'; } catch (_) {}
    if (!alreadySeen && curView === 'home') {
      setTimeout(() => {
        if (curView === 'home') openPsycho();
      }, 3200);
    }
  }

  /* ---------- Observe Reveals ---------- */
  observeReveals();
  new MutationObserver(() => observeReveals()).observe(document.body, { childList: true, subtree: true });
})();
