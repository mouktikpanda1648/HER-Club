/* ==========================================================================
   HER Club · Shared Domain View Factory (lib/domain-view-factory.js)
   Powers all 7 flattened views/<domain-slug>/script.js modules cleanly
   without duplicating DOM setup or BlogFeed filtering logic.
   ========================================================================== */
import { mountViewStyles } from './view-styles.js';

export function createDomainViewClass(slug) {
  return class DomainView {
    constructor({ basePath = '/', container = null, route = '/', router = null } = {}) {
      this.slug = slug;
      this.basePath = String(basePath || '/').endsWith('/') ? String(basePath || '/') : `${basePath}/`;
      this.container = container || document.getElementById('app');
      this.route = route;
      this.router = router;
      this._abortController = null;
      this._unmountStyles = null;
      this._blogFeed = null;
      this._destroyed = false;
    }

    async init() {
      this._destroyed = false;
      this._abortController = new AbortController();
      const { signal } = this._abortController;

      this._unmountStyles = await mountViewStyles(
        this.basePath,
        ['styles/domain.css', 'components/blog_feed.css'],
        `domain-${this.slug}`
      );
      if (this._destroyed) return;

      const domains = window.HER_DOMAINS || {};
      const domain = domains[this.slug];
      const pageMain = this.container?.querySelector('#domainPageMain');
      const splitGrid = this.container?.querySelector('#domainSplitGrid');
      const notFoundBox = this.container?.querySelector('#domainNotFound');
      const filterRow = this.container?.querySelector('#blogFilterRow');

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

      const bannerImg = this.container?.querySelector('#domainBannerImg');
      if (bannerImg) {
        bannerImg.style.display = '';
        bannerImg.addEventListener('error', () => { bannerImg.style.display = 'none'; }, { once: true, signal });
        bannerImg.src = `${this.basePath}${String(domain.banner || '').replace(/^\/+/, '')}`;
        bannerImg.alt = domain.heading.replace(/&amp;/g, '&');
      }

      const iconEl = this.container?.querySelector('#domainTitleIcon');
      const titleEl = this.container?.querySelector('#domainMainTitle');
      const kickerEl = this.container?.querySelector('#domainKicker');
      const overviewEl = this.container?.querySelector('#domainOverviewText');
      const facCountEl = this.container?.querySelector('#facultyCount');
      const facGridEl = this.container?.querySelector('#facultyGrid');
      const stuCountEl = this.container?.querySelector('#studentsCount');
      const stuGridEl = this.container?.querySelector('#memberGrid');
      const feedContainer = this.container?.querySelector('#domainBlogFeed');

      if (iconEl) iconEl.className = `bi ${domain.icon}`;
      if (titleEl) titleEl.innerHTML = domain.heading;
      if (kickerEl) kickerEl.textContent = domain.kicker;
      if (overviewEl) overviewEl.textContent = domain.overview;

      if (facCountEl) facCountEl.textContent = domain.facultyCount;
      if (facGridEl) facGridEl.innerHTML = domain.facultyHtml;

      if (stuCountEl) stuCountEl.textContent = domain.studentsCount;
      if (stuGridEl) {
        stuGridEl.innerHTML = domain.studentsHtml;
        // Bind clean SPA profile links to student cards (default sample students mapped by slug)
        const domainDefaultStudentMap = {
          quantum: 'B125042',
          ai_vision: 'B125088',
          hardware_security: 'B225034',
          nanoelectronics_vlsi: 'B225017',
          remote_sensing: 'B125064',
          robotics: 'B325011',
          spintronics: 'B225092'
        };
        const targetId = domainDefaultStudentMap[this.slug] || 'B126116';
        stuGridEl.querySelectorAll('.member-profile-btn').forEach(a => {
          const cleanRoute = `/profile/${targetId}`;
          a.setAttribute('href', `${this.basePath}profile/${targetId}`);
          a.setAttribute('data-route', cleanRoute);
        });
      }

      if (feedContainer && window.BlogFeed) {
        this._blogFeed = new window.BlogFeed(feedContainer, {
          autoLoad: false,
          limit: 5,
          basePath: this.basePath
        });
        this._blogFeed.load({ v: [this.slug], t: [], page: 1 });
      }

      if (filterRow) {
        filterRow.innerHTML = (domain.filterChips || []).map((c, idx) => `
          <button type="button"
                  class="blog-filter-chip${idx === 0 ? ' active' : ''}"
                  data-filter="${c.filter}">
            ${c.label}
          </button>
        `).join('');

        const chipBtns = [...filterRow.querySelectorAll('.blog-filter-chip')];
        chipBtns.forEach(btn => {
          btn.addEventListener('click', () => {
            chipBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const filter = (btn.dataset.filter || 'ALL').trim();
            this._blogFeed?.load({
              v: [this.slug],
              t: filter.toUpperCase() === 'ALL' ? [] : [filter],
              page: 1
            });
          }, { signal });
        });
      }
    }

    destroy() {
      this._destroyed = true;
      if (this._abortController) {
        this._abortController.abort();
        this._abortController = null;
      }
      if (this._blogFeed && this._blogFeed._abortController) {
        this._blogFeed._abortController.abort();
      }
      this._blogFeed = null;
      if (typeof this._unmountStyles === 'function') {
        this._unmountStyles();
        this._unmountStyles = null;
      }
    }
  };
}
