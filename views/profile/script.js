/* ==========================================================================
   HER Club · Student Profile View (views/profile/script.js)
   Supports /profile (own profile, requires auth) & /profile/:studentId.
   Hides owner actions (Write New Blog, Edit Profile, Logout) on other profiles.
   ========================================================================== */
import { mountViewStyles } from '../../lib/view-styles.js';

const IIIT_ROLL_EMAIL_RE = /^([a-zA-Z]\d{6})@iiit-bh\.ac\.in$/i;

const FALLBACK_PROFILE_DATA = {
  id: 'usr_8f72a9',
  name: 'Mouktik Panda',
  email: 'b126116@iiit-bh.ac.in',
  student_id: 'B126116',
  desc: 'Undergraduate researcher investigating quantum-resilient communication protocols and low-light computer vision systems at IIIT Bhubaneswar. Focused on turning classroom theory into reproducible benchmarks and open-source research artifacts.',
  profile_link: [
    { name: 'GitHub', link: 'https://github.com/mouktikpanda1648' },
    { name: 'LinkedIn', link: 'https://linkedin.com/in/mouktikpanda' },
    { name: 'Personal Site', link: 'https://mouktikpanda.dev' }
  ],
  tags: ['Quantum Simulation', 'Computer Vision', 'Post-Quantum Crypto', 'Deep-Tech', 'MS/PhD Track'],
  verticals: ['Research Lead', 'Quantum & AI']
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInitials(fullName) {
  if (!fullName) return 'HC';
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() || '')
    .join('') || 'HC';
}

function parseStudentID(studentId) {
  if (!studentId) return null;
  const courseMap = { B: 'B.Tech' };
  const branchMap = {
    1: 'Computer Science & Engg.',
    2: 'Electronics & Telecomm. Engg.',
    3: 'Electrical & Electronics Engg.',
    4: 'Information Technology',
    5: 'Civil Engg.'
  };
  const match = String(studentId).trim().toUpperCase().match(/^([a-zA-Z])(\d)(\d{2})(\d{3})$/);
  if (!match) return null;
  const [, courseCode, branchCode, batchYr, rollNo] = match;
  const startYear = 2000 + parseInt(batchYr, 10);
  const endYear = startYear + 4;
  return {
    course: courseMap[courseCode] || courseCode,
    branch: branchMap[branchCode] || branchCode,
    batch: `Batch of ${endYear} (${startYear}–${endYear})`,
    rollNo
  };
}

export default class ProfileView {
  constructor({ basePath = '/', container = null, route = '/profile', params = {}, router = null } = {}) {
    this.basePath = String(basePath || '/').endsWith('/') ? String(basePath || '/') : `${basePath}/`;
    this.container = container || document.getElementById('app');
    this.route = route;
    this.params = params || {};
    this.router = router;

    this._abortController = null;
    this._unmountStyles = null;
    this._blogFeed = null;
    this._profileState = {};
    this._draftLinks = [];
    this._isOwnProfile = true;
    this._destroyed = false;
  }

  $(sel) {
    return this.container ? this.container.querySelector(sel) : null;
  }

  _getAuthUser() {
    if (window.HerAuth && typeof window.HerAuth.getUser === 'function') {
      return window.HerAuth.getUser();
    }
    try {
      const raw = localStorage.getItem('herclub_user') || localStorage.getItem('her-auth-user');
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  _syncOwnerActionsVisibility() {
    const actionsWrap = this.$('#heroOwnerActions');
    const sideCol = this.$('#heroSideActions');
    if (!actionsWrap) return;

    if (this._isOwnProfile) {
      actionsWrap.style.display = '';
      actionsWrap.removeAttribute('aria-hidden');
      if (sideCol) sideCol.style.display = '';
    } else {
      actionsWrap.style.display = 'none';
      actionsWrap.setAttribute('aria-hidden', 'true');
      if (sideCol) sideCol.style.display = 'none';
    }
  }

  _syncThemeButton(theme) {
    const icon = this.$('#themeIcon');
    const label = this.$('#themeLabel');
    if (theme === 'dark') {
      if (icon) icon.className = 'bi bi-sun-fill';
      if (label) label.textContent = 'Light';
    } else {
      if (icon) icon.className = 'bi bi-moon-stars-fill';
      if (label) label.textContent = 'Dark';
    }
  }

  _applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    this._syncThemeButton(theme);
    try {
      localStorage.setItem('her-theme', theme);
    } catch (_) {}
    if (typeof window.dispatchEvent === 'function' && typeof window.CustomEvent === 'function') {
      window.dispatchEvent(new window.CustomEvent('her-theme-change', { detail: { theme } }));
    }
  }

  _renderProfile() {
    const p = this._profileState;
    if (!p || !p.name) return;

    document.title = `${p.name} (${p.student_id || 'Profile'}) · HER Club`;
    if (this.$('#viewAvatar')) this.$('#viewAvatar').textContent = getInitials(p.name);
    if (this.$('#viewName')) this.$('#viewName').textContent = p.name;
    if (this.$('#viewId')) this.$('#viewId').textContent = p.student_id || '';
    if (this.$('#viewDesignation')) {
      this.$('#viewDesignation').textContent = (p.verticals || []).join(' · ') || 'Member';
    }
    if (this.$('#viewBio')) {
      this.$('#viewBio').textContent = p.desc || 'No bio added yet. Click Edit Profile to write something about yourself.';
    }
    if (this.$('#viewEmail')) this.$('#viewEmail').textContent = p.email || 'Not provided';

    const parsed = parseStudentID(p.student_id);
    if (this.$('#viewBranch')) this.$('#viewBranch').textContent = parsed ? parsed.branch : 'Invalid ID Format';
    if (this.$('#viewBatch')) this.$('#viewBatch').textContent = parsed ? parsed.batch : 'Invalid ID Format';

    const portfolioEl = this.$('#viewPortfolioLinks');
    if (portfolioEl) {
      const links = p.profile_link || [];
      portfolioEl.innerHTML = links.length
        ? links.map(item => `
            <a href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer" class="portfolio-inline-link">
              <span style="display:flex;align-items:center;gap:0.35rem"><i class="bi bi-link" aria-hidden="true"></i> ${escapeHtml(item.name)}</span>
              <i class="bi bi-arrow-up-right" style="color:var(--muted)" aria-hidden="true"></i>
            </a>
          `).join('')
        : '<span class="empty-state-note" style="padding:0.25rem 0.45rem;">No links added.</span>';
    }

    const tagsEl = this.$('#viewTags');
    if (tagsEl) {
      tagsEl.innerHTML = (p.tags || []).length
        ? p.tags.map(tag => `<span>${escapeHtml(tag)}</span>`).join('')
        : '<p class="empty-state-note">No tags added yet.</p>';
    }

    const articlesEl = this.$('#viewArticles');
    const authorId = p.studentId || p.student_id || p.id;
    if (articlesEl && authorId && window.BlogFeed) {
      if (!this._blogFeed) {
        this._blogFeed = new window.BlogFeed(articlesEl, {
          autoLoad: false,
          basePath: this.basePath
        });
      }
      this._blogFeed.load({ authorId });
    } else if (articlesEl) {
      articlesEl.innerHTML = '<p class="empty-state-note">No blog articles published yet.</p>';
    }
  }

  _renderModalPortfolioList() {
    const list = this.$('#modalPortfolioList');
    if (!list) return;
    list.innerHTML = this._draftLinks.length
      ? this._draftLinks.map((item, idx) => `
          <div class="portfolio-editor-row">
            <div class="portfolio-editor-info">
              <strong>${escapeHtml(item.name)}</strong>
              <span style="color:var(--muted);font-size:0.7rem">${escapeHtml(item.link)}</span>
            </div>
            <button type="button" class="mini-remove-btn" data-remove-port="${idx}">Remove</button>
          </div>
        `).join('')
      : '<p class="empty-state-note">No links added yet. Use the form below to add one.</p>';
  }

  _openEditModal() {
    if (!this._isOwnProfile || !this._profileState.name) return;
    const inputName = this.$('#inputName');
    const inputId = this.$('#inputId');
    const inputEmail = this.$('#inputEmail');
    const inputVerticals = this.$('#inputVerticals');
    const inputDesc = this.$('#inputDesc');
    const inputTags = this.$('#inputTags');
    const idHint = this.$('#editStudentIdHint');

    const cleanEmail = String(this._profileState.email || '').trim().toLowerCase();
    const rollMatch = cleanEmail.match(IIIT_ROLL_EMAIL_RE);

    if (inputName) inputName.value = this._profileState.name || '';
    if (inputEmail) {
      inputEmail.value = this._profileState.email || '';
      inputEmail.disabled = true;
    }
    if (inputId) {
      if (rollMatch) {
        inputId.value = rollMatch[1].toUpperCase();
        inputId.disabled = true;
        if (idHint) idHint.textContent = 'Auto-extracted & locked from @iiit-bh.ac.in mail';
      } else {
        inputId.value = this._profileState.student_id || '';
        inputId.disabled = false;
        if (idHint) idHint.textContent = 'Format: e.g. B126116';
      }
    }
    if (inputVerticals) inputVerticals.value = (this._profileState.verticals || []).join(', ');
    if (inputDesc) inputDesc.value = this._profileState.desc || '';
    if (inputTags) inputTags.value = (this._profileState.tags || []).join(', ');

    this._draftLinks = (this._profileState.profile_link || []).map(p => ({ ...p }));
    this._renderModalPortfolioList();

    this.$('#editModalBackdrop')?.classList.add('open');
    this.$('#editProfileModal')?.classList.add('open');
  }

  _closeEditModal() {
    this.$('#editModalBackdrop')?.classList.remove('open');
    this.$('#editProfileModal')?.classList.remove('open');
  }

  async _loadProfileData() {
    const requestedId = String(this.params?.studentId || '').trim().toUpperCase();
    const authUser = this._getAuthUser();

    if (!requestedId && !authUser) {
      this.router?.navigate('/', false);
      return;
    }

    if (requestedId) {
      const authStudentId = authUser && authUser.student_id ? String(authUser.student_id).toUpperCase() : '';
      const authUid = authUser && authUser.id ? String(authUser.id).toUpperCase() : '';
      this._isOwnProfile = Boolean(authUser && (requestedId === authStudentId || requestedId === authUid));
    } else {
      this._isOwnProfile = true;
    }

    if (!this._isOwnProfile && requestedId) {
      let foundProfile = null;
      try {
        const res = await fetch(`${this.basePath}data/profiles_sample.json`, { cache: 'no-cache' });
        if (res.ok) {
          const list = await res.json();
          if (Array.isArray(list)) {
            foundProfile = list.find(p =>
              String(p.student_id || '').toUpperCase() === requestedId ||
              String(p.id || '').toUpperCase() === requestedId
            ) || null;
          }
        }
      } catch (_) {}

      if (this._destroyed) return;

      if (foundProfile) {
        this._profileState = structuredClone(foundProfile);
      } else {
        this._profileState = {
          id: 'usr_' + requestedId.toLowerCase(),
          name: `HER Club Member (${requestedId})`,
          email: `${requestedId.toLowerCase()}@iiit-bh.ac.in`,
          student_id: requestedId,
          desc: 'HER Club student researcher at IIIT Bhubaneswar.',
          profile_link: [],
          tags: [],
          verticals: ['HER Club Member']
        };
        try {
          const blogsRes = await fetch(`${this.basePath}data/blogs_sample.json`, { cache: 'no-cache' });
          if (blogsRes.ok) {
            const allBlogs = await blogsRes.json();
            const matched = Array.isArray(allBlogs)
              ? allBlogs.find(b => b.author && (
                  String(b.author.student_id || '').toUpperCase() === requestedId ||
                  String(b.author.id || '').toUpperCase() === requestedId
                ))
              : null;
            if (matched && matched.author) {
              this._profileState.name = matched.author.name || this._profileState.name;
              this._profileState.student_id = matched.author.student_id || this._profileState.student_id;
              this._profileState.email = `${(this._profileState.student_id || requestedId).toLowerCase()}@iiit-bh.ac.in`;
              this._profileState.tags = Array.isArray(matched.tags) ? [...matched.tags] : [];
              this._profileState.verticals = matched.vertical
                ? [matched.vertical.replace(/_/g, ' ').toUpperCase()]
                : this._profileState.verticals;
            }
          }
        } catch (_) {}
      }

      if (this._destroyed) return;
      this._syncOwnerActionsVisibility();
      this._renderProfile();
      return;
    }

    // Own profile: load baseline sample JSON then overlay authenticated session fields
    try {
      const response = await fetch(`${this.basePath}data/profile_samp.json`, { cache: 'no-cache' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      this._profileState = await response.json();
    } catch (_) {
      this._profileState = structuredClone(FALLBACK_PROFILE_DATA);
    }

    if (this._destroyed) return;

    if (authUser && authUser.email) {
      if (authUser.id) this._profileState.id = authUser.id;
      if (authUser.name) this._profileState.name = authUser.name;
      if (authUser.email) this._profileState.email = authUser.email;
      if (authUser.student_id) this._profileState.student_id = authUser.student_id;
      if (authUser.desc || authUser.bio) this._profileState.desc = authUser.desc || authUser.bio;
      if (Array.isArray(authUser.verticals) && authUser.verticals.length) {
        this._profileState.verticals = authUser.verticals;
      }
      if (Array.isArray(authUser.tags)) {
        this._profileState.tags = authUser.tags;
      }
      if (Array.isArray(authUser.profile_link)) {
        this._profileState.profile_link = authUser.profile_link;
      }
    }

    this._syncOwnerActionsVisibility();
    this._renderProfile();
  }

  async init() {
    this._destroyed = false;
    this._abortController = new AbortController();
    const { signal } = this._abortController;

    this._unmountStyles = await mountViewStyles(
      this.basePath,
      ['styles/profile.css', 'components/blog_feed.css'],
      'profile'
    );
    if (this._destroyed) return;

    this.router?.hydrateLinks(this.container);

    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    this._syncThemeButton(currentTheme);

    this.$('#themeToggleBtn')?.addEventListener('click', () => {
      const curr = document.documentElement.getAttribute('data-theme') || 'light';
      this._applyTheme(curr === 'dark' ? 'light' : 'dark');
    }, { signal });

    window.addEventListener('her-theme-change', e => {
      const next = e.detail && e.detail.theme;
      if (next === 'dark' || next === 'light') this._syncThemeButton(next);
    }, { signal });

    this.$('#btnEditProfile')?.addEventListener('click', () => this._openEditModal(), { signal });
    this.$('#btnCloseEditModal')?.addEventListener('click', () => this._closeEditModal(), { signal });
    this.$('#btnCancelEditModal')?.addEventListener('click', () => this._closeEditModal(), { signal });
    this.$('#editModalBackdrop')?.addEventListener('click', () => this._closeEditModal(), { signal });

    this.$('#btnProfileLogout')?.addEventListener('click', () => {
      this._closeEditModal();
      window.HerAuth?.logout();
      this.router?.navigate('/', true);
    }, { signal });

    this.$('#btnAddPortLink')?.addEventListener('click', () => {
      const labelEl = this.$('#newPortLabel');
      const urlEl = this.$('#newPortUrl');
      const name = String(labelEl?.value || '').trim();
      const link = String(urlEl?.value || '').trim();
      if (!name || !link) return;
      this._draftLinks.push({ name, link });
      if (labelEl) labelEl.value = '';
      if (urlEl) urlEl.value = '';
      this._renderModalPortfolioList();
    }, { signal });

    this.$('#modalPortfolioList')?.addEventListener('click', e => {
      const rmBtn = e.target.closest('[data-remove-port]');
      if (!rmBtn) return;
      const idx = Number(rmBtn.getAttribute('data-remove-port'));
      if (!Number.isNaN(idx)) {
        this._draftLinks.splice(idx, 1);
        this._renderModalPortfolioList();
      }
    }, { signal });

    this.$('#editProfileForm')?.addEventListener('submit', e => {
      e.preventDefault();
      if (!this._isOwnProfile) return;

      const pendingLabel = String(this.$('#newPortLabel')?.value || '').trim();
      const pendingUrl = String(this.$('#newPortUrl')?.value || '').trim();
      if (pendingLabel && pendingUrl) {
        this._draftLinks.push({ name: pendingLabel, link: pendingUrl });
        if (this.$('#newPortLabel')) this.$('#newPortLabel').value = '';
        if (this.$('#newPortUrl')) this.$('#newPortUrl').value = '';
      }

      this._profileState.name = String(this.$('#inputName')?.value || '').trim();
      this._profileState.student_id = String(this.$('#inputId')?.value || '').trim().toUpperCase();
      this._profileState.email = String(this.$('#inputEmail')?.value || '').trim();
      this._profileState.verticals = String(this.$('#inputVerticals')?.value || '')
        .split(',')
        .map(t => t.trim())
        .filter(Boolean);
      this._profileState.desc = String(this.$('#inputDesc')?.value || '').trim();
      this._profileState.tags = String(this.$('#inputTags')?.value || '')
        .split(',')
        .map(t => t.trim())
        .filter(Boolean);
      this._profileState.profile_link = this._draftLinks.map(item => ({ name: item.name, link: item.link }));

      this._renderProfile();
      this._closeEditModal();

      const authUser = this._getAuthUser();
      if (authUser && window.HerAuth && typeof window.HerAuth.login === 'function') {
        window.HerAuth.login({
          ...authUser,
          name: this._profileState.name,
          student_id: this._profileState.student_id,
          email: this._profileState.email,
          verticals: this._profileState.verticals,
          tags: this._profileState.tags,
          desc: this._profileState.desc,
          bio: this._profileState.desc,
          profile_link: this._profileState.profile_link
        });
      }
    }, { signal });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && this.$('#editProfileModal')?.classList.contains('open')) {
        this._closeEditModal();
      }
    }, { signal });

    window.addEventListener('herclub:auth-changed', () => {
      if (this._destroyed) return;
      const requestedId = String(this.params?.studentId || '').trim().toUpperCase();
      const authUser = this._getAuthUser();
      if (requestedId) {
        const authStudentId = authUser && authUser.student_id ? String(authUser.student_id).toUpperCase() : '';
        const authUid = authUser && authUser.id ? String(authUser.id).toUpperCase() : '';
        this._isOwnProfile = Boolean(authUser && (requestedId === authStudentId || requestedId === authUid));
        this._syncOwnerActionsVisibility();
      }
    }, { signal });

    await this._loadProfileData();
  }

  destroy() {
    this._destroyed = true;
    this._closeEditModal();
    if (this._abortController) {
      this._abortController.abort();
      this._abortController = null;
    }
    if (this._blogFeed && this._blogFeed._abortController) {
      this._blogFeed._abortController.abort();
    }
    this._blogFeed = null;
    if (typeof this._unmountStyles === 'function') {
      this._unmountStyles();
      this._unmountStyles = null;
    }
  }
}
