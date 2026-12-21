/* ==========================================================================
   HER Club · Reusable Tag & Vertical Picker Components (lib/tag-picker.js)
   Provides searchable tag selection with custom tag persistence (POST /api/tags)
   and canonical vertical dropdown selection (GET /api/verticals).
   ========================================================================== */

export const DEFAULT_VERTICALS = [
  { id: 1, name: 'Quantum Information and Computation' },
  { id: 2, name: 'AI and Computer Vision' },
  { id: 3, name: 'Geoscience and Remote Sensing' },
  { id: 4, name: 'Hardware Security and Cybersecurity' },
  { id: 5, name: 'Nanoelectronics and VLSI' },
  { id: 6, name: 'Spintronics and Quantum Materials' },
  { id: 7, name: 'Robotics, Drones and Autonomous Systems' }
];

export const PROFILE_LINK_PRESETS = [
  'GitHub',
  'LinkedIn',
  'Google Scholar',
  'ORCID',
  'Portfolio',
  'Codeforces',
  'LeetCode',
  'X / Twitter'
];

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function ensurePickerStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('her-picker-styles')) return;
  const style = document.createElement('style');
  style.id = 'her-picker-styles';
  style.textContent = `
    .her-picker-wrap {
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      position: relative;
      width: 100%;
    }
    .her-picker-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
      min-height: 0;
    }
    .her-picker-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      background: var(--tag-bg, #1b1b1b);
      color: var(--tag-fg, #ffffff);
      border-radius: 99px;
      padding: 0.22rem 0.68rem;
      font-family: var(--mono, monospace);
      font-size: 0.74rem;
      font-weight: 600;
    }
    .her-picker-chip button {
      background: transparent;
      border: none;
      color: inherit;
      cursor: pointer;
      padding: 0;
      line-height: 1;
      font-size: 0.85rem;
      opacity: 0.8;
    }
    .her-picker-chip button:hover { opacity: 1; }
    .her-picker-input-box {
      position: relative;
      width: 100%;
    }
    .her-picker-search,
    .her-picker-select {
      width: 100%;
      padding: 0.58rem 0.78rem;
      border: 1.5px solid var(--line, #1b1b1b);
      background: var(--surface, #ffffff);
      color: var(--ink, #1b1b1b);
      font-family: var(--mono, monospace);
      font-size: 0.8rem;
    }
    .her-picker-dropdown {
      position: absolute;
      left: 0;
      right: 0;
      top: calc(100% + 2px);
      background: var(--surface, #ffffff);
      border: 1.5px solid var(--line, #1b1b1b);
      max-height: 210px;
      overflow-y: auto;
      z-index: 1200;
      display: none;
      flex-direction: column;
    }
    .her-picker-dropdown.open {
      display: flex;
    }
    .her-picker-opt {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      padding: 0.5rem 0.75rem;
      border: none;
      border-bottom: 1px solid var(--subtle-line, rgba(27,27,27,0.12));
      background: transparent;
      color: var(--ink, #1b1b1b);
      font-family: var(--mono, monospace);
      font-size: 0.78rem;
      text-align: left;
      cursor: pointer;
      width: 100%;
    }
    .her-picker-opt:last-child { border-bottom: none; }
    .her-picker-opt:hover {
      background: var(--tint, #f5f5f3);
    }
    .her-picker-opt.is-custom {
      font-weight: 700;
    }
    .her-picker-badge {
      font-size: 0.66rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--muted, #6f6f6f);
    }
  `;
  document.head.appendChild(style);
}

let _cachedBackendTags = null;
let _cachedVerticals = null;

async function fetchBackendTags(signal) {
  if (_cachedBackendTags) return _cachedBackendTags;
  if (!window.HERApi || !window.HERApi.isConfigured()) return [];
  try {
    const rows = await window.HERApi.listTags(undefined, signal);
    if (Array.isArray(rows)) {
      _cachedBackendTags = rows.map(r => String(r?.name || r || '').trim()).filter(Boolean);
      return _cachedBackendTags;
    }
  } catch (err) {
    if (err && err.name !== 'AbortError') {
      console.warn('[HER Club] Could not fetch /api/tags for tag picker:', err?.message || err);
    }
  }
  return [];
}

async function fetchCanonicalVerticals(signal) {
  if (_cachedVerticals) return _cachedVerticals;
  if (window.HERApi && window.HERApi.isConfigured()) {
    try {
      const rows = await window.HERApi.listVerticals(false, signal);
      if (Array.isArray(rows) && rows.length) {
        _cachedVerticals = rows.map(v => ({ id: v.id, name: v.name }));
        return _cachedVerticals;
      }
    } catch (err) {
      if (err && err.name !== 'AbortError') {
        console.warn('[HER Club] Could not fetch /api/verticals for vertical dropdown:', err?.message || err);
      }
    }
  }
  return DEFAULT_VERTICALS;
}

export function mountTagPicker(container, options = {}) {
  if (!container) return null;
  ensurePickerStyles();

  const ac = new AbortController();
  const signal = options.signal || ac.signal;
  const placeholder = options.placeholder || 'Search tags or type custom & press Enter...';
  const extraSuggestions = Array.isArray(options.extraSuggestions) ? options.extraSuggestions : [];

  let selected = [];
  let knownTags = [];
  let verticalIds = Array.isArray(options.verticalIds) ? [...options.verticalIds] : [];
  let destroyed = false;

  const mergeKnown = (list) => {
    const seen = new Set(knownTags.map(t => t.toLowerCase()));
    (list || []).forEach(raw => {
      const t = String(raw || '').trim();
      if (t && !seen.has(t.toLowerCase())) {
        seen.add(t.toLowerCase());
        knownTags.push(t);
      }
    });
  };
  mergeKnown(extraSuggestions);

  container.innerHTML = `
    <div class="her-picker-wrap">
      <div class="her-picker-chips" data-picker-chips></div>
      <div class="her-picker-input-box">
        <input type="text" class="her-picker-search" data-picker-input autocomplete="off" placeholder="${escapeHtml(placeholder)}" />
        <div class="her-picker-dropdown" data-picker-dropdown role="listbox"></div>
      </div>
    </div>
  `;

  const chipsEl = container.querySelector('[data-picker-chips]');
  const inputEl = container.querySelector('[data-picker-input]');
  const dropdownEl = container.querySelector('[data-picker-dropdown]');

  const notify = () => {
    if (typeof options.onChange === 'function') {
      options.onChange([...selected]);
    }
  };

  const renderChips = () => {
    if (!chipsEl) return;
    chipsEl.innerHTML = selected.map((tag, idx) => `
      <span class="her-picker-chip">
        <span>${escapeHtml(tag)}</span>
        <button type="button" data-remove-tag="${idx}" aria-label="Remove ${escapeHtml(tag)}">&times;</button>
      </span>
    `).join('');
  };

  const renderDropdown = () => {
    if (!dropdownEl || !inputEl) return;
    const q = inputEl.value.trim();
    const qLower = q.toLowerCase();
    const selectedLower = new Set(selected.map(t => t.toLowerCase()));

    const matches = knownTags
      .filter(t => !selectedLower.has(t.toLowerCase()) && (!qLower || t.toLowerCase().includes(qLower)))
      .slice(0, 12);

    const exactExists = knownTags.some(t => t.toLowerCase() === qLower) || selectedLower.has(qLower);
    const itemsHtml = matches.map(t => `
      <button type="button" class="her-picker-opt" data-pick-tag="${escapeHtml(t)}">
        <span>${escapeHtml(t)}</span>
        <span class="her-picker-badge">Tag</span>
      </button>
    `).join('');

    const customHtml = (q && !exactExists)
      ? `<button type="button" class="her-picker-opt is-custom" data-create-tag="${escapeHtml(q)}">
           <span><i class="bi bi-plus-circle me-1" aria-hidden="true"></i> Add &ldquo;${escapeHtml(q)}&rdquo;</span>
           <span class="her-picker-badge">Custom</span>
         </button>`
      : '';

    dropdownEl.innerHTML = itemsHtml + customHtml;
    dropdownEl.classList.toggle('open', Boolean(itemsHtml || customHtml));
  };

  const persistCustomTagToBackend = async (tagName) => {
    if (!window.HERApi || !window.HERApi.isConfigured()) return;
    if (!window.HerAuth || !window.HerAuth.hasBackendSession || !window.HerAuth.hasBackendSession()) return;
    try {
      await window.HERApi.createTag({
        name: tagName,
        vertical_ids: verticalIds.length ? verticalIds : []
      }, signal);
      if (Array.isArray(_cachedBackendTags) && !_cachedBackendTags.some(t => t.toLowerCase() === tagName.toLowerCase())) {
        _cachedBackendTags.push(tagName);
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      if (err && err.status === 409) return; // Already exists in tags table
      console.warn(`[HER Club] Could not persist custom tag "${tagName}" to /api/tags:`, err?.message || err);
    }
  };

  const addTag = (rawName, isCustomHint = false) => {
    const clean = String(rawName || '').trim().slice(0, 64);
    if (!clean) return;
    if (selected.some(t => t.toLowerCase() === clean.toLowerCase())) {
      if (inputEl) inputEl.value = '';
      dropdownEl?.classList.remove('open');
      return;
    }
    const existingKnown = knownTags.find(t => t.toLowerCase() === clean.toLowerCase());
    const finalTag = existingKnown || clean;
    selected.push(finalTag);
    if (!existingKnown || isCustomHint) {
      mergeKnown([finalTag]);
      persistCustomTagToBackend(finalTag);
    }
    if (inputEl) inputEl.value = '';
    renderChips();
    dropdownEl?.classList.remove('open');
    notify();
  };

  const setTags = (list) => {
    const seen = new Set();
    selected = [];
    (Array.isArray(list) ? list : []).forEach(raw => {
      const t = String(raw || '').trim();
      if (t && !seen.has(t.toLowerCase())) {
        seen.add(t.toLowerCase());
        selected.push(t);
      }
    });
    mergeKnown(selected);
    renderChips();
    renderDropdown();
  };

  setTags(options.initialTags || []);

  fetchBackendTags(signal).then(tags => {
    if (destroyed) return;
    mergeKnown(tags);
    if (document.activeElement === inputEl) renderDropdown();
  });

  chipsEl?.addEventListener('click', e => {
    const btn = e.target.closest('[data-remove-tag]');
    if (!btn) return;
    const idx = Number(btn.getAttribute('data-remove-tag'));
    if (!Number.isNaN(idx)) {
      selected.splice(idx, 1);
      renderChips();
      renderDropdown();
      notify();
    }
  }, { signal });

  inputEl?.addEventListener('focus', () => renderDropdown(), { signal });
  inputEl?.addEventListener('input', () => renderDropdown(), { signal });
  inputEl?.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = inputEl.value.replace(/,/g, '').trim();
      if (val) addTag(val, !knownTags.some(t => t.toLowerCase() === val.toLowerCase()));
    } else if (e.key === 'Escape') {
      dropdownEl?.classList.remove('open');
    }
  }, { signal });

  dropdownEl?.addEventListener('click', e => {
    const pickBtn = e.target.closest('[data-pick-tag]');
    if (pickBtn) {
      addTag(pickBtn.getAttribute('data-pick-tag'), false);
      return;
    }
    const createBtn = e.target.closest('[data-create-tag]');
    if (createBtn) {
      addTag(createBtn.getAttribute('data-create-tag'), true);
    }
  }, { signal });

  document.addEventListener('click', e => {
    if (!container.contains(e.target)) {
      dropdownEl?.classList.remove('open');
    }
  }, { signal });

  return {
    getTags: () => [...selected],
    setTags,
    setVerticalIds: (ids) => {
      verticalIds = Array.isArray(ids) ? ids.filter(n => Number.isInteger(Number(n))).map(Number) : [];
    },
    destroy: () => {
      destroyed = true;
      if (!options.signal) ac.abort();
    }
  };
}

export function mountVerticalPicker(container, options = {}) {
  if (!container) return null;
  ensurePickerStyles();

  const ac = new AbortController();
  const signal = options.signal || ac.signal;
  let catalog = [...DEFAULT_VERTICALS];
  let selected = [];
  let destroyed = false;

  container.innerHTML = `
    <div class="her-picker-wrap">
      <div class="her-picker-chips" data-vert-chips></div>
      <select class="her-picker-select" data-vert-select aria-label="Select research vertical">
        <option value="">+ Select a HER Club vertical...</option>
      </select>
    </div>
  `;

  const chipsEl = container.querySelector('[data-vert-chips]');
  const selectEl = container.querySelector('[data-vert-select]');

  const notify = () => {
    if (typeof options.onChange === 'function') {
      options.onChange([...selected], getVerticalIds());
    }
  };

  const getVerticalIds = () => selected
    .map(name => catalog.find(v => v.name.toLowerCase() === name.toLowerCase())?.id)
    .filter(id => Number.isInteger(id));

  const renderSelect = () => {
    if (!selectEl) return;
    const chosenLower = new Set(selected.map(v => v.toLowerCase()));
    const available = catalog.filter(v => !chosenLower.has(v.name.toLowerCase()));
    selectEl.innerHTML = '<option value="">+ Select a HER Club vertical...</option>' +
      available.map(v => `<option value="${escapeHtml(v.name)}">${escapeHtml(v.name)}</option>`).join('');
  };

  const renderChips = () => {
    if (!chipsEl) return;
    chipsEl.innerHTML = selected.map((v, idx) => `
      <span class="her-picker-chip">
        <span>${escapeHtml(v)}</span>
        <button type="button" data-remove-vert="${idx}" aria-label="Remove ${escapeHtml(v)}">&times;</button>
      </span>
    `).join('');
  };

  const setVerticals = (list) => {
    const seen = new Set();
    selected = [];
    (Array.isArray(list) ? list : []).forEach(raw => {
      const clean = String(raw || '').trim();
      if (!clean) return;
      const canonical = catalog.find(v => v.name.toLowerCase() === clean.toLowerCase());
      const finalName = canonical ? canonical.name : clean;
      if (!seen.has(finalName.toLowerCase())) {
        seen.add(finalName.toLowerCase());
        selected.push(finalName);
      }
    });
    renderChips();
    renderSelect();
  };

  setVerticals(options.initialVerticals || []);

  fetchCanonicalVerticals(signal).then(rows => {
    if (destroyed) return;
    catalog = rows;
    setVerticals(selected);
  });

  selectEl?.addEventListener('change', () => {
    const val = String(selectEl.value || '').trim();
    if (!val) return;
    if (!selected.some(v => v.toLowerCase() === val.toLowerCase())) {
      selected.push(val);
      renderChips();
      renderSelect();
      notify();
    }
    selectEl.value = '';
  }, { signal });

  chipsEl?.addEventListener('click', e => {
    const btn = e.target.closest('[data-remove-vert]');
    if (!btn) return;
    const idx = Number(btn.getAttribute('data-remove-vert'));
    if (!Number.isNaN(idx)) {
      selected.splice(idx, 1);
      renderChips();
      renderSelect();
      notify();
    }
  }, { signal });

  return {
    getVerticals: () => [...selected],
    getVerticalIds,
    setVerticals,
    destroy: () => {
      destroyed = true;
      if (!options.signal) ac.abort();
    }
  };
}
