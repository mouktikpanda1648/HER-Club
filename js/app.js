/* ==========================================================================
   HER Club · SPA Bootstrap Entrypoint (js/app.js)
   Imports the runtime `basePath` and initializes the vanilla History Router
   with clean, semantic, query-parameter-free routes mapped 1-to-1 to views/.
   ========================================================================== */
import { basePath } from './base-path.js';
import Router from '../components/router.js';

export const ROUTES = {
  '/': {
    view: 'home',
    title: 'HER Club · IIIT Bhubaneswar',
    navKey: 'home'
  },
  '/login': {
    view: 'login',
    title: 'Sign In · HER Club',
    navKey: 'login'
  },
  '/profile': {
    view: 'profile',
    title: 'Student Profile · HER Club',
    navKey: 'profile'
  },
  '/matchmaking': {
    view: 'matchmaking',
    title: 'R&D Internship Matchmaking · HER Club',
    navKey: 'matchmaking'
  },
  '/resources': {
    view: 'resources',
    title: 'Resource Hub · HER Club',
    navKey: 'resources'
  },
  '/blog': {
    view: 'blog',
    title: 'Research Blogs · HER Club',
    navKey: 'blog'
  },
  '/blog-editor': {
    view: 'blog-editor',
    title: 'Blog Studio · HER Club',
    navKey: 'editor'
  },
  '/higher-studies': {
    view: 'higher-studies',
    title: 'Higher Studies · HER Club',
    navKey: 'channels'
  },
  '/entrepreneurship': {
    view: 'entrepreneurship',
    title: 'Entrepreneurship · HER Club',
    navKey: 'channels'
  },
  '/research-and-dev': {
    view: 'research-and-dev',
    title: 'Research & Development · HER Club',
    navKey: 'channels'
  },
  '/quantum': {
    view: 'quantum',
    title: 'Quantum Information & Computation · HER Club',
    navKey: 'domains'
  },
  '/ai-vision': {
    view: 'ai-vision',
    title: 'AI & Computer Vision · HER Club',
    navKey: 'domains'
  },
  '/remote-sensing': {
    view: 'remote-sensing',
    title: 'Geoscience & Remote Sensing · HER Club',
    navKey: 'domains'
  },
  '/hardware-security': {
    view: 'hardware-security',
    title: 'Hardware Security & Cryptography · HER Club',
    navKey: 'domains'
  },
  '/nanoelectronics-vlsi': {
    view: 'nanoelectronics-vlsi',
    title: 'Nanoelectronics & VLSI · HER Club',
    navKey: 'domains'
  },
  '/spintronics': {
    view: 'spintronics',
    title: 'Spintronics · HER Club',
    navKey: 'domains'
  },
  '/robotics': {
    view: 'robotics',
    title: 'Robotics & Autonomous Systems · HER Club',
    navKey: 'domains'
  }
};

function bootstrapApp() {
  const container = document.getElementById('app') || document.querySelector('main');
  if (!container) {
    throw new Error('HER Club SPA: mount container (#app or <main>) not found.');
  }

  const router = new Router({
    basePath,
    container,
    routes: ROUTES,
    notFoundView: {
      view: 'not-found',
      title: '404 · Page Not Found · HER Club',
      navKey: ''
    }
  });

  window.herApp = { basePath, router };
  router.init();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapApp, { once: true });
} else {
  bootstrapApp();
}
