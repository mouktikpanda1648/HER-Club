/* ==========================================================================
   HER Club · 404 Not Found View (views/not-found/script.js)
   ========================================================================== */
export default class NotFoundView {
  constructor({ basePath = '/', container = null, route = '/', router = null } = {}) {
    this.basePath = basePath;
    this.container = container || document.getElementById('app');
    this.route = route;
    this.router = router;
  }

  init() {
    const pathEl = this.container?.querySelector('#notFoundPath');
    if (pathEl) pathEl.textContent = this.route || window.location.pathname || '/';
    this.router?.hydrateLinks(this.container);
  }

  destroy() {}
}
