/* ==========================================================================
   HER Club · Central Backend Configuration (js/api-config.js)
   PASTE YOUR RENDER BACKEND URL IN ONE PLACE BELOW.
   Example: API_BASE_URL: 'https://her-test.onrender.com'
   ========================================================================== */
(function (global) {
  'use strict';

  global.HER_CONFIG = {
    // 1. Paste your Render backend link here (no trailing slash needed):
    API_BASE_URL: 'https://her-test.onrender.com',

    // 2. Google OAuth Web Client ID for live Google Sign-In (/api/auth/login):
    GOOGLE_CLIENT_ID: '171857551592-kn0l666klpumr7kp7sipekvlrs209aqb.apps.googleusercontent.com'
  };
})(typeof window !== 'undefined' ? window : globalThis);
