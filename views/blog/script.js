/* ==========================================================================
   HER Club · Scientific Blog Reader View (views/blog/script.js)
   Handles clean routes (/blog & /blog/:slug) with data/blogs_sample.json and
   data/blog_sample.json, clean author links (/profile/:id), and SPA cleanup.
   ========================================================================== */
import { mountViewStyles } from '../../lib/view-styles.js';

const DOMAIN_GRADIENTS = {
  quantum: 'var(--g-h)',
  ai_vision: 'linear-gradient(135deg,#06281c,#1db954 55%,#ffff8a)',
  remote_sensing: 'linear-gradient(135deg,#12151f,#34456b 40%,#b3182f 70%,#ffc2ab)',
  hardware_security: 'linear-gradient(135deg,#1c2a10,#7d8a12 55%,#f1e27a)',
  nanoelectronics_vlsi: 'linear-gradient(135deg,#4a1050,#b3345f 40%,#f9a35a 72%,#ffd7bf)',
  spintronics: 'linear-gradient(135deg,#1a1450,#6b3fc0 40%,#f857d0 75%,#ffc2c8)',
  robotics: 'linear-gradient(135deg,#3b2414,#a8842c 55%,#fdeeb4)'
};

const DEFAULT_BLOG_FALLBACK = {
  title: 'Simulating BB84 Quantum Key Distribution on IBM Qiskit',
  author: 'MOUKTIK PANDA',
  authorUrl: '/profile/B126116',
  date: '26 November 2026',
  domainToken: 'var(--g-h)',
  tags: ['Quantum Cryptography', 'PQC', 'IBM Qiskit'],
  coverUrl: 'images/blogSamp.png',
  slug: 'blog-qiskit-bb84-01',
  recentArticles: [
    {
      title: 'Lattice-Based Cryptography & NIST PQC Migration',
      author: 'Arman Rath',
      authorUrl: '/profile/B125042',
      date: '22 November 2026',
      url: '/blog/blog-pqc-lattice-02',
      image: 'images/blogSamp.png',
      tags: ['Quantum Cryptography', 'PQC']
    },
    {
      title: 'Quantum Random Number Generation Using Hadamard Gates',
      author: 'Mouktik Panda',
      authorUrl: '/profile/B126116',
      date: '14 November 2026',
      url: '/blog/blog-qrng-hadamard-03',
      image: 'assets/images/domains/quantum_ban.png',
      tags: ['Quantum Cryptography', 'IBM Qiskit', 'PQC']
    },
    {
      title: 'Multimodal Infrared & Visible Image Fusion for Night Surveillance',
      author: 'Mouktik Panda',
      authorUrl: '/profile/B126116',
      date: '25 November 2026',
      url: '/blog/blog-vision-fusion-04',
      image: 'assets/images/domains/ai_vision_ban.png',
      tags: ['Image Fusion', 'Deep Learning']
    }
  ],
  content: '# Simulating BB84 Quantum Key Distribution on IBM Qiskit\n\n> [!ABSTRACT]\n> Technical note on BB84 QKD preparation with IBM Qiskit and ML-KEM-768.'
};

function formatDate(rawDate) {
  if (!rawDate) return '';
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return String(rawDate);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
}

export default class BlogView {
  constructor({ basePath = '/', container = null, route = '/blog', params = {}, router = null } = {}) {
    this.basePath = String(basePath || '/').endsWith('/') ? String(basePath || '/') : `${basePath}/`;
    this.container = container || document.getElementById('app');
    this.route = route;
    this.params = params || {};
    this.router = router;

    this._abortController = null;
    this._unmountStyles = null;
    this._currentBlog = null;
    this._destroyed = false;
  }

  $(sel) {
    return this.container ? this.container.querySelector(sel) : null;
  }

  _normalizeAsset(rawPath) {
    const val = String(rawPath || '').trim();
    if (!val) return '';
    if (/^(?:https?:)?\/\/|^data:|^blob:/i.test(val)) return val;
    if (val.startsWith(this.basePath)) return val;

    if (val.startsWith('assets/')) return `${this.basePath}${val}`;
    if (val.startsWith('other_pages/blog/')) return `${this.basePath}assets/${val.slice('other_pages/blog/'.length)}`;
    if (val.startsWith('domains/images/')) return `${this.basePath}assets/images/domains/${val.slice('domains/images/'.length)}`;
    if (val.startsWith('images/')) return `${this.basePath}assets/${val}`;
    return `${this.basePath}assets/images/${val.replace(/^\/+/, '')}`;
  }

  _cleanInternalRoute(rawUrl) {
    const val = String(rawUrl || '').trim();
    if (!val) return '';
    if (val.startsWith('#profile-arman-rath')) return '/profile/B125042';
    if (val.includes('student_profile.html')) {
      const m = val.match(/[?&]id=([^&#]+)/i);
      return m ? `/profile/${decodeURIComponent(m[1])}` : '/profile/B125042';
    }
    if (val.includes('blog.html')) {
      const m = val.match(/[?&]id=([^&#]+)/i);
      return m ? `/blog/${decodeURIComponent(m[1])}` : '/blog';
    }
    return val;
  }

  _buildFromSampleItem(item, allSamples) {
    const vertical = item.vertical || (Array.isArray(item.verticals) && item.verticals[0]) || 'quantum';
    const others = (allSamples || [])
      .filter(s => s.id !== item.id && (s.vertical === vertical || s.author?.student_id === item.author?.student_id))
      .slice(0, 3);
    const fallbackOthers = others.length ? others : (allSamples || []).filter(s => s.id !== item.id).slice(0, 3);

    const authorStudentId = item.author && item.author.student_id;
    return {
      title: item.title,
      author: (item.author && item.author.name) || 'HER Club',
      authorUrl: authorStudentId ? `/profile/${encodeURIComponent(authorStudentId)}` : '/profile/B126116',
      date: formatDate(item.created_at),
      domainToken: DOMAIN_GRADIENTS[vertical] || 'var(--g-h)',
      tags: Array.isArray(item.tags) ? item.tags : [],
      coverUrl: item.image || 'images/blogSamp.png',
      slug: item.id,
      recentArticles: fallbackOthers.map(o => ({
        title: o.title,
        author: (o.author && o.author.name) || 'HER Club',
        authorUrl: o.author && o.author.student_id
          ? `/profile/${encodeURIComponent(o.author.student_id)}`
          : '/profile/B126116',
        date: formatDate(o.created_at),
        url: `/blog/${encodeURIComponent(o.id)}`,
        image: o.image || (Array.isArray(o.images) && o.images[0]) || 'images/blogSamp.png',
        tags: Array.isArray(o.tags) ? o.tags : []
      })),
      content: item.content || `# ${item.title}`
    };
  }

  _showError(msg) {
    const box = this.$('#blogLoadStatus');
    const txt = this.$('#blogLoadStatusMsg');
    if (txt) txt.textContent = msg;
    if (box) box.style.display = 'block';
  }

  _hideError() {
    const box = this.$('#blogLoadStatus');
    if (box) box.style.display = 'none';
  }

  _renderHeaderAndSidebar(blog) {
    const R = window.HERBlogRenderer;
    const shell = this.$('#blogPageShell');
    const heroBg = this.$('#blogHeroBg');
    const heroTitle = this.$('#blogHeroTitle');
    const heroMeta = this.$('#blogHeroMeta');
    const heroTags = this.$('#blogHeroTags');
    const recentList = this.$('#blogRecentList');

    if (shell && blog.domainToken) {
      shell.style.setProperty('--g-domain', blog.domainToken);
    }

    const titleText = String(blog.title || '').trim() || 'UNTITLED ARTICLE';
    if (heroTitle) heroTitle.textContent = titleText;
    document.title = `${titleText} · HER Club`;

    const safeCover = blog.coverUrl && R
      ? R.sanitizeUrl(this._normalizeAsset(blog.coverUrl), { allowDataImage: true })
      : '';
    if (heroBg) {
      if (safeCover) {
        heroBg.src = safeCover;
        heroBg.alt = `${titleText} cover`;
        heroBg.style.display = 'block';
        heroBg.onerror = () => { heroBg.style.display = 'none'; };
      } else {
        heroBg.style.display = 'none';
        heroBg.removeAttribute('src');
      }
    }

    if (heroMeta) {
      heroMeta.innerHTML = '';
      const authorName = (String(blog.author || 'AUTHOR').trim() || 'AUTHOR').toUpperCase();
      const cleanedAuthorUrl = this._cleanInternalRoute(blog.authorUrl);
      const safeAuthorUrl = R ? R.sanitizeUrl(cleanedAuthorUrl, { allowDataImage: false }) : cleanedAuthorUrl;

      if (safeAuthorUrl) {
        const a = document.createElement('a');
        const isExternal = /^https?:\/\//i.test(safeAuthorUrl);
        a.href = isExternal ? safeAuthorUrl : (this.router ? this.router.buildFullPath(safeAuthorUrl) : safeAuthorUrl);
        a.className = 'blog-author-link';
        a.setAttribute('aria-label', `View ${authorName}'s profile`);
        if (isExternal) {
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
        } else {
          a.setAttribute('data-route', safeAuthorUrl.startsWith('/') ? safeAuthorUrl : `/${safeAuthorUrl}`);
        }
        const sp = document.createElement('span');
        sp.textContent = authorName;
        const ic = document.createElement('i');
        ic.className = 'bi bi-arrow-up-right';
        ic.setAttribute('aria-hidden', 'true');
        a.appendChild(sp);
        a.appendChild(ic);
        heroMeta.appendChild(a);
      } else {
        const sp = document.createElement('span');
        sp.textContent = authorName;
        heroMeta.appendChild(sp);
      }

      if (blog.date && blog.date.trim()) {
        const sep = document.createElement('span');
        sep.className = 'meta-sep';
        sep.textContent = '|';
        const dSp = document.createElement('span');
        dSp.textContent = blog.date.trim();
        heroMeta.appendChild(sep);
        heroMeta.appendChild(dSp);
      }
    }

    if (heroTags) {
      heroTags.innerHTML = '';
      (blog.tags || []).forEach(tag => {
        const s = document.createElement('span');
        s.textContent = tag;
        heroTags.appendChild(s);
      });
    }

    if (recentList) {
      recentList.innerHTML = '';
      const cards = blog.recentArticles || [];
      if (!cards.length) {
        const empty = document.createElement('p');
        empty.style.color = 'var(--muted)';
        empty.style.fontSize = '0.82rem';
        empty.textContent = 'No recent articles listed.';
        recentList.appendChild(empty);
      } else {
        cards.forEach(item => {
          const card = document.createElement('article');
          card.className = 'blog-card-item';

          const coverWrap = document.createElement('div');
          coverWrap.className = 'blog-card-cover';
          const rawCardImg = item.image || (Array.isArray(item.images) && item.images[0]) || '';
          const normCardImg = this._normalizeAsset(rawCardImg);
          const safeCardImg = R ? R.sanitizeUrl(normCardImg, { allowDataImage: true }) : normCardImg;
          if (safeCardImg) {
            const img = document.createElement('img');
            img.src = safeCardImg;
            img.alt = item.title || 'Article cover';
            img.loading = 'lazy';
            img.addEventListener('error', () => {
              img.replaceWith(Object.assign(document.createElement('i'), {
                className: 'bi bi-journal-code blog-card-cover-icon',
                'aria-hidden': 'true'
              }));
            });
            coverWrap.appendChild(img);
          } else {
            const ic = document.createElement('i');
            ic.className = 'bi bi-journal-code blog-card-cover-icon';
            ic.setAttribute('aria-hidden', 'true');
            coverWrap.appendChild(ic);
          }
          card.appendChild(coverWrap);

          const h3 = document.createElement('h3');
          h3.className = 'blog-card-title';
          const cleanCardUrl = this._cleanInternalRoute(item.url);
          const safeCardUrl = R ? R.sanitizeUrl(cleanCardUrl, { allowDataImage: false }) : cleanCardUrl;
          if (safeCardUrl && safeCardUrl !== '#') {
            const link = document.createElement('a');
            const isExtCard = /^https?:\/\//i.test(safeCardUrl);
            link.href = isExtCard ? safeCardUrl : (this.router ? this.router.buildFullPath(safeCardUrl) : safeCardUrl);
            if (!isExtCard) {
              link.setAttribute('data-route', safeCardUrl.startsWith('/') ? safeCardUrl : `/${safeCardUrl}`);
            }
            link.style.color = 'inherit';
            link.style.textDecoration = 'none';
            link.textContent = item.title || 'Untitled';
            h3.appendChild(link);
          } else {
            h3.textContent = item.title || 'Untitled';
          }
          card.appendChild(h3);

          const meta = document.createElement('div');
          meta.className = 'blog-card-meta';
          const cleanAUrl = this._cleanInternalRoute(item.authorUrl);
          const safeAUrl = R ? R.sanitizeUrl(cleanAUrl, { allowDataImage: false }) : cleanAUrl;
          if (safeAUrl) {
            const aLink = document.createElement('a');
            const isExtA = /^https?:\/\//i.test(safeAUrl);
            aLink.href = isExtA ? safeAUrl : (this.router ? this.router.buildFullPath(safeAUrl) : safeAUrl);
            if (!isExtA) {
              aLink.setAttribute('data-route', safeAUrl.startsWith('/') ? safeAUrl : `/${safeAUrl}`);
            }
            aLink.className = 'card-author-link';
            const sp = document.createElement('span');
            sp.textContent = item.author || 'Author';
            const ic = document.createElement('i');
            ic.className = 'bi bi-arrow-up-right';
            ic.setAttribute('aria-hidden', 'true');
            aLink.appendChild(sp);
            aLink.appendChild(ic);
            meta.appendChild(aLink);
          } else {
            const sp = document.createElement('span');
            sp.textContent = item.author || 'Author';
            meta.appendChild(sp);
          }

          const dSp = document.createElement('span');
          dSp.textContent = item.date || '';
          meta.appendChild(dSp);
          card.appendChild(meta);

          const tagWrap = document.createElement('div');
          tagWrap.className = 'pill-tags';
          (item.tags || []).forEach(t => {
            const sp = document.createElement('span');
            sp.textContent = t;
            tagWrap.appendChild(sp);
          });
          card.appendChild(tagWrap);
          recentList.appendChild(card);
        });
      }
    }

    this.router?.hydrateLinks(this.container);
  }

  async _renderPayload(rawInput) {
    const R = window.HERBlogRenderer;
    if (!R) return;
    const blog = R.parseBlogJson(rawInput);
    if (this._destroyed) return;

    this._currentBlog = blog;
    this._hideError();
    this._renderHeaderAndSidebar(blog);

    const renderTarget = this.$('#markdownRenderTarget');
    if (renderTarget) {
      await R.renderArticleInto(renderTarget, blog.content, {
        idPrefix: 'blog',
        assetBase: `${this.basePath}assets/`,
        headingAnchors: true
      });
    }
  }

  async _loadBlogContent() {
    const slug = String(this.params?.slug || '').trim();
    const hasBackend = Boolean(window.HERApi && window.HERApi.isConfigured());

    if (hasBackend) {
      try {
        let targetId = /^\d+$/.test(slug) ? Number(slug) : null;
        const listRes = await window.HERApi.listBlogs({ limit: 4 }, this._abortController?.signal);
        const items = Array.isArray(listRes?.items) ? listRes.items : [];

        if (!targetId && !slug && items.length) {
          targetId = items[0].id;
        }
        if (!items.length && !targetId) {
          console.warn('[HER Club] Backend /api/blogs returned 0 articles — loading dummy blog article.');
        }

        if (targetId) {
          const detail = await window.HERApi.getBlog(targetId, this._abortController?.signal);
          if (this._destroyed) return;
          const others = items.filter(i => Number(i.id) !== Number(detail.id)).slice(0, 3);
          await this._renderPayload({
            title: detail.title,
            author: (detail.author && (detail.author.name || detail.author.student_id)) || 'HER Club',
            authorUrl: detail.author && detail.author.student_id
              ? `/profile/${encodeURIComponent(detail.author.student_id)}`
              : '',
            date: formatDate(detail.created_at),
            domainToken: 'var(--g-h)',
            tags: (detail.tags || []).map(t => (typeof t === 'string' ? t : t.name)).filter(Boolean),
            coverUrl: Array.isArray(detail.images) && detail.images[0] ? detail.images[0] : 'images/blogSamp.png',
            slug: String(detail.id),
            recentArticles: others.map(o => ({
              title: o.title,
              author: (o.author && (o.author.name || o.author.student_id)) || 'HER Club',
              authorUrl: o.author && o.author.student_id
                ? `/profile/${encodeURIComponent(o.author.student_id)}`
                : '',
              date: formatDate(o.created_at),
              url: `/blog/${encodeURIComponent(o.id)}`,
              image: o.image || (Array.isArray(o.images) && o.images[0]) || 'images/blogSamp.png',
              tags: Array.isArray(o.tags) ? o.tags : []
            })),
            content: detail.article || ''
          });
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        console.warn('[HER Club] Could not fetch blog from backend — falling back to dummy blog data.', err?.message || err);
        if (/^\d+$/.test(slug)) {
          this._showError(`Could not load blog #${slug} from backend (${err.message}).`);
        }
      }
    }

    if (slug) {
      try {
        const res = await fetch(`${this.basePath}data/blogs_sample.json`, { cache: 'no-cache' });
        if (res.ok) {
          const list = await res.json();
          if (Array.isArray(list)) {
            const matched = list.find(item => String(item.id) === slug);
            if (matched) {
              await this._renderPayload(this._buildFromSampleItem(matched, list));
              return;
            }
          }
        }
      } catch (_) {}
    }

    try {
      const resp = await fetch(`${this.basePath}data/blog_sample.json`, { cache: 'no-cache' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const text = await resp.text();
      await this._renderPayload(text);
    } catch (_) {
      await this._renderPayload(DEFAULT_BLOG_FALLBACK);
    }
  }

  async init() {
    this._destroyed = false;
    this._abortController = new AbortController();
    const { signal } = this._abortController;

    this._unmountStyles = await mountViewStyles(this.basePath, 'styles/blog.css', 'blog');
    if (this._destroyed) return;

    const jsonInput = this.$('#blogJsonFileInput');
    this.$('#btnBlogPickJson')?.addEventListener('click', () => jsonInput?.click(), { signal });
    jsonInput?.addEventListener('change', e => {
      const file = e.target.files?.[0];
      jsonInput.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onerror = () => this._showError('Could not read the selected JSON file.');
      reader.onload = async evt => {
        try {
          await this._renderPayload(String(evt.target.result || ''));
        } catch (err) {
          this._showError(`Invalid blog JSON file: ${err.message}`);
        }
      };
      reader.readAsText(file, 'UTF-8');
    }, { signal });

    window.addEventListener('her-theme-change', () => {
      if (this._destroyed || !this._currentBlog || !window.HERBlogRenderer) return;
      const target = this.$('#markdownRenderTarget');
      if (target) {
        window.HERBlogRenderer.renderArticleInto(target, this._currentBlog.content, {
          idPrefix: 'blog',
          assetBase: `${this.basePath}assets/`,
          headingAnchors: true
        });
      }
    }, { signal });

    await this._loadBlogContent();
  }

  destroy() {
    this._destroyed = true;
    this._currentBlog = null;
    if (this._abortController) {
      this._abortController.abort();
      this._abortController = null;
    }
    if (typeof this._unmountStyles === 'function') {
      this._unmountStyles();
      this._unmountStyles = null;
    }
  }
}
