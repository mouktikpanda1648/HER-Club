/* ==========================================================================
   HER Club · Member Login & Onboarding View (views/login/script.js)
   Step 1: Google OAuth selection -> Step 2: Create Profile matching Edit Profile
   ========================================================================== */
import { mountViewStyles } from '../../lib/view-styles.js';

const IIIT_ROLL_EMAIL_RE = /^([a-zA-Z]\d{6})@iiit-bh\.ac\.in$/i;

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export default class LoginView {
  constructor({ basePath = '/', container = null, route = '/login', router = null } = {}) {
    this.basePath = String(basePath || '/').endsWith('/') ? String(basePath || '/') : `${basePath}/`;
    this.container = container || document.getElementById('app');
    this.route = route;
    this.router = router;

    this._abortController = null;
    this._unmountStyles = null;
    this._timers = [];
    this._googleLinked = false;
    this._draftLinks = [];
    this._knownProfiles = null;
    this._destroyed = false;
  }

  $(sel) {
    return this.container ? this.container.querySelector(sel) : null;
  }

  async _loadKnownProfiles() {
    if (this._knownProfiles) return this._knownProfiles;
    try {
      const res = await fetch(`${this.basePath}data/profiles_sample.json`, { cache: 'no-cache' });
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list)) {
          this._knownProfiles = list;
          return list;
        }
      }
    } catch (_) {}
    this._knownProfiles = [];
    return [];
  }

  _renderPortfolioList() {
    const listEl = this.$('#loginPortfolioList');
    if (!listEl) return;

    if (!this._draftLinks.length) {
      listEl.innerHTML = '<span class="form-hint">No portfolio links added yet. Use the fields below to add one.</span>';
      return;
    }

    listEl.innerHTML = this._draftLinks.map((item, idx) => `
      <div class="portfolio-editor-row">
        <div class="portfolio-editor-info">
          <strong>${escapeHtml(item.name)}</strong>
          <span style="color:var(--muted);font-size:0.7rem">${escapeHtml(item.link)}</span>
        </div>
        <button type="button" class="mini-remove-btn" data-remove-port="${idx}">Remove</button>
      </div>
    `).join('');
  }

  async _applyGoogleAccount(email, displayName) {
    const inputName = this.$('#inputName');
    const inputStudentId = this.$('#inputStudentId');
    const studentIdHint = this.$('#studentIdHint');
    const inputEmail = this.$('#inputEmail');
    const inputVerticals = this.$('#inputVerticals');
    const inputDesc = this.$('#inputDesc');
    const inputTags = this.$('#inputTags');

    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(displayName || '').trim();

    if (inputEmail) {
      inputEmail.value = cleanEmail;
      inputEmail.disabled = true;
    }
    if (inputName && cleanName) {
      inputName.value = cleanName;
    }

    const rollMatch = cleanEmail.match(IIIT_ROLL_EMAIL_RE);
    const derivedRoll = rollMatch ? rollMatch[1].toUpperCase() : '';
    if (inputStudentId) {
      if (derivedRoll) {
        inputStudentId.value = derivedRoll;
        inputStudentId.disabled = true;
        if (studentIdHint) studentIdHint.textContent = 'Auto-extracted & locked from @iiit-bh.ac.in mail';
      } else {
        inputStudentId.value = '';
        inputStudentId.disabled = false;
        if (studentIdHint) studentIdHint.textContent = 'Enter your Student ID (e.g. B126116)';
      }
    }

    const profiles = await this._loadKnownProfiles();
    if (this._destroyed) return;
    const matched = profiles.find(p =>
      String(p.email || '').toLowerCase() === cleanEmail ||
      (derivedRoll && String(p.student_id || '').toUpperCase() === derivedRoll)
    );

    if (matched) {
      if (inputVerticals && Array.isArray(matched.verticals)) {
        inputVerticals.value = matched.verticals.join(', ');
      }
      if (inputDesc && matched.desc) {
        inputDesc.value = matched.desc;
      }
      if (inputTags && Array.isArray(matched.tags)) {
        inputTags.value = matched.tags.join(', ');
      }
      this._draftLinks = Array.isArray(matched.profile_link)
        ? matched.profile_link.map(l => ({ name: String(l.name || ''), link: String(l.link || '') }))
        : [];
    } else {
      this._draftLinks = [];
    }

    this._renderPortfolioList();
  }

  _renderSessionState() {
    const user = window.HerAuth && window.HerAuth.getUser ? window.HerAuth.getUser() : null;
    const heading = this.$('#loginHeading');
    const sub = this.$('#loginSub');
    const stepGoogle = this.$('#stepGoogle');
    const form = this.$('#onboardingForm');
    const sessionCard = this.$('#activeSessionCard');
    const sessionMeta = this.$('#sessionMeta');

    if (user) {
      if (heading) heading.textContent = 'Signed In';
      if (sub) sub.textContent = 'Your session is active. All member portals are unlocked in the navbar.';
      stepGoogle?.classList.add('is-hidden');
      form?.classList.add('is-hidden');
      sessionCard?.classList.add('is-visible');
      if (sessionMeta) {
        sessionMeta.innerHTML =
          `<div><strong>Name:</strong> ${escapeHtml(user.name)}</div>` +
          `<div><strong>Student ID:</strong> ${escapeHtml(user.student_id)}</div>` +
          `<div><strong>Email:</strong> ${escapeHtml(user.email)}</div>` +
          `<div><strong>Verticals:</strong> ${escapeHtml((user.verticals || []).join(', ') || 'HER Club Member')}</div>`;
      }
    } else if (this._googleLinked) {
      if (heading) heading.textContent = 'Create Student Profile';
      if (sub) sub.textContent = 'Step 2: Complete your HER Club profile details. Fields extracted from your Google mail are locked.';
      stepGoogle?.classList.add('is-hidden');
      form?.classList.remove('is-hidden');
      sessionCard?.classList.remove('is-visible');
      this._renderPortfolioList();
    } else {
      if (heading) heading.textContent = 'Member Sign In';
      if (sub) sub.textContent = 'Step 1: Sign in with your institute Google account. Step 2: Confirm your student profile details to unlock Matchmaking, Resources, Blog Editor, and your Student Profile.';
      stepGoogle?.classList.remove('is-hidden');
      form?.classList.add('is-hidden');
      sessionCard?.classList.remove('is-visible');
    }
  }

  async init() {
    this._destroyed = false;
    this._abortController = new AbortController();
    const { signal } = this._abortController;

    this._unmountStyles = await mountViewStyles(this.basePath, 'styles/login.css', 'login');
    if (this._destroyed) return;

    this.router?.hydrateLinks(this.container);

    const googleBtn = this.$('#googleSignInBtn');
    const switchGoogleBtn = this.$('#switchGoogleBtn');
    const googleChooserBackdrop = this.$('#googleChooserBackdrop');
    const closeGoogleChooserBtn = this.$('#closeGoogleChooserBtn');
    const googleBadgeText = this.$('#googleConnectedText');
    const form = this.$('#onboardingForm');
    const errorBox = this.$('#formError');
    const sessionLogoutBtn = this.$('#sessionLogoutBtn');
    const addPortBtn = this.$('#btnAddLoginPort');
    const portfolioList = this.$('#loginPortfolioList');

    const openChooser = () => googleChooserBackdrop?.classList.add('open');
    const closeChooser = () => googleChooserBackdrop?.classList.remove('open');

    googleBtn?.addEventListener('click', openChooser, { signal });
    closeGoogleChooserBtn?.addEventListener('click', closeChooser, { signal });
    googleChooserBackdrop?.addEventListener('click', e => {
      if (e.target === googleChooserBackdrop) closeChooser();
    }, { signal });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeChooser();
    }, { signal });

    this.container?.querySelectorAll('.google-account-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const email = btn.getAttribute('data-g-email') || '';
        const displayName = btn.getAttribute('data-g-name') || '';
        closeChooser();
        if (googleBtn) {
          googleBtn.disabled = true;
          const sp = googleBtn.querySelector('span');
          if (sp) sp.textContent = 'Signing in with Google...';
        }
        const tId = setTimeout(async () => {
          if (this._destroyed) return;
          if (googleBtn) {
            googleBtn.disabled = false;
            const sp = googleBtn.querySelector('span');
            if (sp) sp.textContent = 'Continue with Google';
          }
          this._googleLinked = true;
          await this._applyGoogleAccount(email, displayName);
          if (this._destroyed) return;
          if (googleBadgeText) googleBadgeText.textContent = `Connected as ${email}`;
          this._renderSessionState();
          const inputStudentId = this.$('#inputStudentId');
          const inputName = this.$('#inputName');
          (inputStudentId && inputStudentId.disabled ? inputName : inputStudentId)?.focus();
        }, 220);
        this._timers.push(tId);
      }, { signal });
    });

    switchGoogleBtn?.addEventListener('click', () => {
      this._googleLinked = false;
      errorBox?.classList.remove('is-visible');
      this._renderSessionState();
    }, { signal });

    addPortBtn?.addEventListener('click', () => {
      const labelEl = this.$('#newPortLabel');
      const urlEl = this.$('#newPortUrl');
      const name = String(labelEl?.value || '').trim();
      const link = String(urlEl?.value || '').trim();
      if (!name || !link) return;
      this._draftLinks.push({ name, link });
      if (labelEl) labelEl.value = '';
      if (urlEl) urlEl.value = '';
      this._renderPortfolioList();
    }, { signal });

    portfolioList?.addEventListener('click', e => {
      const rmBtn = e.target.closest('[data-remove-port]');
      if (!rmBtn) return;
      const idx = Number(rmBtn.getAttribute('data-remove-port'));
      if (!Number.isNaN(idx)) {
        this._draftLinks.splice(idx, 1);
        this._renderPortfolioList();
      }
    }, { signal });

    form?.addEventListener('submit', e => {
      e.preventDefault();
      errorBox?.classList.remove('is-visible');

      const name = String(this.$('#inputName')?.value || '').trim();
      const studentId = String(this.$('#inputStudentId')?.value || '').trim().toUpperCase();
      const email = String(this.$('#inputEmail')?.value || '').trim();
      const verticals = String(this.$('#inputVerticals')?.value || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      const desc = String(this.$('#inputDesc')?.value || '').trim();
      const tags = String(this.$('#inputTags')?.value || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

      // Flush any unsaved inline link input automatically if both filled
      const pendingLabel = String(this.$('#newPortLabel')?.value || '').trim();
      const pendingUrl = String(this.$('#newPortUrl')?.value || '').trim();
      if (pendingLabel && pendingUrl) {
        this._draftLinks.push({ name: pendingLabel, link: pendingUrl });
        if (this.$('#newPortLabel')) this.$('#newPortLabel').value = '';
        if (this.$('#newPortUrl')) this.$('#newPortUrl').value = '';
      }

      if (!name || !email || !studentId || !desc) {
        if (errorBox) {
          errorBox.textContent = 'Please complete your Full Name, Student ID, Email, and Bio.';
          errorBox.classList.add('is-visible');
        }
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        if (errorBox) {
          errorBox.textContent = 'Please sign in with a valid @iiit-bh.ac.in Google account.';
          errorBox.classList.add('is-visible');
        }
        return;
      }

      const payload = {
        id: 'usr_' + studentId.toLowerCase(),
        name,
        student_id: studentId,
        email,
        verticals: verticals.length ? verticals : ['HER Club Member'],
        tags,
        desc,
        bio: desc,
        profile_link: this._draftLinks.map(item => ({ name: item.name, link: item.link }))
      };

      if (window.HerAuth && typeof window.HerAuth.login === 'function') {
        window.HerAuth.login(payload);
      }

      if (this.router) {
        this.router.navigate('/profile', true);
      }
    }, { signal });

    sessionLogoutBtn?.addEventListener('click', () => {
      this._googleLinked = false;
      this._draftLinks = [];
      window.HerAuth?.logout();
      this._renderSessionState();
    }, { signal });

    const onAuthChanged = () => {
      if (!this._destroyed) this._renderSessionState();
    };
    window.addEventListener('herclub:auth-changed', onAuthChanged, { signal });
    window.addEventListener('her-auth-change', onAuthChanged, { signal });

    this._renderSessionState();
  }

  destroy() {
    this._destroyed = true;
    if (this._abortController) {
      this._abortController.abort();
      this._abortController = null;
    }
    this._timers.forEach(id => clearTimeout(id));
    this._timers = [];
    if (typeof this._unmountStyles === 'function') {
      this._unmountStyles();
      this._unmountStyles = null;
    }
  }
}
