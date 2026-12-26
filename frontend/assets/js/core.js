import { escapeHtml, getLanguage } from './highlight.js';

export { escapeHtml, getLanguage };

// ===== Icons (Lucide-style, hand-inlined so there is no runtime icon dependency) =====
const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.6"/><rect x="14" y="3" width="7" height="5" rx="1.6"/><rect x="14" y="12" width="7" height="9" rx="1.6"/><rect x="3" y="16" width="7" height="5" rx="1.6"/>',
  fileCode: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="m10 12.5-2.2 2.2 2.2 2.2"/><path d="m14 12.5 2.2 2.2-2.2 2.2"/>',
  star: '<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1L3.2 9.4l6.1-.9L12 3Z"/>',
  activity: '<path d="M3 12h4l2.5-7 5 14L17 12h4"/>',
  settings: '<path d="M4 6h10M18 6h2"/><circle cx="16" cy="6" r="2"/><path d="M4 12h2M10 12h10"/><circle cx="8" cy="12" r="2"/><path d="M4 18h10M18 18h2"/><circle cx="16" cy="18" r="2"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M10.6 5.2A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17.7 17.7 0 0 1-3.2 4.3M6.2 6.8A17.4 17.4 0 0 0 2 12s3.6 7 10 7c1.8 0 3.4-.5 4.8-1.3"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="m3 3 18 18"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  chevronLeft: '<path d="m15 18-6-6 6-6"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  arrowLeft: '<path d="M19 12H5M12 5l-7 7 7 7"/>',
  arrowRight: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  code: '<path d="m8 6-6 6 6 6M16 6l6 6-6 6"/>',
  terminal: '<path d="m4 17 6-6-6-6"/><path d="M12 19h8"/>',
  tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8Z"/><circle cx="7" cy="7" r="1.2"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2.2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
  alertCircle: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>',
  alertTriangle: '<path d="M10.3 3.9 2.3 17.5A2 2 0 0 0 4 20.5h16a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.2 2.4 2.4 4.7-5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18h1.4a1.8 1.8 0 0 0 1-3.3 1.8 1.8 0 0 1 1-3.3H18a3 3 0 0 0 3-3A8.6 8.6 0 0 0 12 3Z"/><circle cx="7.5" cy="11.5" r=".8"/><circle cx="10.5" cy="7.5" r=".8"/><circle cx="15" cy="7.8" r=".8"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M7 3v6h9V3"/><path d="M7 14h10v7H7z"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  filter: '<path d="M4 5h16l-6.2 7.4V19l-3.6 1.6v-8.2L4 5Z"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M14 9l2 2"/>',
  sparkles: '<path d="m12 3 1.8 4.8L18.6 9.6l-4.8 1.8L12 16.2l-1.8-4.8L5.4 9.6l4.8-1.8L12 3Z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/>',
  arrowUpRight: '<path d="M7 17 17 7M8 7h9v9"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5v13Z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>'
};

export function icon(name, size = 18, className = '') {
  const body = ICONS[name] || ICONS.info;
  return `<svg class="icon${className ? ` ${className}` : ''}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

let logoSeq = 0;
export function logoSvg(size = 30) {
  // Unique gradient id per instance: duplicate ids make a hidden first logo (e.g. the
  // mobile-hidden auth visual) break the fill of every later logo on the page.
  const gradId = `cv-logo-grad-${++logoSeq}`;
  return `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" aria-hidden="true" focusable="false"><rect width="32" height="32" rx="9" fill="url(#${gradId})"/><path d="M11.2 11.4 7.8 16l3.4 4.6M20.8 11.4 24.2 16l-3.4 4.6M18.1 9.6l-4.2 12.8" stroke="#1b1305" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><defs><linearGradient id="${gradId}" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse"><stop stop-color="#ffd58a"/><stop offset="1" stop-color="#eea23a"/></linearGradient></defs></svg>`;
}

export function brandHtml({ href = 'dashboard.html', size = 30, className = '' } = {}) {
  return `<a class="brand${className ? ` ${className}` : ''}" href="${href}" aria-label="CodeVault home">${logoSvg(size)}<span class="brand__name">Code<span>Vault</span></span></a>`;
}

// ===== Theme =====
const THEME_KEY = 'theme';
let themeReady = false;

export function getTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function paintThemeButtons() {
  const dark = getTheme() === 'dark';
  const label = dark ? 'Switch to light theme' : 'Switch to dark theme';
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.innerHTML = icon(dark ? 'sun' : 'moon', 18);
    btn.setAttribute('aria-label', label);
    btn.title = label;
  });
  document.querySelectorAll('[data-set-theme]').forEach((btn) => {
    const selected = btn.dataset.setTheme === getTheme();
    btn.setAttribute('aria-pressed', String(selected));
    btn.classList.toggle('is-selected', selected);
  });
}

export function applyTheme(theme, persist = true) {
  const next = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  if (persist) {
    try { localStorage.setItem(THEME_KEY, next); } catch { /* storage can be unavailable */ }
  }
  paintThemeButtons();
  window.dispatchEvent(new CustomEvent('cv:themechange', { detail: { theme: next } }));
}

export function initTheme() {
  paintThemeButtons();
  if (themeReady) return;
  themeReady = true;

  document.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-theme-toggle]');
    if (toggle) {
      applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
      return;
    }
    const setter = event.target.closest('[data-set-theme]');
    if (setter && setter.dataset.setTheme) {
      applyTheme(setter.dataset.setTheme);
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key === THEME_KEY && (event.newValue === 'dark' || event.newValue === 'light')) {
      applyTheme(event.newValue, false);
    }
  });
}

// ===== API =====
export class ApiError extends Error {
  constructor(message, status = 0, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

let redirecting = false;

export function redirectToLogin(reason = 'session', nextOverride = null) {
  if (redirecting) return;
  if (document.body && document.body.dataset.authPage === 'true') return;
  redirecting = true;
  const page = nextOverride || `${location.pathname.split('/').pop() || 'dashboard.html'}${location.search}`;
  const params = new URLSearchParams();
  if (page && page !== 'index.html' && !page.startsWith('index.html')) params.set('next', page);
  if (reason) params.set('reason', reason);
  const query = params.toString();
  location.replace(`index.html${query ? `?${query}` : ''}`);
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, redirectOn401 = true, signal, headers = {} } = options;
  const requestHeaders = { Accept: 'application/json', ...headers };
  let payload;

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(path, {
      method,
      headers: requestHeaders,
      credentials: 'same-origin',
      body: payload,
      signal
    });
  } catch (err) {
    if (err && err.name === 'AbortError') throw err;
    throw new ApiError("We couldn't reach the CodeVault server. Check your connection and try again.", 0);
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  let data = null;
  let text = '';

  try {
    if (isJson) {
      data = await response.json();
      text = data && typeof data.message === 'string' ? data.message : '';
    } else {
      text = await response.text();
      if (text) {
        try { data = JSON.parse(text); } catch { data = null; }
      }
    }
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401 && redirectOn401) redirectToLogin('session');
    const message = (data && (data.error || data.message)) || text.trim() || `Request failed (${response.status})`;
    throw new ApiError(message, response.status, data);
  }

  return isJson ? data : text;
}

export const api = apiRequest;

export function isSessionError(err) {
  return err instanceof ApiError && err.status === 401 && /not logged in/i.test(err.message);
}

// ===== Formatting helpers =====
export function toDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value, options = {}) {
  const date = toDate(value);
  if (!date) return 'Unknown date';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', ...options });
}

export function formatDateTime(value) {
  const date = toDate(value);
  if (!date) return 'Unknown date';
  return date.toLocaleString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit'
  });
}

export function timeAgo(value, { long = false, now = Date.now() } = {}) {
  const date = toDate(value);
  if (!date) return 'unknown';
  const diff = Math.max(0, now - date.getTime());
  const seconds = Math.floor(diff / 1000);
  if (seconds < 45) return 'just now';
  const units = [
    ['year', 31536000], ['month', 2592000], ['week', 604800],
    ['day', 86400], ['hour', 3600], ['minute', 60]
  ];
  if (long) {
    const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
    for (const [unit, size] of units) {
      if (seconds >= size) return formatter.format(-Math.floor(seconds / size), unit);
    }
    return 'just now';
  }
  const shortUnits = [['y', 31536000], ['mo', 2592000], ['w', 604800], ['d', 86400], ['h', 3600], ['m', 60]];
  for (const [unit, size] of shortUnits) {
    if (seconds >= size) return `${Math.max(1, Math.floor(seconds / size))}${unit} ago`;
  }
  return 'just now';
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function pad2(value) {
  return String(value).padStart(2, '0');
}

export function digits(value) {
  return String(value ?? '').replace(/\D/g, '');
}

export function initials(username = '') {
  const parts = String(username).trim().split(/[\s._-]+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function debounce(fn, wait = 200) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

export function isValidNextPath(value) {
  if (typeof value !== 'string' || !value) return false;
  if (value.startsWith('//') || value.includes('\\') || /[\u0000-\u001f]/.test(value)) return false;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) return false;
  const isRootRelative = value.startsWith('/');
  const isLocalPage = /^[A-Za-z0-9._-]+\.html(?:[?#].*)?$/.test(value);
  if (!isRootRelative && !isLocalPage) return false;
  try {
    const url = new URL(value, location.origin);
    return url.origin === location.origin;
  } catch {
    return false;
  }
}

export function languageBadge(language, { size = 'md', className = '' } = {}) {
  const lang = getLanguage(language);
  return `<span class="lang-badge lang-badge--${size}${className ? ` ${className}` : ''}" style="--lang:${lang.color}" title="${escapeHtml(lang.name)}">${escapeHtml(lang.short)}</span>`;
}

// ===== Toasts =====
function ensureToastRoot() {
  let root = document.getElementById('toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'toast-root';
    root.className = 'toast-root';
    root.setAttribute('aria-live', 'polite');
    document.body.appendChild(root);
  }
  return root;
}

const TOAST_ICONS = {
  success: 'checkCircle',
  error: 'alertCircle',
  info: 'info',
  warning: 'alertTriangle'
};

export function showToast(message, { type = 'success', title = '', duration } = {}) {
  const root = ensureToastRoot();
  while (root.children.length >= 4) root.firstElementChild.remove();

  const kind = ['success', 'error', 'info', 'warning'].includes(type) ? type : 'info';
  const ms = duration ?? (kind === 'error' ? 6000 : 4400);
  const toast = document.createElement('div');
  toast.className = `toast toast--${kind}`;
  toast.setAttribute('role', kind === 'error' ? 'alert' : 'status');

  const iconEl = document.createElement('span');
  iconEl.className = 'toast__icon';
  iconEl.innerHTML = icon(TOAST_ICONS[kind], 18);

  const content = document.createElement('div');
  content.className = 'toast__content';
  if (title) {
    const strong = document.createElement('strong');
    strong.className = 'toast__title';
    strong.textContent = title;
    content.appendChild(strong);
  }
  const text = document.createElement('span');
  text.className = 'toast__message';
  text.textContent = message;
  content.appendChild(text);

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'toast__close';
  close.setAttribute('aria-label', 'Dismiss notification');
  close.innerHTML = icon('x', 15);

  toast.append(iconEl, content, close);
  root.appendChild(toast);

  let timer = null;
  let dismissed = false;
  const dismiss = () => {
    if (dismissed) return;
    dismissed = true;
    clearTimeout(timer);
    toast.classList.remove('is-visible');
    toast.classList.add('is-leaving');
    setTimeout(() => toast.remove(), 200);
  };
  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(dismiss, ms);
  };

  close.addEventListener('click', dismiss);
  toast.addEventListener('mouseenter', () => clearTimeout(timer));
  toast.addEventListener('mouseleave', arm);
  toast.addEventListener('focusin', () => clearTimeout(timer));
  toast.addEventListener('focusout', arm);

  requestAnimationFrame(() => toast.classList.add('is-visible'));
  arm();
  return { dismiss };
}

// ===== Flash messages (survive a redirect) =====
const FLASH_KEY = 'cv_flash';

export function setFlash(message, type = 'success') {
  try { sessionStorage.setItem(FLASH_KEY, JSON.stringify({ message, type })); } catch { /* ignore */ }
}

export function consumeFlash() {
  try {
    const raw = sessionStorage.getItem(FLASH_KEY);
    sessionStorage.removeItem(FLASH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.message === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

// ===== Clipboard =====
export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path.
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0;';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, area.value.length);
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

export async function copyWithToast(text, { successMessage = 'Copied to clipboard', errorMessage = "Couldn't copy to clipboard. Select the text and copy it manually." } = {}) {
  const ok = await copyText(text);
  if (ok) showToast(successMessage, { type: 'success' });
  else showToast(errorMessage, { type: 'error' });
  return ok;
}

// ===== Confirmation dialog =====
let dialogCounter = 0;

export function confirmDialog({
  title = 'Are you sure?',
  message = '',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false
} = {}) {
  return new Promise((resolve) => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const titleId = `confirm-title-${++dialogCounter}`;
    const dialog = document.createElement('dialog');
    dialog.className = 'modal';
    dialog.setAttribute('aria-labelledby', titleId);
    dialog.innerHTML = `
      <div class="modal__card">
        <div class="modal__icon${danger ? ' modal__icon--danger' : ''}">${icon(danger ? 'alertTriangle' : 'info', 22)}</div>
        <div class="modal__body">
          <h2 id="${titleId}">${escapeHtml(title)}</h2>
          ${message ? `<p>${escapeHtml(message)}</p>` : ''}
        </div>
        <div class="modal__actions">
          <button type="button" class="btn btn-secondary" data-modal-cancel>${escapeHtml(cancelLabel)}</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-modal-confirm>${escapeHtml(confirmLabel)}</button>
        </div>
      </div>`;

    document.body.appendChild(dialog);
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
      if (dialog.open) dialog.close();
      dialog.remove();
      if (previousFocus && document.contains(previousFocus)) previousFocus.focus({ preventScroll: true });
    };

    dialog.querySelector('[data-modal-cancel]').addEventListener('click', () => finish(false));
    dialog.querySelector('[data-modal-confirm]').addEventListener('click', () => finish(true));
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      finish(false);
    });
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) finish(false);
    });

    dialog.showModal();
    dialog.querySelector('[data-modal-cancel]').focus();
  });
}

// ===== App shell =====
function crumbsHtml(crumbs) {
  return crumbs.map((crumb, index) => {
    const last = index === crumbs.length - 1;
    const sep = index > 0 ? `<span class="crumb-sep" aria-hidden="true">${icon('chevronRight', 13)}</span>` : '';
    if (last || !crumb.href) {
      return `${sep}<span class="crumb crumb--current" aria-current="page">${escapeHtml(crumb.label)}</span>`;
    }
    return `${sep}<a class="crumb" href="${escapeHtml(crumb.href)}">${escapeHtml(crumb.label)}</a>`;
  }).join('');
}

function sidebarTemplate() {
  return `
  <aside class="sidebar" id="sidebar" aria-label="Primary navigation">
    <div class="sidebar__head">
      ${brandHtml({ size: 30 })}
      <button class="icon-btn sidebar__close" type="button" data-sidebar-close aria-label="Close navigation">${icon('x', 18)}</button>
    </div>
    <nav class="sidebar__nav" aria-label="Workspace">
      <p class="sidebar__label">Workspace</p>
      <a class="nav-item" data-nav="dashboard" href="dashboard.html">${icon('dashboard')}<span>Dashboard</span></a>
      <a class="nav-item" data-nav="all" href="dashboard.html?view=all">${icon('fileCode')}<span>All snippets</span><span class="nav-count" data-count="all">–</span></a>
      <a class="nav-item" data-nav="favorites" href="dashboard.html?view=favorites">${icon('star')}<span>Favorites</span><span class="nav-count" data-count="favorites">–</span></a>
      <a class="nav-item" data-nav="activity" href="activity.html">${icon('activity')}<span>Activity</span></a>
    </nav>
    <div class="sidebar__langs">
      <p class="sidebar__label">Languages</p>
      <div class="sidebar__lang-list" data-sidebar-langs>
        <div class="skeleton skeleton--line"></div>
        <div class="skeleton skeleton--line"></div>
        <div class="skeleton skeleton--line"></div>
      </div>
    </div>
    <div class="sidebar__foot">
      <a class="nav-item" data-nav="settings" href="changepassword.html">${icon('settings')}<span>Settings</span></a>
      <div class="sidebar__user">
        <div class="avatar" data-avatar aria-hidden="true">?</div>
        <div class="sidebar__user-info">
          <span class="sidebar__user-name" data-username>Loading…</span>
          <span class="sidebar__user-role">Personal vault</span>
        </div>
        <button class="icon-btn icon-btn--sm" type="button" data-logout aria-label="Sign out" title="Sign out">${icon('logout', 17)}</button>
      </div>
    </div>
  </aside>
  <div class="sidebar-scrim" data-sidebar-close aria-hidden="true"></div>`;
}

function renderSidebarFiles(root, files) {
  const safeFiles = Array.isArray(files) ? files : [];
  const favorites = safeFiles.filter((file) => file.favorite).length;
  const allCount = root.querySelector('[data-count="all"]');
  const favCount = root.querySelector('[data-count="favorites"]');
  if (allCount) allCount.textContent = String(safeFiles.length);
  if (favCount) favCount.textContent = String(favorites);

  const langBox = root.querySelector('[data-sidebar-langs]');
  if (!langBox) return;
  const counts = new Map();
  for (const file of safeFiles) {
    const id = getLanguage(file.language).id;
    counts.set(id, (counts.get(id) || 0) + 1);
  }
  const rows = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || getLanguage(a[0]).name.localeCompare(getLanguage(b[0]).name))
    .slice(0, 5);

  if (!rows.length) {
    langBox.innerHTML = '<p class="sidebar__hint">Languages you save will show up here.</p>';
    return;
  }
  langBox.innerHTML = rows.map(([id, count]) => {
    const lang = getLanguage(id);
    return `<a class="lang-item" href="dashboard.html?view=all&language=${encodeURIComponent(id)}">
      <span class="lang-dot" style="--lang:${lang.color}"></span>
      <span class="lang-item__name">${escapeHtml(lang.name)}</span>
      <span class="lang-item__count">${count}</span>
    </a>`;
  }).join('');
}

function renderSidebarUnavailable(root) {
  root.querySelectorAll('.nav-count').forEach((el) => { el.textContent = '–'; });
  const langBox = root.querySelector('[data-sidebar-langs]');
  if (langBox) langBox.innerHTML = '<p class="sidebar__hint">Library unavailable right now.</p>';
}

function renderBootError(root, message) {
  if (!root) return;
  root.className = 'boot boot--error';
  root.innerHTML = `
    <div class="boot-error">
      ${brandHtml({ href: 'index.html', size: 34 })}
      <div class="boot-error__icon">${icon('alertTriangle', 24)}</div>
      <h1>Couldn't open your vault</h1>
      <p>${escapeHtml(message || 'The server did not respond. Please try again.')}</p>
      <div class="boot-error__actions">
        <button type="button" class="btn btn-primary" data-boot-retry>${icon('refresh', 16)}<span>Try again</span></button>
        <a class="btn btn-secondary" href="index.html">Back to sign in</a>
      </div>
    </div>`;
  root.querySelector('[data-boot-retry]')?.addEventListener('click', () => location.reload());
}

export async function initApp({
  active = 'dashboard',
  crumbs = [{ label: 'Dashboard' }],
  showNew = true,
  loadSidebarData = true
} = {}) {
  initTheme();
  const root = document.getElementById('app');
  if (!root) throw new Error('Missing #app mount point');

  let user;
  try {
    user = await apiRequest('/api/me');
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      return new Promise(() => {});
    }
    renderBootError(root, err instanceof Error ? err.message : '');
    throw err;
  }

  root.className = 'app-root';
  root.innerHTML = `
    <a class="skip-link" href="#main">Skip to content</a>
    <div class="app-shell">
      ${sidebarTemplate()}
      <div class="app-main">
        <header class="topbar">
          <div class="topbar__left">
            <button class="icon-btn topbar__menu" type="button" data-sidebar-open aria-label="Open navigation" aria-controls="sidebar" aria-expanded="false">${icon('menu', 20)}</button>
            <nav class="breadcrumbs" aria-label="Breadcrumb">${crumbsHtml(crumbs)}</nav>
          </div>
          <div class="topbar__right" data-topbar-actions></div>
        </header>
        <main id="main" class="page" tabindex="-1"></main>
      </div>
    </div>`;

  const sidebar = root.querySelector('#sidebar');
  const scrim = root.querySelector('.sidebar-scrim');
  const menuButton = root.querySelector('[data-sidebar-open]');
  const actions = root.querySelector('[data-topbar-actions]');
  const main = root.querySelector('#main');

  const username = user && typeof user.username === 'string' ? user.username : 'there';
  const nameEl = root.querySelector('[data-username]');
  if (nameEl) {
    nameEl.textContent = username;
    nameEl.title = username;
  }
  const avatarEl = root.querySelector('[data-avatar]');
  if (avatarEl) avatarEl.textContent = initials(username);

  actions.innerHTML = `<button class="icon-btn" type="button" data-theme-toggle aria-label="Toggle theme"></button>${showNew ? `<a class="btn btn-primary btn-sm topbar__new" href="newfile.html" aria-label="New snippet">${icon('plus', 16)}<span class="topbar__new-label">New snippet</span></a>` : ''}`;
  paintThemeButtons();

  root.querySelectorAll('.nav-item').forEach((item) => {
    const isActive = item.dataset.nav === active;
    item.classList.toggle('is-active', isActive);
    if (isActive) item.setAttribute('aria-current', 'page');
  });

  const openSidebar = () => {
    root.classList.add('sidebar-open');
    menuButton.setAttribute('aria-expanded', 'true');
    document.body.classList.add('drawer-open');
    sidebar.querySelector('[data-sidebar-close]')?.focus();
  };
  const closeSidebar = ({ restoreFocus = true } = {}) => {
    if (!root.classList.contains('sidebar-open')) return;
    root.classList.remove('sidebar-open');
    menuButton.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('drawer-open');
    if (restoreFocus) menuButton.focus();
  };

  menuButton.addEventListener('click', openSidebar);
  root.querySelectorAll('[data-sidebar-close]').forEach((el) => el.addEventListener('click', () => closeSidebar()));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && root.classList.contains('sidebar-open')) closeSidebar();
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 1080) closeSidebar({ restoreFocus: false });
  });

  const logoutButton = root.querySelector('[data-logout]');
  logoutButton.addEventListener('click', async () => {
    logoutButton.disabled = true;
    try {
      await apiRequest('/api/logout', { redirectOn401: false });
      location.href = 'index.html';
    } catch (err) {
      logoutButton.disabled = false;
      showToast(err instanceof Error ? err.message : 'Sign out failed. Please try again.', { type: 'error' });
    }
  });

  const app = {
    user,
    username,
    root,
    main,
    sidebar,
    topbarActions: actions,
    openSidebar,
    closeSidebar,
    setSidebarData(files) {
      renderSidebarFiles(root, files);
    },
    setSidebarUnavailable() {
      renderSidebarUnavailable(root);
    },
    filesPromise: null
  };

  if (loadSidebarData) {
    app.filesPromise = apiRequest('/api/files')
      .then((files) => {
        app.setSidebarData(files);
        return files;
      })
      .catch((err) => {
        if (!(err instanceof ApiError && err.status === 401)) renderSidebarUnavailable(root);
        return null;
      });
  }

  const flash = consumeFlash();
  if (flash) {
    setTimeout(() => showToast(flash.message, { type: flash.type || 'success' }), 180);
  }

  return app;
}

// Shared validation for fields used on more than one page.
export function setFieldError(input, message) {
  if (!input) return;
  const field = input.closest('.field') || input.parentElement;
  const errorEl = field?.querySelector('[data-field-error]');
  const hasError = Boolean(message);
  input.setAttribute('aria-invalid', hasError ? 'true' : 'false');
  field?.classList.toggle('has-error', hasError);
  if (errorEl) {
    errorEl.textContent = message || '';
    errorEl.hidden = !hasError;
  }
}

export function clearFormErrors(form) {
  form.querySelectorAll('[aria-invalid="true"]').forEach((input) => setFieldError(input, ''));
}

export function bindPasswordToggles(root = document) {
  root.querySelectorAll('[data-password-toggle]').forEach((button) => {
    if (button.dataset.bound === 'true') return;
    button.dataset.bound = 'true';
    button.addEventListener('click', () => {
      const target = document.getElementById(button.getAttribute('aria-controls'));
      if (!target) return;
      const show = target.type === 'password';
      target.type = show ? 'text' : 'password';
      button.innerHTML = icon(show ? 'eyeOff' : 'eye', 18);
      button.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      button.setAttribute('aria-pressed', String(show));
      button.title = show ? 'Hide password' : 'Show password';
    });
  });
}

const STRENGTH_LABELS = ['Use at least 8 characters', 'Weak', 'Fair', 'Good', 'Strong'];

export function passwordScore(value) {
  const pwd = String(value || '');
  if (!pwd) return 0;
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (pwd.length >= 12) score += 1;
  if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score += 1;
  if (/\d/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score += 1;
  return Math.min(4, score);
}

export function updatePasswordStrength(container, value) {
  if (!container) return 0;
  const score = passwordScore(value);
  container.dataset.score = String(score);
  const label = container.querySelector('[data-strength-label]');
  if (label) label.textContent = STRENGTH_LABELS[score];
  return score;
}

export function setButtonLoading(button, loading, loadingLabel = 'Working…') {
  if (!button) return;
  if (loading) {
    if (!button.dataset.idleHtml) button.dataset.idleHtml = button.innerHTML;
    button.disabled = true;
    button.classList.add('is-loading');
    button.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${escapeHtml(loadingLabel)}</span>`;
  } else {
    button.disabled = false;
    button.classList.remove('is-loading');
    if (button.dataset.idleHtml) {
      button.innerHTML = button.dataset.idleHtml;
      delete button.dataset.idleHtml;
    }
  }
}
