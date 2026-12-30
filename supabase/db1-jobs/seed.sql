-- ============================================================
-- GuideNX Recruit — DATABASE 1: JOBS DB (Optional Seed)
-- Seeds the 9 current open positions (GNX-2401–2409).
-- Safe to re-run (ON CONFLICT DO NOTHING).
-- ============================================================

insert into public.jobs (
  reference_code, slug, title, sectors, location, work_mode,
  employment_type, experience_label, summary, description,
  requirements, is_featured, status, published_at
) values
  ('GNX-2401', 'plant-head-gnx-2401', 'Plant Head',
   array['Engineering & Manufacturing', 'Automotive & Auto Components'],
   'Pune', 'onsite', 'Full-Time', '15–20 years',
   'Lead multi-plant operations, P&L delivery, and lean transformation initiatives.',
   E'We are seeking an accomplished Plant Head to lead multi-plant operations, P&L delivery, and lean transformation initiatives.\nResponsibilities:\n1. Own overall plant P&L, output, quality benchmarks, and on-time delivery.\n2. Drive Lean Manufacturing, TPM, and OEE improvement initiatives.\n3. Lead EHS compliance, preventive maintenance, and safety culture.\n4. Build high-performing shift, engineering, and quality leadership teams.',
   E'B.E. / B.Tech in Mechanical or Industrial Engineering (MBA preferred).\n15–20 years in progressive manufacturing leadership with full plant P&L ownership.',
   true, 'open', now()),

  ('GNX-2402', 'chief-financial-officer-gnx-2402', 'Chief Financial Officer (CFO)',
   array['Banking & Insurance', 'Professional Services'],
   'Mumbai', 'hybrid', 'Full-Time', '18–25 years',
   'Strategic financial leadership covering fundraising, compliance, and board reporting.',
   E'Strategic financial leadership mandate overseeing fundraising, treasury, M&A readiness, governance, and board reporting.\nResponsibilities:\n1. Lead long-range financial planning, capital allocation, and EBITDA expansion.\n2. Oversee IPO readiness, statutory audits, compliance, and investor relations.\n3. Structure fundraising and evaluate strategic M&A opportunities.',
   E'Chartered Accountant (CA) and/or MBA Finance.\n18–25 years of finance leadership, including prior CFO or Group Finance Director tenure.',
   true, 'open', now()),

  ('GNX-2403', 'head-of-hr-gnx-2403', 'Head of HR',
   array['IT & Software Services', 'Professional Services'],
   'Bengaluru', 'hybrid', 'Full-Time', '12–18 years',
   'Shape organisation design, leadership development, and strategic talent acquisition.',
   E'Mandate to shape organisation design, leadership development, culture, and strategic talent acquisition.\nResponsibilities:\n1. Build and execute the multi-year people strategy aligned with business growth.\n2. Lead organisation design, succession planning, and leadership capability programs.\n3. Partner with business heads on strategic hiring for critical roles.',
   E'Postgraduate degree / MBA in Human Resources.\n12–18 years in strategic HR leadership across fast-scaling organisations.',
   false, 'open', now()),

  ('GNX-2404', 'regional-sales-manager-gnx-2404', 'Regional Sales Manager',
   array['Consumer Products & FMCG', 'Engineering & Manufacturing'],
   'Delhi NCR', 'hybrid', 'Full-Time', '8–12 years',
   'Drive regional revenue expansion and strategic distributor partnerships.',
   E'Drive regional B2B revenue expansion, distributor networks, and strategic enterprise account growth.\nResponsibilities:\n1. Deliver regional revenue, margin, and market-share targets.\n2. Expand distributor, dealer, and key-account relationships.\n3. Coach field sales managers and track funnel conversion.',
   E'Graduate in any discipline; MBA in Sales & Marketing preferred.\n8–12 years of proven B2B / channel sales leadership.',
   false, 'open', now()),

  ('GNX-2405', 'senior-software-engineer-gnx-2405', 'Senior Software Engineer',
   array['IT & Software Services'],
   'Bengaluru', 'remote', 'Full-Time', '6–10 years',
   'Architect resilient cloud-native platforms and mentor core engineering teams.',
   E'Architect resilient cloud-native platforms and mentor core engineering teams on high-throughput distributed systems.\nResponsibilities:\n1. Design, build, and scale backend services with strong reliability.\n2. Lead technical design reviews and engineering best practices.\n3. Optimise database performance and API latency.',
   E'B.Tech / M.Tech in Computer Science or equivalent experience.\n6–10 years building production distributed systems on modern cloud infrastructure.',
   false, 'open', now()),

  ('GNX-2406', 'quality-head-gnx-2406', 'Quality Head',
   array['Healthcare, Pharma & Life Sciences', 'Chemicals, Glass & Paints'],
   'Ahmedabad', 'onsite', 'Full-Time', '12–16 years',
   'Oversee regulatory audits, QA systems, and continuous quality improvement.',
   E'Oversee quality assurance systems, regulatory audits, and continuous improvement across pharma and specialty chemical operations.\nResponsibilities:\n1. Ensure adherence to ISO, GMP, and international regulatory norms.\n2. Manage customer, statutory, and regulatory inspections.\n3. Drive CAPA, root-cause investigations, and Six Sigma programs.',
   E'M.Pharm / M.Sc Chemistry / B.Tech Chemical Engineering.\n12–16 years in pharma or specialty chemical quality leadership.',
   false, 'open', now()),

  ('GNX-2407', 'branch-manager-gnx-2407', 'Branch Manager',
   array['Banking & Insurance'],
   'Mumbai', 'onsite', 'Full-Time', '7–11 years',
   'Grow HNI book size, team performance, and branch compliance standards.',
   E'Lead branch profitability, HNI wealth relationship growth, service quality, and regulatory compliance.\nResponsibilities:\n1. Grow deposits, wealth AUM, and cross-sell revenue.\n2. Ensure strict adherence to KYC, AML, and audit guidelines.\n3. Lead and mentor relationship managers and branch staff.',
   E'Graduate / MBA in Finance or Banking.\n7–11 years in retail/wealth banking with at least 3 years managing a full branch.',
   false, 'open', now()),

  ('GNX-2408', 'supply-chain-manager-gnx-2408', 'Supply Chain Manager',
   array['Logistics & Supply Chain', 'Retail & E-Commerce'],
   'Pune', 'hybrid', 'Full-Time', '8–14 years',
   'Optimise end-to-end fulfilment, vendor SLAs, and network inventory turns.',
   E'Optimise end-to-end fulfilment, S&OP planning, vendor SLAs, and network inventory turns.\nResponsibilities:\n1. Run monthly S&OP cycles aligning demand with capacity.\n2. Manage 3PL partners, freight contracts, and SLA performance.\n3. Reduce lead times and logistics cost per unit.',
   E'Engineering degree and/or MBA in Supply Chain / Operations.\n8–14 years managing multi-node supply chains or fulfilment networks.',
   false, 'open', now()),

  ('GNX-2409', 'production-supervisor-gnx-2409', 'Production Supervisor',
   array['Engineering & Manufacturing', 'Automotive & Auto Components'],
   'Ahmedabad', 'onsite', 'Full-Time', '5–9 years',
   'Manage shift throughput, EHS compliance, and shop-floor Kaizen goals.',
   E'Manage shift throughput, EHS compliance, operator scheduling, and shop-floor Kaizen goals.\nResponsibilities:\n1. Supervise daily shift production plans for output and quality.\n2. Enforce safety protocols, PPE compliance, and 5S standards.\n3. Train line operators and lead daily Kaizen huddles.',
   E'Diploma / B.E. in Mechanical, Production, or Industrial Engineering.\n5–9 years supervising manufacturing shifts.',
   false, 'open', now())
on conflict (reference_code) do nothing;
