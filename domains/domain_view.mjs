/* ==========================================================================
   Modular ES6 Domain View (Daniela Baron Vanilla Routing Experiment pattern)
   Loaded dynamically via `import('./domain_view.mjs')` over HTTP(S).
   ========================================================================== */

export function render(ctx) {
  const DOMAINS = window.HER_DOMAINS || {};
  const slug = (ctx && ctx.slug) || 'quantum';
  const domain = DOMAINS[slug];

  const pageMain = document.getElementById('domainPageMain');
  const splitGrid = document.getElementById('domainSplitGrid');
  const notFoundBox = document.getElementById('domainNotFound');

  if (!domain) {
    splitGrid?.classList.add('d-none');
    notFoundBox?.classList.remove('d-none');
    document.title = 'Domain Not Found · HER Club';
    return;
  }

  splitGrid?.classList.remove('d-none');
  notFoundBox?.classList.add('d-none');

  document.title = domain.title.replace(/&amp;/g, '&');
  if (pageMain) pageMain.style.setProperty('--g-domain', domain.gradient);
  document.documentElement.style.setProperty('--g-domain', domain.gradient);

  const bannerImg = document.getElementById('domainBannerImg');
  if (bannerImg) {
    bannerImg.style.display = '';
    bannerImg.src = domain.banner;
    bannerImg.alt = domain.heading.replace(/&amp;/g, '&');
  }

  const iconEl = document.getElementById('domainTitleIcon');
  if (iconEl) iconEl.className = `bi ${domain.icon}`;

  const titleEl = document.getElementById('domainMainTitle');
  if (titleEl) titleEl.innerHTML = domain.heading;

  const kickerEl = document.getElementById('domainKicker');
  if (kickerEl) kickerEl.textContent = domain.kicker;

  const overviewEl = document.getElementById('domainOverviewText');
  if (overviewEl) overviewEl.textContent = domain.overview;

  const facCount = document.getElementById('facultyCount');
  if (facCount) facCount.textContent = domain.facultyCount;

  const facGrid = document.getElementById('facultyGrid');
  if (facGrid) facGrid.innerHTML = domain.facultyHtml;

  const stuCount = document.getElementById('studentsCount');
  if (stuCount) stuCount.textContent = domain.studentsCount;

  const memberGrid = document.getElementById('memberGrid');
  if (memberGrid) {
    memberGrid.innerHTML = domain.studentsHtml;
    memberGrid.querySelectorAll('.member-profile-btn').forEach(a => {
      a.setAttribute('href', '../profiles/student_profile.html');
    });
  }
}

export function mount(ctx) {
  if (ctx && typeof ctx.onMountDomain === 'function') {
    ctx.onMountDomain(ctx.slug);
  }
}

export function unmount() {}

export default { render, mount, unmount };
