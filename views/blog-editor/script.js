/* ==========================================================================
   HER Club · Scientific Blog Studio View (views/blog-editor/script.js)
   Mounts the stateless editor engine with full destroy() lifecycle cleanup.
   ========================================================================== */
import { mountViewStyles } from '../../lib/view-styles.js';

export default class BlogEditorView {
  constructor({ basePath = '/', container = null, route = '/blog-editor', router = null } = {}) {
    this.basePath = String(basePath || '/').endsWith('/') ? String(basePath || '/') : `${basePath}/`;
    this.container = container || document.getElementById('app');
    this.route = route;
    this.router = router;

    this._unmountStyles = null;
    this._studioInstance = null;
    this._destroyed = false;
  }

  async init() {
    this._destroyed = false;

    this._unmountStyles = await mountViewStyles(
      this.basePath,
      ['styles/blog.css', 'styles/blog-editor.css'],
      'blog-editor'
    );
    if (this._destroyed) return;

    if (typeof window.mountHERBlogStudio === 'function') {
      this._studioInstance = window.mountHERBlogStudio({
        basePath: this.basePath,
        assetBase: `${this.basePath}assets/`
      });
    }

    // Pre-fill author metadata from authenticated student session if empty
    const authUser = window.HerAuth && window.HerAuth.getUser ? window.HerAuth.getUser() : null;
    if (authUser && window.HERBlogStudio && typeof window.HERBlogStudio.getPayload === 'function') {
      const payload = window.HERBlogStudio.getPayload();
      const authorEl = this.container?.querySelector('#heroAuthorInput');
      const urlEl = this.container?.querySelector('#heroAuthorUrlInput');
      if (authorEl && !authorEl.value.trim() && authUser.name) {
        authorEl.value = authUser.name.toUpperCase();
        authorEl.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (urlEl && !urlEl.value.trim() && authUser.student_id && !payload.authorUrl) {
        urlEl.value = this.router
          ? this.router.buildFullPath(`/profile/${encodeURIComponent(authUser.student_id)}`)
          : `/profile/${encodeURIComponent(authUser.student_id)}`;
        urlEl.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
  }

  destroy() {
    this._destroyed = true;
    if (this._studioInstance && typeof this._studioInstance.destroy === 'function') {
      this._studioInstance.destroy();
      this._studioInstance = null;
    }
    if (typeof this._unmountStyles === 'function') {
      this._unmountStyles();
      this._unmountStyles = null;
    }
  }
}
