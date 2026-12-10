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
    this._abortController = null;
    this._destroyed = false;
  }

  _showToast(msg) {
    const toast = this.container?.querySelector('#editorToast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2800);
  }

  async init() {
    this._destroyed = false;
    this._abortController = new AbortController();
    const { signal } = this._abortController;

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

    // Wire Publish to POST /api/blogs
    const publishBtn = this.container?.querySelector('#btnPublishBlog');
    publishBtn?.addEventListener('click', async () => {
      if (!window.HERApi || !window.HERApi.isConfigured()) {
        this._showToast('Set API_BASE_URL in js/api-config.js to publish to backend.');
        return;
      }
      if (!window.HerAuth || !window.HerAuth.hasBackendSession || !window.HerAuth.hasBackendSession()) {
        this._showToast('Sign in with Google (/login) to obtain a backend JWT before publishing.');
        return;
      }
      if (!window.HERBlogStudio || typeof window.HERBlogStudio.getPayload !== 'function') return;

      const payload = window.HERBlogStudio.getPayload();
      const title = String(payload.title || '').trim();
      const article = String(payload.content || '').trim();
      const tags = Array.isArray(payload.tags) ? payload.tags.filter(Boolean) : [];
      const cover = String(payload.coverUrl || '').trim();
      const images = /^https?:\/\//i.test(cover) ? [cover] : null;

      if (title.length < 3 || article.length < 10 || !tags.length) {
        this._showToast('Title (3+ chars), content (10+ chars), and at least 1 valid backend tag are required.');
        return;
      }

      publishBtn.disabled = true;
      try {
        const created = await window.HERApi.createBlog({ title, article, images, tags }, signal);
        if (this._destroyed) return;
        this._showToast(`Published blog #${created.id}!`);
        if (created && created.id && this.router) {
          this.router.navigate(`/blog/${created.id}`, true);
        }
      } catch (err) {
        if (!this._destroyed && err?.name !== 'AbortError') {
          this._showToast((err && err.message) || 'Failed to publish blog.');
        }
      } finally {
        publishBtn.disabled = false;
      }
    }, { signal });
  }

  destroy() {
    this._destroyed = true;
    if (this._abortController) {
      this._abortController.abort();
      this._abortController = null;
    }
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
