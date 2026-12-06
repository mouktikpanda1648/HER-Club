/* ==========================================================================
   HER Club · Shared Frontend Auth State (components/auth.js)
   Persists dummy Google login + student onboarding state in localStorage (`herclub_user`)
   and broadcasts `herclub:auth-changed` on login/logout.
   ========================================================================== */
(function (global) {
  'use strict';

  const AUTH_KEY = 'herclub_user';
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
        provider: 'google-dummy',
        loggedInAt: new Date().toISOString()
      };
      safeSet(AUTH_KEY, normalized);
      safeSet(LEGACY_AUTH_KEY, normalized);
      safeSet(PROFILE_KEY, normalized);
      emitAuthChanged(normalized);
      return normalized;
    },

    logout() {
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
