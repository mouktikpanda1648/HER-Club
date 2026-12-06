/* ==========================================================================
   HER Club · Vanilla History API Router (components/router.js)
   Strictly implements Daniela Baron's Vanilla Routing Experiment:
     https://danielabaron.me/blog/a-vanilla-routing-experiment/
   Key architecture:
   1. Runtime `basePath` derivation (directory-independent for GitHub Pages/subdirs)
   2. `Router` class with declarative `routes`, History API `pushState` (no dupes),
      and `popstate` listener separating click-navigation from browser back/forward
   3. `[data-link]` click interception + `show404()` fallback view handler
   4. `viewModule` ES6 dynamic `import()` lifecycle support (`render`/`mount`/`unmount`)
   5. `404.html` `sessionStorage.redirect` deep-link recovery + `history.replaceState`
   ========================================================================== */
(function (global) {
  'use strict';

  function detectRootPrefix() {
    if (typeof document !== 'undefined') {
      const scriptEl = document.currentScript ||
        document.querySelector('script[src*="components/router.js"]') ||
        document.querySelector('script[src*="components/her-navbar.js"]');
      if (scriptEl) {
        const rawSrc = scriptEl.getAttribute('src') || '';
        const idx = rawSrc.indexOf('components/');
        if (idx !== -1) return rawSrc.slice(0, idx);
      }
    }
    const path = (global.location && global.location.pathname) || '';
    if (/\/(?:domains|profiles|channels)\//.test(path)) return '../';
    if (/\/other_pages\/[^/]+\//.test(path)) return '../../';
    return './';
  }

  function deriveBasePath() {
    if (typeof document !== 'undefined' && global.location && /^https?:$/i.test(global.location.protocol)) {
      const scriptEl = document.currentScript ||
        document.querySelector('script[src*="components/router.js"]');
      if (scriptEl && scriptEl.src) {
        try {
          const moduleDir = new URL('.', scriptEl.src).pathname;
          return moduleDir.replace(/components\/$/, '');
        } catch (_) {}
      }
      const p = global.location.pathname || '/';
      return p.replace(/[^/]*$/, '').replace(/(?:domains|profiles|channels|other_pages\/[^/]+)\/$/, '');
    }
    return '/';
  }

  const ROOT_PREFIX = detectRootPrefix();
  const BASE_PATH = deriveBasePath();

  const ROUTES = {
    home: 'index.html',
    login: 'login.html',
    profile: 'profiles/student_profile.html',
    domain: 'domains/domain.html',
    domains: 'domains/domain.html?d=quantum',
    'channel.research': 'channels/research_and_dev.html',
    'channel.higher_studies': 'channels/higher_studies.html',
    'channel.entrepreneurship': 'channels/entrepreneurship.html',
    matchmaking: 'other_pages/matchmaking/matchmaking.html',
    resources: 'other_pages/resource_page/resources.html',
    blog: 'other_pages/blog/blog.html',
    editor: 'other_pages/blog_editor/editor.html'
  };

  const LEGACY_DOMAIN_SLUGS = [
    'ai_vision',
    'hardware_security',
    'nanoelectronics_vlsi',
    'quantum',
    'remote_sensing',
    'robotics',
    'spintronics'
  ];

  // Clean pretty-path mapping for 404.html deep-link recovery
  function mapDeepLinkToAppTarget(fullRedirectPath, basePath) {
    const cleanBase = basePath && basePath !== '/' ? basePath : '/';
    let rel = String(fullRedirectPath || '/');
    if (cleanBase !== '/' && rel.startsWith(cleanBase)) {
      rel = rel.slice(cleanBase.length);
    } else {
      rel = rel.replace(/^\/+/, '');
    }

    const [pathOnly, queryAndHash = ''] = rel.split(/(?=[?#])/);
    const trimmed = pathOnly.replace(/\/+$/, '').toLowerCase();

    if (!trimmed || trimmed === 'index.html' || trimmed === 'home') return null;
    if (trimmed === 'login') return `login.html${queryAndHash}`;
    if (trimmed === 'profile') return `profiles/student_profile.html${queryAndHash}`;
    if (trimmed === 'matchmaking') return `other_pages/matchmaking/matchmaking.html${queryAndHash}`;
    if (trimmed === 'resources') return `other_pages/resource_page/resources.html${queryAndHash}`;
    if (trimmed === 'editor' || trimmed === 'blog-editor') return `other_pages/blog_editor/editor.html${queryAndHash}`;
    if (trimmed === 'blog' || trimmed === 'blogs') return `other_pages/blog/blog.html${queryAndHash}`;

    const cleanChannelMap = {
      'higher-studies': 'channels/higher_studies.html',
      'entrepreneurship': 'channels/entrepreneurship.html',
      'research-and-dev': 'channels/research_and_dev.html'
    };
    if (cleanChannelMap[trimmed]) {
      return `${cleanChannelMap[trimmed]}${queryAndHash}`;
    }

    const cleanDomainMap = {
      'quantum': 'quantum',
      'ai-vision': 'ai_vision',
      'remote-sensing': 'remote_sensing',
      'hardware-security': 'hardware_security',
      'nanoelectronics-vlsi': 'nanoelectronics_vlsi',
      'spintronics': 'spintronics',
      'robotics': 'robotics'
    };
    if (cleanDomainMap[trimmed]) {
      const extra = queryAndHash.startsWith('?') ? `&${queryAndHash.slice(1)}` : queryAndHash;
      return `domains/domain.html?d=${encodeURIComponent(cleanDomainMap[trimmed])}${extra}`;
    }

    const domainMatch = trimmed.match(/^domains\/([a-z0-9_-]+)(?:\.html)?$/);
    if (domainMatch) {
      const slug = domainMatch[1];
      if (slug === 'domain') return `domains/domain.html${queryAndHash}`;
      if (LEGACY_DOMAIN_SLUGS.includes(slug)) {
        const extra = queryAndHash.startsWith('?') ? `&${queryAndHash.slice(1)}` : queryAndHash;
        return `domains/domain.html?d=${encodeURIComponent(slug)}${extra}`;
      }
      return `domains/domain.html?d=${encodeURIComponent(slug)}`;
    }

    const chanMatch = trimmed.match(/^channels\/([a-z0-9_-]+)(?:\.html)?$/);
    if (chanMatch) {
      return `channels/${chanMatch[1]}.html${queryAndHash}`;
    }

    return { unknown: true, requested: rel };
  }

  class Router {
    constructor(options = {}) {
      this.basePath = options.basePath !== undefined ? options.basePath : BASE_PATH;
      this.rootPrefix = options.rootPrefix !== undefined ? options.rootPrefix : ROOT_PREFIX;
      this.routes = Array.isArray(options.routes) ? options.routes : [];
      this.notFoundSelector = options.notFoundSelector || null;
      this.onNotFound = typeof options.onNotFound === 'function' ? options.onNotFound : null;
      this.linkSelector = options.linkSelector || 'a[data-link], [data-route]';
      this._activeView = null;
      this._started = false;
      this._onPopState = this.handlePopState.bind(this);
      this._onDocClick = this.handleLinkClick.bind(this);
    }

    stripBasePath(pathname) {
      const p = String(pathname || '/');
      if (this.basePath && this.basePath !== '/' && p.startsWith(this.basePath)) {
        return '/' + p.slice(this.basePath.length).replace(/^\/+/, '');
      }
      return p;
    }

    resolveUrl(target, params = {}) {
      if (!target) return `${this.rootPrefix}${ROUTES.home}`;
      const raw = String(target).trim();

      if (/^(?:https?:)?\/\/|^mailto:|^tel:/i.test(raw)) return raw;
      if (raw.startsWith('#')) return raw;

      let mapped = ROUTES[raw] || raw;

      // Map legacy domains/<slug>.html -> domains/domain.html?d=<slug>
      const legacyMatch = mapped.match(/^(?:\.\.\/)*domains\/([a-z0-9_]+)\.html(?:\?(.*))?$/i);
      if (legacyMatch && LEGACY_DOMAIN_SLUGS.includes(legacyMatch[1])) {
        const slug = legacyMatch[1];
        const extra = legacyMatch[2] ? `&${legacyMatch[2]}` : '';
        mapped = `domains/domain.html?d=${encodeURIComponent(slug)}${extra}`;
      }

      const paramEntries = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
      if (paramEntries.length > 0) {
        const [baseAndQuery, hashPart] = mapped.split('#');
        const [basePath, existingQuery] = baseAndQuery.split('?');
        const sp = new URLSearchParams(existingQuery || '');
        paramEntries.forEach(([k, v]) => sp.set(k, String(v)));
        mapped = `${basePath}?${sp.toString()}${hashPart ? `#${hashPart}` : ''}`;
      }

      if (/^\.\.?\//.test(mapped)) return mapped;
      const prefix = this.rootPrefix === './' ? './' : (this.rootPrefix || '');
      return `${prefix}${mapped.replace(/^\/+/, '')}`;
    }

    navigateTo(target, opts = {}) {
      const resolved = this.resolveUrl(target, opts.params || {});
      const isSpa = Boolean(opts.spa) && this.routes.length > 0;

      if (isSpa && global.history && typeof global.history.pushState === 'function') {
        const targetUrl = new URL(resolved, global.location ? global.location.href : 'http://localhost/');
        const targetFull = `${targetUrl.pathname}${targetUrl.search}${targetUrl.hash}`;
        const curFull = global.location
          ? `${global.location.pathname}${global.location.search}${global.location.hash}`
          : '';

        // Prevent duplicate history entries when clicking the active route
        if (targetFull !== curFull) {
          try {
            if (opts.replace) {
              global.history.replaceState({ url: targetFull }, '', targetFull);
            } else {
              global.history.pushState({ url: targetFull }, '', targetFull);
            }
          } catch (_) {
            if (global.location) {
              global.location.assign(resolved);
              return resolved;
            }
          }
        }
        this.loadRoute(targetUrl.href);
        return resolved;
      }

      if (global.location) {
        global.location.assign(resolved);
      }
      return resolved;
    }

    navigate(target, opts = {}) {
      return this.navigateTo(target, opts);
    }

    _matchRoute(parsedUrl) {
      const appPath = this.stripBasePath(parsedUrl.pathname);

      for (const route of this.routes) {
        if (typeof route.match === 'function') {
          const matched = route.match(parsedUrl, appPath);
          if (matched) return { route, ctx: { ...matched, query: parsedUrl.searchParams, url: parsedUrl, appPath } };
        } else if (route.pattern instanceof RegExp) {
          const m = appPath.match(route.pattern) || parsedUrl.pathname.match(route.pattern);
          if (m) return { route, ctx: { params: m.groups || {}, query: parsedUrl.searchParams, url: parsedUrl, appPath } };
        } else if (typeof route.path === 'string') {
          if (appPath === route.path || parsedUrl.pathname.endsWith(route.path)) {
            return { route, ctx: { params: {}, query: parsedUrl.searchParams, url: parsedUrl, appPath } };
          }
        }
      }
      return null;
    }

    async loadRoute(urlStr) {
      if (!this.routes.length) return false;
      const locHref = (global.location && global.location.href) || 'http://localhost/';
      let parsed;
      try {
        parsed = new URL(urlStr || locHref, locHref);
      } catch (_) {
        parsed = { pathname: '/', searchParams: new URLSearchParams(), hash: '' };
      }

      if (this._activeView && typeof this._activeView.unmount === 'function') {
        try { this._activeView.unmount(); } catch (_) {}
        this._activeView = null;
      }

      const found = this._matchRoute(parsed);
      if (!found) {
        this.show404(parsed);
        return false;
      }

      const { route, ctx } = found;
      if (typeof route.title === 'string' && typeof document !== 'undefined') {
        document.title = route.title;
      }

      // Support ES6 dynamic import() modular view modules over HTTP with handler fallback
      let viewObj = route.view || null;
      if (!viewObj && route.viewModule && global.location && /^https?:$/i.test(global.location.protocol)) {
        try {
          const resolvedModUrl = new URL(route.viewModule, global.location.href).href;
          const mod = await Function('u', 'return import(u)')(resolvedModUrl);
          viewObj = mod.default || mod;
        } catch (err) {
          console.warn(`Router: failed dynamic import for ${route.viewModule}`, err);
        }
      }

      if (viewObj) {
        if (typeof viewObj.render === 'function') await viewObj.render(ctx);
        if (typeof viewObj.mount === 'function') await viewObj.mount(ctx);
        this._activeView = viewObj;
      } else if (typeof route.handler === 'function') {
        await route.handler(ctx);
      }

      if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
        global.dispatchEvent(new global.CustomEvent('herclub:route-changed', { detail: { url: parsed, ctx } }));
      }
      return true;
    }

    show404(parsedUrl) {
      if (typeof document !== 'undefined') {
        document.title = '404 · Page Not Found · HER Club';
        if (this.notFoundSelector) {
          const el = document.querySelector(this.notFoundSelector);
          if (el) {
            el.classList.remove('d-none');
            el.style.display = 'block';
          }
        }
      }
      if (this.onNotFound) {
        this.onNotFound(parsedUrl);
      }
    }

    matchAndRender(urlStr) {
      return this.loadRoute(urlStr);
    }

    render(urlStr) {
      return this.loadRoute(urlStr);
    }

    handlePopState() {
      // Browser Back/Forward: only re-render the route, never call pushState
      this.loadRoute(global.location.href);
    }

    handleLinkClick(e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const link = e.target && e.target.closest ? e.target.closest(this.linkSelector) : null;
      if (!link) return;
      if (link.target === '_blank' || link.hasAttribute('download')) return;

      const routeAttr = link.getAttribute('data-route');
      const href = link.getAttribute('href');
      const target = routeAttr || href;
      if (!target || target.startsWith('#') || /^(?:https?:)?\/\/|^mailto:|^tel:/i.test(target)) {
        return;
      }

      const useSpa = (link.hasAttribute('data-link') && link.dataset.spa !== 'false') || link.dataset.spa === 'true';
      if (useSpa && this.routes.length > 0) {
        e.preventDefault();
        this.navigateTo(target, { spa: true });
        return;
      }

      if (routeAttr) {
        e.preventDefault();
        this.navigateTo(routeAttr);
      }
    }

    recoverRedirect() {
      try {
        if (!global.sessionStorage || !global.location) return false;
        const redirectPath = global.sessionStorage.getItem('redirect');
        if (!redirectPath) return false;
        global.sessionStorage.removeItem('redirect');

        const mapped = mapDeepLinkToAppTarget(redirectPath, this.basePath);
        if (!mapped) return false;

        if (mapped.unknown) {
          if (global.history && typeof global.history.replaceState === 'function') {
            global.history.replaceState(null, '', redirectPath);
          }
          if (this.routes.length > 0) {
            this.show404(new URL(redirectPath, global.location.origin));
          } else {
            this._renderInline404Banner(mapped.requested);
          }
          return true;
        }

        const resolvedUrl = this.resolveUrl(mapped);
        global.location.replace(resolvedUrl);
        return true;
      } catch (_) {
        return false;
      }
    }

    _renderInline404Banner(requestedPath) {
      if (typeof document === 'undefined' || !document.body) return;
      const banner = document.createElement('div');
      banner.className = 'her-router-404';
      banner.setAttribute('role', 'alert');
      banner.style.cssText = 'position:fixed;bottom:1rem;right:1rem;z-index:2200;padding:0.9rem 1.2rem;border:2px solid var(--line,#1b1b1b);background:var(--surface,#fff);color:var(--ink,#1b1b1b);font-family:var(--mono,monospace);font-size:0.8rem;';
      banner.innerHTML = `<strong>404 · Route Not Found:</strong> <code>${String(requestedPath || '').replace(/[<>&"]/g, '')}</code> `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Dismiss';
      btn.style.cssText = 'margin-left:0.75rem;border:1px solid var(--line,#1b1b1b);background:var(--btn-bg,#1b1b1b);color:var(--btn-fg,#fff);padding:0.15rem 0.5rem;cursor:pointer;';
      btn.addEventListener('click', () => banner.remove());
      banner.appendChild(btn);
      document.body.appendChild(banner);
    }

    start() {
      if (this._started || typeof global.addEventListener !== 'function') return;
      this._started = true;
      global.addEventListener('popstate', this._onPopState);
      if (typeof document !== 'undefined') {
        document.addEventListener('click', this._onDocClick);
      }
      if (!this.recoverRedirect() && this.routes.length > 0 && global.location) {
        this.loadRoute(global.location.href);
      }
    }

    stop() {
      if (!this._started || typeof global.removeEventListener !== 'function') return;
      this._started = false;
      global.removeEventListener('popstate', this._onPopState);
      if (typeof document !== 'undefined') {
        document.removeEventListener('click', this._onDocClick);
      }
    }
  }

  const defaultRouter = new Router();
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => defaultRouter.handleLinkClick(e));
    defaultRouter.recoverRedirect();
  }

  const HerRouter = {
    BASE_PATH,
    ROOT_PREFIX,
    ROUTES,
    Router,
    VanillaRouter: Router,
    deriveBasePath,
    detectRootPrefix,
    mapDeepLinkToAppTarget,
    resolve: (target, params) => defaultRouter.resolveUrl(target, params),
    navigate: (target, opts) => defaultRouter.navigateTo(target, opts),
    createRouter: (opts) => new Router(opts)
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = HerRouter;
  } else {
    global.HerRouter = HerRouter;
  }
})(typeof window !== 'undefined' ? window : globalThis);
