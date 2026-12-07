/* ==========================================================================
   HER Club · 404 Not Found View (views/not-found/script.js)
   Renders inside <main id="app"> beneath the global <her-navbar>.
   ========================================================================== */
export default class NotFoundView {
  constructor({ basePath = '/', container = null, route = '/', router = null } = {}) {
    this.basePath = basePath;
    this.container = container || document.getElementById('app');
    this.route = route;
    this.router = router;
    this._abortController = null;
  }

  init() {
    this._abortController = new AbortController();
    document.title = '404 · Page Not Found · HER Club';

    const pathEl = this.container?.querySelector('#notFoundPath');
    if (pathEl) {
      pathEl.textContent = this.route || window.location.pathname || '/';
    }

    const matchLink = this.container?.querySelector('#notFoundMatchLink');
    const syncAuthLink = () => {
      const loggedIn = Boolean(window.HerAuth && window.HerAuth.isLoggedIn());
      if (matchLink) matchLink.style.display = loggedIn ? 'inline-flex' : 'none';
    };
    syncAuthLink();

    window.addEventListener('herclub:auth-changed', syncAuthLink, {
      signal: this._abortController.signal
    });

    this.router?.hydrateLinks(this.container);
  }

  destroy() {
    if (this._abortController) {
      this._abortController.abort();
      this._abortController = null;
    }
  }
}
