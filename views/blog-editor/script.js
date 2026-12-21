/* ==========================================================================
   HER Club · Scientific Blog Studio View (views/blog-editor/script.js)
   Mounts the stateless editor engine with full destroy() lifecycle cleanup.
   ========================================================================== */
import { mountViewStyles } from '../../lib/view-styles.js';
import { mountTagPicker } from '../../lib/tag-picker.js';

export default class BlogEditorView {
  constructor({ basePath = '/', container = null, route = '/blog-editor', router = null } = {}) {
    this.basePath = String(basePath || '/').endsWith('/') ? String(basePath || '/') : `${basePath}/`;
    this.container = container || document.getElementById('app');
    this.route = route;
    this.router = router;

    this._unmountStyles = null;
    this._studioInstance = null;
    this._tagPicker = null;
    this._abortController = null;
    this._editingBlogId = null;
    this._pendingPublish = null;
    this._destroyed = false;
  }

  _escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  _normalizePublishCover(rawCover) {
    const cover = String(rawCover || '').trim();
    if (!cover) return null;
    if (/^data:image\//i.test(cover)) {
      return null;
    }
    if (/^https?:\/\//i.test(cover)) {
      return cover.length <= 2083 ? [cover] : null;
    }
    let rel = cover.replace(/^\/+/, '');
    if (rel.startsWith('images/')) rel = `assets/${rel}`;
    if (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)) {
      try {
        const absUrl = new URL(rel, `${window.location.origin}${this.basePath}`).href;
        if (/^https?:\/\//i.test(absUrl) && absUrl.length <= 2083) {
          return [absUrl];
        }
      } catch (_) {}
    }
    return null;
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

    const initialEditorTags = (window.HERBlogStudio && typeof window.HERBlogStudio.getPayload === 'function')
      ? (window.HERBlogStudio.getPayload().tags || [])
      : [];
    this._tagPicker = mountTagPicker(this.container?.querySelector('#blogTagPicker'), {
      signal,
      initialTags: initialEditorTags,
      onChange: (nextTags) => {
        window.HERBlogStudio?.setTags?.(nextTags);
      }
    });

    // Load blog draft if navigated from "Edit" on a published blog
    try {
      const rawDraft = sessionStorage.getItem('herclub_edit_blog_draft');
      if (rawDraft && window.HERBlogStudio && typeof window.HERBlogStudio.setPayload === 'function') {
        sessionStorage.removeItem('herclub_edit_blog_draft');
        const draft = JSON.parse(rawDraft);
        if (draft && typeof draft === 'object') {
          this._editingBlogId = draft.id || null;
          window.HERBlogStudio.setPayload(draft);
          this._tagPicker?.setTags(draft.tags || []);
          this._showToast(`Loaded "${draft.title || 'Article'}" for editing.`);
        }
      }
    } catch (_) {}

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

    // Wire Publish to Warning Modal -> POST /api/blogs (or PATCH when editing)
    const publishBtn = this.container?.querySelector('#btnPublishBlog');
    const publishModal = this.container?.querySelector('#publishConfirmModal');
    const publishSummary = this.container?.querySelector('#publishConfirmSummary');
    const publishClose = this.container?.querySelector('#publishModalClose');
    const publishCancel = this.container?.querySelector('#publishModalCancel');
    const confirmPublishBtn = this.container?.querySelector('#btnConfirmPublish');

    const closePublishModal = () => {
      publishModal?.classList.remove('open');
    };

    publishClose?.addEventListener('click', closePublishModal, { signal });
    publishCancel?.addEventListener('click', closePublishModal, { signal });
    publishModal?.addEventListener('click', e => {
      if (e.target === publishModal) closePublishModal();
    }, { signal });

    publishBtn?.addEventListener('click', () => {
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
      const rawCover = String(payload.coverUrl || '').trim();
      const images = this._normalizePublishCover(rawCover);

      if (title.length < 3 || article.length < 10 || !tags.length) {
        this._showToast('Title (3+ chars), content (10+ chars), and at least 1 valid backend tag are required.');
        return;
      }

      this._pendingPublish = { title, article, images, tags };

      if (publishSummary) {
        const isLocalDataUrl = /^data:image\//i.test(rawCover);
        const coverStatus = isLocalDataUrl
          ? '<span style="color:#d97706;">Local uploaded file cannot be sent (backend only accepts <code>https://</code> image URLs &le; 2083 chars). Paste an <code>https://</code> URL or reset to default banner, or continue without a cover.</span>'
          : (!images
            ? '<span style="color:#d97706;">No valid <code>https://</code> cover URL (will publish without cover image)</span>'
            : `<span>${this._escapeHtml(images[0])}</span>`);
        publishSummary.innerHTML =
          `<div><strong>Mode:</strong> ${this._editingBlogId ? `Update Blog #${this._escapeHtml(this._editingBlogId)}` : 'New Publication'}</div>` +
          `<div><strong>Title:</strong> ${this._escapeHtml(title)}</div>` +
          `<div><strong>Tags:</strong> ${this._escapeHtml(tags.join(', '))}</div>` +
          `<div><strong>Cover Image:</strong> ${coverStatus}</div>`;
      }

      publishModal?.classList.add('open');
    }, { signal });

    confirmPublishBtn?.addEventListener('click', async () => {
      if (!this._pendingPublish) return;
      const { title, article, images, tags } = this._pendingPublish;
      confirmPublishBtn.disabled = true;
      if (publishBtn) publishBtn.disabled = true;

      try {
        let saved = null;
        if (this._editingBlogId && typeof window.HERApi.updateBlog === 'function') {
          try {
            saved = await window.HERApi.updateBlog(this._editingBlogId, { title, article, images, tags }, signal);
          } catch (updErr) {
            if (updErr && (updErr.status === 404 || updErr.status === 405)) {
              throw new Error('Backend does not support editing published blogs yet (PATCH /api/blogs/{id} missing).');
            }
            throw updErr;
          }
        } else {
          saved = await window.HERApi.createBlog({ title, article, images, tags }, signal);
        }
        if (this._destroyed) return;
        closePublishModal();
        this._pendingPublish = null;
        this._editingBlogId = null;
        this._showToast(`Published blog #${saved.id}!`);
        if (saved && saved.id && this.router) {
          this.router.navigate(`/blog/${saved.id}`, true);
        }
      } catch (err) {
        if (!this._destroyed && err?.name !== 'AbortError') {
          this._showToast((err && err.message) || 'Failed to publish blog.');
        }
      } finally {
        confirmPublishBtn.disabled = false;
        if (publishBtn) publishBtn.disabled = false;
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
