/* Unified v9 UI script for hiring-solutions/*.html */
(() => {
  const CFG = window.GUIDENX_CONFIG || {};
  if (CFG.recruitProApplyEnabled && CFG.recruitProApplyUrl) {
    const base = CFG.recruitProApplyUrl.replace(/\/+$/, '') + '/';
    document.querySelectorAll('a[href$="#drop-cv"]').forEach(a => { a.href = base; a.removeAttribute('target'); });
  }
  const SOCIAL = {
    linkedin: 'https://www.linkedin.com/company/guidenx/',
    instagram: 'https://www.instagram.com/guide_nx?utm_source=qr&evlk=d200bGkyNXl6ZTZq'
  };
  const prog = document.getElementById('gnx-progress');
  const burger = document.getElementById('gnx-burger');
  const mm = document.getElementById('gnx-mobile-menu');
  const toastEl = document.getElementById('gnx-toast');
  const toastMsg = document.getElementById('gnx-toast-msg');

  let toastT;
  const toast = msg => {
    if (!toastEl || !toastMsg) return;
    toastMsg.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('show'), 4000);
  };

  if (prog) {
    addEventListener('scroll', () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      prog.style.width = (h > 0 ? (scrollY / h) * 100 : 0) + '%';
    }, { passive: true });
  }

  if (burger && mm) {
    burger.addEventListener('click', () => {
      const open = mm.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(open));
      const icon = burger.querySelector('.material-symbols-outlined');
      if (icon) icon.textContent = open ? 'close' : 'menu';
    });
  }

  document.querySelectorAll('[data-social]').forEach(a => {
    const u = SOCIAL[a.dataset.social];
    if (u) a.href = u;
    else a.addEventListener('click', e => {
      e.preventDefault();
      toast('This page link will be added soon.');
    });
  });
})();
