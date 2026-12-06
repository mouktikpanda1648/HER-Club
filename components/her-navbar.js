/* ==========================================================================
   HER Club · Light-DOM Fixed <her-navbar> Web Component (components/her-navbar.js)
   Renders directly in Light DOM (no Shadow DOM) so style.css and Bootstrap apply.
   Fixed at top across ALL pages beneath the 6px scroll progress bar.
   On mobile (<= 991.98px), hides smoothly while scrolling down and reappears
   when scrolling up or when scrolling stops.
   Configures via HTML attributes:
     - active-page="home|domains|channels|matchmaking|resources|editor|profile|login"
     - base-path="./" | "../" | "../../"
     - transparent (boolean attribute for hero-overlay styling on index.html)
     - no-theme-toggle
   ========================================================================== */
(function (global) {
  'use strict';

  function detectBasePrefix() {
    if (typeof document !== 'undefined') {
      const scriptEl = document.currentScript ||
        document.querySelector('script[src*="components/her-navbar.js"]') ||
        document.querySelector('script[src*="components/navbar.js"]');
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

  const DEFAULT_PREFIX = detectBasePrefix();

  const CHANNEL_ITEMS = [
    { label: 'Higher Studies', icon: 'bi-mortarboard', path: 'channels/higher_studies.html' },
    { label: 'Entrepreneurship', icon: 'bi-rocket-takeoff', path: 'channels/entrepreneurship.html' },
    { label: 'Research & Dev', icon: 'bi-journal-code', path: 'channels/research_and_dev.html' }
  ];

  const DOMAIN_ITEMS = [
    { label: 'Quantum Technology', icon: 'bi-cpu', slug: 'quantum' },
    { label: 'AI & Computer Vision', icon: 'bi-eye', slug: 'ai_vision' },
    { label: 'Geoscience & Remote Sensing', icon: 'bi-globe-americas', slug: 'remote_sensing' },
    { label: 'Hardware Security', icon: 'bi-shield-lock', slug: 'hardware_security' },
    { label: 'Nanoelectronics & VLSI', icon: 'bi-motherboard', slug: 'nanoelectronics_vlsi' },
    { label: 'Spintronics', icon: 'bi-magnet', slug: 'spintronics' },
    { label: 'Robotics & Drones', icon: 'bi-robot', slug: 'robotics' }
  ];

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getInitials(name) {
    return String(name || 'HC')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(p => (p[0] || '').toUpperCase())
      .join('') || 'HC';
  }

  function getStoredUser() {
    if (global.HerAuth && typeof global.HerAuth.getUser === 'function') {
      return global.HerAuth.getUser();
    }
    try {
      const raw = global.localStorage &&
        (global.localStorage.getItem('herclub_user') || global.localStorage.getItem('her-auth-user'));
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function performLogout() {
    if (global.HerAuth && typeof global.HerAuth.logout === 'function') {
      global.HerAuth.logout();
      return;
    }
    try {
      global.localStorage && global.localStorage.removeItem('herclub_user');
      global.localStorage && global.localStorage.removeItem('her-auth-user');
    } catch (_) {}
    if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
      global.dispatchEvent(new global.CustomEvent('herclub:auth-changed', { detail: { user: null } }));
      global.dispatchEvent(new global.CustomEvent('her-auth-change', { detail: { user: null } }));
    }
  }

  function getSavedTheme() {
    try {
      return (global.localStorage && global.localStorage.getItem('her-theme')) ||
        (global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    } catch (_) {
      return 'light';
    }
  }

  function applyTheme(theme, dispatch = false) {
    const isDark = theme === 'dark';
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', theme);
      if (document.body && document.body.hasAttribute('data-theme')) {
        document.body.setAttribute('data-theme', theme);
      }
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) metaTheme.setAttribute('content', isDark ? '#0d0d0f' : '#1b1b1b');

      document.querySelectorAll('[data-her-theme-icon], #themeIcon').forEach(icon => {
        icon.className = isDark ? 'bi bi-sun-fill' : 'bi bi-moon-stars-fill';
      });
      document.querySelectorAll('[data-her-theme-toggle], #themeToggle').forEach(btn => {
        btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      });
      const legacyLabel = document.getElementById('themeLabel');
      if (legacyLabel) legacyLabel.textContent = isDark ? 'Light' : 'Dark';
    }
    if (dispatch && typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
      global.dispatchEvent(new global.CustomEvent('her-theme-change', { detail: { theme } }));
    }
  }

  function ensureGlobalScrollProgress() {
    if (typeof document === 'undefined') return;
    if (!document.querySelector('.scroll-progress-track')) {
      const track = document.createElement('div');
      track.className = 'scroll-progress-track';
      track.setAttribute('aria-hidden', 'true');
      const bar = document.createElement('div');
      bar.className = 'scroll-progress';
      bar.id = 'herScrollProgress';
      track.appendChild(bar);
      document.body.insertAdjacentElement('afterbegin', track);
    }
  }

  function updateScrollProgress() {
    if (typeof document === 'undefined') return;
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - (global.innerHeight || doc.clientHeight || 0));
    const y = global.scrollY || doc.scrollTop || 0;
    const pct = Math.max(0, Math.min(100, (y / maxScroll) * 100));
    doc.style.setProperty('--scroll-pct', `${pct.toFixed(2)}%`);

    document.querySelectorAll('.site-nav.her-navbar-shell.is-transparent').forEach(navEl => {
      navEl.classList.toggle('is-scrolled', y > 24);
    });
  }

  class HerNavbar extends HTMLElement {
    static get observedAttributes() {
      return ['active-page', 'active', 'base-path', 'transparent', 'no-theme-toggle', 'mode'];
    }

    constructor() {
      super();
      this._lastScrollY = 0;
      this._scrollStopTimer = null;
      this._navHidden = false;
      this._onAuthChange = () => this.render();
      this._onThemeChange = (e) => {
        if (e && e.detail && e.detail.theme) applyTheme(e.detail.theme, false);
      };
      this._onStorage = (e) => {
        if (!e || e.key === 'herclub_user' || e.key === 'her-auth-user') this.render();
        if (e && e.key === 'her-theme') applyTheme(getSavedTheme(), false);
      };
      this._onScroll = () => this._handleScroll();
      this._onScrollEnd = () => this._handleScrollStop();
      this._onResize = () => this._handleResize();
    }

    connectedCallback() {
      ensureGlobalScrollProgress();
      this._syncBodyOffset();
      this._lastScrollY = (global.scrollY || (typeof document !== 'undefined' && document.documentElement.scrollTop) || 0);
      this.render();
      global.addEventListener('herclub:auth-changed', this._onAuthChange);
      global.addEventListener('her-auth-change', this._onAuthChange);
      global.addEventListener('her-theme-change', this._onThemeChange);
      global.addEventListener('storage', this._onStorage);
      global.addEventListener('scroll', this._onScroll, { passive: true });
      global.addEventListener('scrollend', this._onScrollEnd, { passive: true });
      global.addEventListener('resize', this._onResize, { passive: true });
      applyTheme(getSavedTheme(), false);
      updateScrollProgress();
    }

    disconnectedCallback() {
      global.removeEventListener('herclub:auth-changed', this._onAuthChange);
      global.removeEventListener('her-auth-change', this._onAuthChange);
      global.removeEventListener('her-theme-change', this._onThemeChange);
      global.removeEventListener('storage', this._onStorage);
      global.removeEventListener('scroll', this._onScroll);
      global.removeEventListener('scrollend', this._onScrollEnd);
      global.removeEventListener('resize', this._onResize);
      if (this._scrollStopTimer) {
        clearTimeout(this._scrollStopTimer);
        this._scrollStopTimer = null;
      }
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.remove('has-fixed-navbar', 'has-nav-hidden');
      }
    }

    attributeChangedCallback() {
      if (this.isConnected) {
        this._syncBodyOffset();
        this.render();
      }
    }

    _syncBodyOffset() {
      if (typeof document === 'undefined' || !document.body) return;
      const isHeroOverlay = this.hasAttribute('transparent') || Boolean(document.querySelector('.announcement-bar'));
      document.body.classList.toggle('has-fixed-navbar', !isHeroOverlay);
    }

    _isMobileViewport() {
      return (global.innerWidth || 1024) <= 991;
    }

    _hasOpenMenu() {
      const collapse = this.querySelector('#herNavMenu');
      const dropdownOpen = this.querySelector('.her-nav-item.is-open');
      return Boolean((collapse && collapse.classList.contains('is-open')) || dropdownOpen);
    }

    _setNavHidden(hidden) {
      const next = Boolean(hidden) && this._isMobileViewport() && !this._hasOpenMenu();
      if (this._navHidden === next) return;
      this._navHidden = next;
      this.classList.toggle('is-nav-hidden', next);
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.toggle('has-nav-hidden', next);
      }
    }

    _handleScrollStop() {
      if (this._scrollStopTimer) {
        clearTimeout(this._scrollStopTimer);
        this._scrollStopTimer = null;
      }
      this._setNavHidden(false);
    }

    _handleResize() {
      updateScrollProgress();
      if (!this._isMobileViewport()) {
        if (this._scrollStopTimer) {
          clearTimeout(this._scrollStopTimer);
          this._scrollStopTimer = null;
        }
        this._setNavHidden(false);
      }
    }

    _handleScroll() {
      updateScrollProgress();
      const y = global.scrollY || (typeof document !== 'undefined' && document.documentElement.scrollTop) || 0;

      if (!this._isMobileViewport()) {
        this._setNavHidden(false);
        this._lastScrollY = y;
        return;
      }

      if (this._hasOpenMenu() || y <= 72) {
        if (this._scrollStopTimer) {
          clearTimeout(this._scrollStopTimer);
          this._scrollStopTimer = null;
        }
        this._setNavHidden(false);
        this._lastScrollY = y;
        return;
      }

      const delta = y - this._lastScrollY;
      this._lastScrollY = y;

      if (delta < -4) {
        // Scrolling up -> reveal immediately
        if (this._scrollStopTimer) {
          clearTimeout(this._scrollStopTimer);
          this._scrollStopTimer = null;
        }
        this._setNavHidden(false);
      } else if (delta > 4) {
        // Scrolling down -> hide and reveal shortly after stopping
        this._setNavHidden(true);
        if (this._scrollStopTimer) clearTimeout(this._scrollStopTimer);
        this._scrollStopTimer = setTimeout(() => {
          this._scrollStopTimer = null;
          if (!this._hasOpenMenu()) this._setNavHidden(false);
        }, 280);
      }
    }

    _getBasePath() {
      const raw = this.getAttribute('base-path');
      if (raw !== null) {
        if (raw === '' || raw === './') return raw === './' ? './' : '';
        return raw.endsWith('/') ? raw : `${raw}/`;
      }
      return DEFAULT_PREFIX;
    }

    _resolve(path) {
      const base = this._getBasePath();
      const normalized = String(path || '').replace(/^\/+/, '');
      if (base === './') return `./${normalized}`;
      return `${base}${normalized}`;
    }

    _getLinks(isLoggedIn, isHomePage) {
      const homeAnchor = (id) => (isHomePage ? `#${id}` : this._resolve(`index.html#${id}`));

      const channelDropdown = CHANNEL_ITEMS.map(c => ({
        label: c.label,
        icon: c.icon,
        href: this._resolve(c.path)
      }));

      const activePage = (this.getAttribute('active-page') || this.getAttribute('active') || '').trim().toLowerCase();
      const isDomainsPage = activePage === 'domains';
      const domainDropdown = DOMAIN_ITEMS.map(d => ({
        label: d.label,
        icon: d.icon,
        href: this._resolve(`domains/domain.html?d=${encodeURIComponent(d.slug)}`),
        spa: isDomainsPage
      }));

      if (isLoggedIn) {
        return [
          { key: 'home', label: 'Home', href: this._resolve('index.html') },
          { key: 'domains', label: 'Domains', href: this._resolve('domains/domain.html?d=quantum'), dropdown: domainDropdown },
          { key: 'channels', label: 'Channels', href: homeAnchor('channels'), dropdown: channelDropdown },
          { key: 'matchmaking', label: 'Matchmaking', href: this._resolve('other_pages/matchmaking/matchmaking.html') },
          { key: 'resources', label: 'Resources', href: this._resolve('other_pages/resource_page/resources.html') }
        ];
      }

      return [
        { key: 'home', label: 'Home', href: isHomePage ? '#top' : this._resolve('index.html') },
        { key: 'domains', label: 'Domains', href: isHomePage ? '#domains' : this._resolve('domains/domain.html?d=quantum'), dropdown: domainDropdown },
        { key: 'channels', label: 'Channels', href: homeAnchor('channels'), dropdown: channelDropdown },
        { key: 'partners', label: 'Partners', href: homeAnchor('partners') },
        { key: 'perks', label: 'Perks', href: homeAnchor('perks') },
        { key: 'people', label: 'People', href: homeAnchor('people') }
      ];
    }

    render() {
      const active = (this.getAttribute('active-page') || this.getAttribute('active') || '').trim().toLowerCase();
      const isTransparent = this.hasAttribute('transparent');
      const hideThemeToggle = this.hasAttribute('no-theme-toggle');
      const isHomePage = active === 'home' || this.getAttribute('mode') === 'home';
      const user = getStoredUser();
      const isLoggedIn = Boolean(user);
      const links = this._getLinks(isLoggedIn, isHomePage);
      const isDark = getSavedTheme() === 'dark';

      const transpClass = isTransparent ? ' is-transparent' : '';

      const navLinksHtml = links.map(item => {
        const hasDropdown = Array.isArray(item.dropdown) && item.dropdown.length > 0;
        const dropdownHtml = hasDropdown
          ? `<ul class="her-nav-dropdown">
              ${item.dropdown.map(sub => `
                <li>
                  <a class="her-dropdown-link" href="${escapeHtml(sub.href)}"${sub.spa ? ' data-link="true" data-spa="true"' : ''}>
                    <i class="bi ${escapeHtml(sub.icon)}" aria-hidden="true"></i>
                    <span>${escapeHtml(sub.label)}</span>
                  </a>
                </li>
              `).join('')}
            </ul>`
          : '';

        return `
          <li class="nav-item her-nav-item${hasDropdown ? ' has-dropdown' : ''}">
            <a class="nav-link${active === item.key ? ' active' : ''}" href="${escapeHtml(item.href)}"${hasDropdown ? ' aria-haspopup="true" aria-expanded="false"' : ''}>
              <span>${escapeHtml(item.label)}</span>
              ${hasDropdown ? '<i class="bi bi-chevron-down her-nav-caret" aria-hidden="true"></i>' : ''}
            </a>
            ${dropdownHtml}
          </li>
        `;
      }).join('');

      const themeButtonHtml = hideThemeToggle
        ? ''
        : `
          <button type="button" class="theme-toggle-btn her-theme-btn" data-her-theme-toggle="true"
            aria-label="${isDark ? 'Switch to light mode' : 'Switch to dark mode'}"
            title="Toggle light/dark theme">
            <i class="bi ${isDark ? 'bi-sun-fill' : 'bi-moon-stars-fill'}" data-her-theme-icon="true" aria-hidden="true"></i>
          </button>
        `;

      const displayName = user ? (user.name ? user.name.split(' ')[0] : user.student_id || 'Profile') : '';
      const initials = user ? getInitials(user.name || user.student_id) : '';

      const desktopAuthHtml = isLoggedIn
        ? `
          <a href="${escapeHtml(this._resolve('other_pages/blog_editor/editor.html'))}"
             class="her-icon-action-btn her-desktop-auth${active === 'editor' ? ' active' : ''}"
             aria-label="Create Blog"
             title="Create Blog">
            <i class="bi bi-pencil-square" aria-hidden="true"></i>
          </a>
          <a href="${escapeHtml(this._resolve('profiles/student_profile.html'))}"
             class="her-user-pill her-desktop-auth${active === 'profile' ? ' active' : ''}"
             title="View student profile (${escapeHtml(user.student_id || '')})">
            <span class="her-user-avatar" aria-hidden="true">${escapeHtml(initials)}</span>
            <span>${escapeHtml(displayName)}</span>
          </a>
          <button type="button" class="her-logout-btn her-desktop-auth" data-her-logout="true" title="Sign out">
            <i class="bi bi-box-arrow-right" aria-hidden="true"></i>
            <span>Logout</span>
          </button>
        `
        : `
          <a href="${escapeHtml(this._resolve('login.html'))}" class="btn nav-cta her-desktop-auth">
            <span>Sign In / Join</span>
          </a>
        `;

      const mobileAuthHtml = isLoggedIn
        ? `
          <div class="her-mobile-auth">
            <a href="${escapeHtml(this._resolve('other_pages/blog_editor/editor.html'))}"
               class="her-icon-action-btn${active === 'editor' ? ' active' : ''}"
               aria-label="Create Blog"
               title="Create Blog">
              <i class="bi bi-pencil-square" aria-hidden="true"></i>
            </a>
            <a href="${escapeHtml(this._resolve('profiles/student_profile.html'))}" class="her-user-pill">
              <span class="her-user-avatar" aria-hidden="true">${escapeHtml(initials)}</span>
              <span>${escapeHtml(user.name || 'Profile')} (${escapeHtml(user.student_id || '')})</span>
            </a>
            <button type="button" class="her-logout-btn" data-her-logout="true">
              <i class="bi bi-box-arrow-right" aria-hidden="true"></i>
              <span>Logout</span>
            </button>
          </div>
        `
        : `
          <div class="her-mobile-auth">
            <a href="${escapeHtml(this._resolve('login.html'))}" class="btn nav-cta">
              <span>Sign In / Join</span>
            </a>
          </div>
        `;

      this.innerHTML = `
        <nav class="navbar navbar-expand-lg site-nav her-navbar-shell${transpClass}" id="nav" aria-label="Primary navigation">
          <div class="container-fluid px-2 px-sm-3 px-lg-4 her-navbar-inner">
            <a class="navbar-brand brand" href="${escapeHtml(isHomePage ? '#top' : this._resolve('index.html'))}" aria-label="HER Club home">
              <img src="${escapeHtml(this._resolve('images/iiitbbsr_logo.png'))}" alt="IIIT Bhubaneswar" class="nav-iiit-logo">
              <span class="nav-logo-sep" aria-hidden="true"></span>
              <span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>
              <span>HER</span>
              <span class="brand-sub">club</span>
            </a>

            <div class="her-nav-collapse" id="herNavMenu">
              <ul class="her-nav-list">
                ${navLinksHtml}
              </ul>
              ${mobileAuthHtml}
            </div>

            <div class="her-nav-actions">
              ${themeButtonHtml}
              ${desktopAuthHtml}
              <button class="her-nav-toggler" type="button" aria-controls="herNavMenu" aria-expanded="false" aria-label="Toggle navigation">
                <i class="bi bi-list" aria-hidden="true"></i>
              </button>
            </div>
          </div>
        </nav>
      `;

      this._bindEvents();
      updateScrollProgress();
    }

    _bindEvents() {
      const toggler = this.querySelector('.her-nav-toggler');
      const collapse = this.querySelector('#herNavMenu');
      if (toggler && collapse) {
        toggler.addEventListener('click', () => {
          const open = collapse.classList.toggle('is-open');
          toggler.setAttribute('aria-expanded', String(open));
          if (open) this._setNavHidden(false);
        });
      }

      const themeBtn = this.querySelector('[data-her-theme-toggle]');
      if (themeBtn) {
        themeBtn.addEventListener('click', () => {
          const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
          const next = cur === 'dark' ? 'light' : 'dark';
          try { global.localStorage && global.localStorage.setItem('her-theme', next); } catch (_) {}
          applyTheme(next, true);
        });
      }

      this.querySelectorAll('[data-her-logout="true"]').forEach(btn => {
        btn.addEventListener('click', () => {
          performLogout();
        });
      });

      this.querySelectorAll('.her-nav-item.has-dropdown > .nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
          if (global.innerWidth <= 991) {
            const li = link.parentElement;
            if (li && !li.classList.contains('is-open')) {
              e.preventDefault();
              this.querySelectorAll('.her-nav-item.is-open').forEach(other => {
                if (other !== li) other.classList.remove('is-open');
              });
              li.classList.add('is-open');
              link.setAttribute('aria-expanded', 'true');
            }
          }
        });
      });

      this.querySelectorAll('.her-dropdown-link, .her-nav-item:not(.has-dropdown) > .nav-link').forEach(link => {
        link.addEventListener('click', () => {
          if (collapse) collapse.classList.remove('is-open');
          if (toggler) toggler.setAttribute('aria-expanded', 'false');
          this.querySelectorAll('.her-nav-item.is-open').forEach(li => li.classList.remove('is-open'));
        });
      });
    }
  }

  if (typeof customElements !== 'undefined' && !customElements.get('her-navbar')) {
    customElements.define('her-navbar', HerNavbar);
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = HerNavbar;
  } else {
    global.HerNavbar = HerNavbar;
  }
})(typeof window !== 'undefined' ? window : globalThis);
