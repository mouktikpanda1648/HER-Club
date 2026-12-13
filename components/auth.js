/* ==========================================================================
   HER Club · Shared Frontend Auth State (components/auth.js)
   Persists dummy Google login + student onboarding state in localStorage (`herclub_user`)
   and broadcasts `herclub:auth-changed` on login/logout.
   ========================================================================== */
(function (global) {
  'use strict';

  const AUTH_KEY = 'herclub_user';
  const TOKEN_KEY = 'herclub_token';
  const TOKEN_EXP_KEY = 'herclub_token_exp';
  const LEGACY_AUTH_KEY = 'her-auth-user';
  const PROFILE_KEY = 'her-student-profile-auth';

  function safeGet(key) {
    try {
      const raw = global.localStorage && global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function safeSet(key, val) {
    try {
      if (!global.localStorage) return false;
      if (val === null || val === undefined) {
        global.localStorage.removeItem(key);
      } else {
        global.localStorage.setItem(key, JSON.stringify(val));
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function emitAuthChanged(user) {
    if (typeof global.dispatchEvent !== 'function' || typeof global.CustomEvent !== 'function') return;
    global.dispatchEvent(new global.CustomEvent('herclub:auth-changed', { detail: { user } }));
    global.dispatchEvent(new global.CustomEvent('her-auth-change', { detail: { user } }));
  }

  const HerAuth = {
    STORAGE_KEY: AUTH_KEY,

    getToken() {
      try {
        if (!global.localStorage) return null;
        const tok = global.localStorage.getItem(TOKEN_KEY);
        if (!tok) return null;
        const expRaw = global.localStorage.getItem(TOKEN_EXP_KEY);
        if (expRaw && Date.now() >= Number(expRaw)) {
          this.logout();
          return null;
        }
        return tok;
      } catch (_) {
        return null;
      }
    },

    setToken(token, expiresInSeconds) {
      try {
        if (!global.localStorage) return false;
        if (!token) {
          global.localStorage.removeItem(TOKEN_KEY);
          global.localStorage.removeItem(TOKEN_EXP_KEY);
        } else {
          global.localStorage.setItem(TOKEN_KEY, String(token));
          if (typeof expiresInSeconds === 'number' && expiresInSeconds > 0) {
            global.localStorage.setItem(TOKEN_EXP_KEY, String(Date.now() + expiresInSeconds * 1000));
          }
        }
        return true;
      } catch (_) {
        return false;
      }
    },

    getUser() {
      let user = safeGet(AUTH_KEY);
      if (!user) {
        const legacy = safeGet(LEGACY_AUTH_KEY);
        if (legacy && typeof legacy === 'object' && legacy.email) {
          safeSet(AUTH_KEY, legacy);
          user = legacy;
        }
      }
      if (!user || typeof user !== 'object' || !user.email) return null;
      return user;
    },

    isLoggedIn() {
      return Boolean(this.getUser());
    },

    hasBackendSession() {
      return Boolean(this.getUser() && this.getToken());
    },

    login(userData) {
      const verticals = Array.isArray(userData.verticals)
        ? userData.verticals
        : String(userData.verticals || userData.vertical || 'Research & Dev')
            .split(',')
            .map(s => s.trim())
            .filter(Boolean);
      const tags = Array.isArray(userData.tags)
        ? userData.tags
        : String(userData.tags || userData.interests || '')
            .split(',')
            .map(s => s.trim())
            .filter(Boolean);
      const profileLinks = Array.isArray(userData.profile_link) ? userData.profile_link : [];
      const bio = String(userData.desc || userData.bio || '').trim();

      const normalized = {
        id: userData.id || 'usr_' + Math.random().toString(36).slice(2, 8),
        name: String(userData.name || 'HER Club Member').trim(),
        email: String(userData.email || '').trim(),
        student_id: String(userData.student_id || 'B126116').trim().toUpperCase(),
        channel: String(userData.channel || 'Research & Dev').trim(),
        vertical: String(userData.vertical || 'quantum').trim(),
        verticals,
        tags,
        profile_link: profileLinks,
        year: String(userData.year || '2nd Year').trim(),
        bio,
        desc: bio,
        avatar: String(userData.avatar || '').trim(),
        provider: userData.provider || (this.getToken() ? 'google-backend' : 'google-dummy'),
        loggedInAt: userData.loggedInAt || new Date().toISOString()
      };
      safeSet(AUTH_KEY, normalized);
      safeSet(LEGACY_AUTH_KEY, normalized);
      safeSet(PROFILE_KEY, normalized);
      emitAuthChanged(normalized);
      return normalized;
    },

    async loginWithGoogleToken(idToken) {
      if (!global.HERApi || !global.HERApi.isConfigured()) {
        throw new Error('Backend URL is not configured in js/api-config.js');
      }
      const res = await global.HERApi.loginWithGoogleToken(idToken);
      if (res && res.access_token) {
        this.setToken(res.access_token, res.expires_in);
      }
      return this.login({
        ...(res && res.user ? res.user : {}),
        provider: 'google-backend'
      });
    },

    async refreshMe() {
      const token = this.getToken();
      if (!token || !global.HERApi || !global.HERApi.isConfigured()) return this.getUser();
      try {
        const profile = await global.HERApi.getMe();
        if (profile && profile.email) {
          return this.login({ ...profile, provider: 'google-backend' });
        }
      } catch (err) {
        if (err && err.status === 401) {
          this.logout();
          return null;
        }
      }
      return this.getUser();
    },

    logout() {
      this.setToken(null);
      safeSet(AUTH_KEY, null);
      safeSet(LEGACY_AUTH_KEY, null);
      emitAuthChanged(null);
    }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = HerAuth;
  } else {
    global.HerAuth = HerAuth;
  }
})(typeof window !== 'undefined' ? window : globalThis);
