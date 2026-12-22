/* ==========================================================================
   HER Club · About Us View (views/about/script.js)
   ========================================================================== */

export default class AboutView {
  constructor({ basePath = '/', container = null, route = '/about', router = null } = {}) {
    this.basePath = String(basePath || '/').endsWith('/') ? String(basePath || '/') : `${basePath}/`;
    this.container = container || document.getElementById('app');
    this.route = route;
    this.router = router;
    this._destroyed = false;
  }

  async init() {
    this._destroyed = false;
    this.router?.hydrateLinks(this.container);
  }

  destroy() {
    this._destroyed = true;
  }
}
