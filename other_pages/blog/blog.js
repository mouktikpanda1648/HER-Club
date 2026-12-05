/* ==========================================================================
   HER Club · JSON-Driven Scientific Blog Viewer (other_pages/blog/blog.js)
   - Reads and parses a single blog JSON payload where `content` is a string
   - Priority: 1. #blogJsonSource (backend-injected JSON)
               2. ?src=<path-to-json> query param (safe relative or https URL)
               3. Default blog.json
   - Exposes window.HERBlogViewer.loadJson(jsonOrObj) / loadFromUrl(url)
   ========================================================================== */

(function () {
  'use strict';

  const R = window.HERBlogRenderer;
  const DEFAULT_JSON_URL = 'blog.json';
  let currentBlogData = null;

  const pageShell = document.getElementById('blogPageShell');
  const heroBg = document.getElementById('blogHeroBg');
  const heroTitle = document.getElementById('blogHeroTitle');
  const heroMeta = document.getElementById('blogHeroMeta');
  const heroTags = document.getElementById('blogHeroTags');
  const renderTarget = document.getElementById('markdownRenderTarget');
  const recentList = document.getElementById('blogRecentList');
  const loadStatusBox = document.getElementById('blogLoadStatus');
  const loadStatusMsg = document.getElementById('blogLoadStatusMsg');
  const jsonFileInput = document.getElementById('blogJsonFileInput');

  function hideLoadError() {
    if (loadStatusBox) loadStatusBox.style.display = 'none';
  }

  function showLoadError(msg) {
    if (!loadStatusBox || !loadStatusMsg) return;
    loadStatusMsg.textContent = msg;
    loadStatusBox.style.display = 'block';
  }

  function renderHeroAndSidebar(blog) {
    if (pageShell && blog.domainToken) {
      pageShell.style.setProperty('--g-domain', blog.domainToken);
    }

    const titleText = blog.title.trim() || 'UNTITLED ARTICLE';
    if (heroTitle) heroTitle.textContent = titleText;
    document.title = `${titleText} · HER Club`;

    const safeCover = blog.coverUrl ? R.sanitizeUrl(blog.coverUrl, { allowDataImage: true }) : '';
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
      const authorName = (blog.author.trim() || 'AUTHOR').toUpperCase();
      const safeAuthorUrl = R.sanitizeUrl(blog.authorUrl, { allowDataImage: false });

      if (safeAuthorUrl) {
        const a = document.createElement('a');
        a.href = safeAuthorUrl;
        a.className = 'blog-author-link';
        a.setAttribute('aria-label', `View ${authorName}'s profile`);
        if (/^https?:\/\//i.test(safeAuthorUrl)) {
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
        }
        const span = document.createElement('span');
        span.textContent = authorName;
        const icon = document.createElement('i');
        icon.className = 'bi bi-arrow-up-right';
        icon.setAttribute('aria-hidden', 'true');
        a.appendChild(span);
        a.appendChild(icon);
        heroMeta.appendChild(a);
      } else {
        const span = document.createElement('span');
        span.textContent = authorName;
        heroMeta.appendChild(span);
      }

      if (blog.date.trim()) {
        const sep = document.createElement('span');
        sep.className = 'meta-sep';
        sep.textContent = '|';
        const dSpan = document.createElement('span');
        dSpan.textContent = blog.date.trim();
        heroMeta.appendChild(sep);
        heroMeta.appendChild(dSpan);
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

          const h3 = document.createElement('h3');
          h3.className = 'blog-card-title';
          const safeCardUrl = R.sanitizeUrl(item.url, { allowDataImage: false });
          if (safeCardUrl && safeCardUrl !== '#') {
            const link = document.createElement('a');
            link.href = safeCardUrl;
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
          const safeAUrl = R.sanitizeUrl(item.authorUrl, { allowDataImage: false });
          if (safeAUrl) {
            const aLink = document.createElement('a');
            aLink.href = safeAUrl;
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
  }

  async function renderBlogPayload(rawInput) {
    if (!R) return;
    const blog = R.parseBlogJson(rawInput);
    currentBlogData = blog;
    hideLoadError();
    renderHeroAndSidebar(blog);

    if (renderTarget) {
      await R.renderArticleInto(renderTarget, blog.content, {
        idPrefix: 'blog',
        assetBase: '',
        headingAnchors: true
      });
    }
  }

  async function loadFromUrl(url) {
    const safeUrl = R.sanitizeUrl(url, { allowDataImage: false });
    if (!safeUrl) {
      throw new Error('Unsafe or invalid JSON source URL.');
    }
    const resp = await fetch(safeUrl, { cache: 'no-cache' });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} while loading "${safeUrl}".`);
    }
    const text = await resp.text();
    await renderBlogPayload(text);
  }

  async function initBlog() {
    // 1. Check inline backend-injected <script type="application/json" id="blogJsonSource">
    const inlineEl = document.getElementById('blogJsonSource');
    if (inlineEl && inlineEl.textContent.trim()) {
      try {
        await renderBlogPayload(inlineEl.textContent);
        return;
      } catch (err) {
        showLoadError(`Failed to parse inline blog JSON: ${err.message}`);
        return;
      }
    }

    // 2. Check ?src=... query parameter or default to blog.json
    const params = new URLSearchParams(window.location.search);
    const srcParam = params.get('src') || DEFAULT_JSON_URL;

    try {
      await loadFromUrl(srcParam);
    } catch (err) {
      if (heroTitle) heroTitle.textContent = 'UNABLE TO LOAD BLOG JSON';
      const hint = window.location.protocol === 'file:'
        ? ' Your browser blocked fetching external JSON over file://. Serve the project with a local server or open blog.json manually below:'
        : ` (${err.message})`;
      showLoadError(`Could not load "${srcParam}".${hint}`);
    }
  }

  document.getElementById('btnBlogPickJson')?.addEventListener('click', () => jsonFileInput?.click());
  jsonFileInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    jsonFileInput.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onerror = () => showLoadError('Could not read the selected JSON file.');
    reader.onload = async (evt) => {
      try {
        await renderBlogPayload(String(evt.target.result || ''));
      } catch (err) {
        showLoadError(`Invalid blog JSON file: ${err.message}`);
      }
    };
    reader.readAsText(file, 'UTF-8');
  });

  // Theme sync & toggle
  const root = document.documentElement;
  const themeBtn = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    root.setAttribute('data-theme', theme);
    if (themeIcon) themeIcon.className = isDark ? 'bi bi-sun-fill' : 'bi bi-moon-stars-fill';
    if (themeBtn) themeBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  }

  try {
    applyTheme(localStorage.getItem('her-theme') ||
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  } catch {
    applyTheme('light');
  }

  themeBtn?.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('her-theme', next); } catch {}
    applyTheme(next);
    if (currentBlogData) {
      R.renderArticleInto(renderTarget, currentBlogData.content, {
        idPrefix: 'blog',
        assetBase: '',
        headingAnchors: true
      });
    }
  });

  window.HERBlogViewer = {
    loadJson: renderBlogPayload,
    loadFromUrl
  };

  if (document.readyState === 'complete') initBlog();
  else window.addEventListener('load', initBlog);
})();
