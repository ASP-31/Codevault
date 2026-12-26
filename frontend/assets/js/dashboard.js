import {
  initApp,
  apiRequest,
  ApiError,
  icon,
  escapeHtml,
  getLanguage,
  languageBadge,
  timeAgo,
  formatDateTime,
  pluralize,
  showToast,
  confirmDialog,
  copyWithToast
} from './core.js';
import { LANGUAGES } from './highlight.js';

const SORT_OPTIONS = [
  { value: 'updated', label: 'Recently updated' },
  { value: 'created', label: 'Newest first' },
  { value: 'title', label: 'Title A–Z' },
  { value: 'language', label: 'Language' }
];
const VIEWS = new Set(['all', 'favorites']);
const LAYOUTS = new Set(['grid', 'list']);
const SORTS = new Set(SORT_OPTIONS.map((option) => option.value));
const LANGUAGE_IDS = new Set(LANGUAGES.map((lang) => lang.id));

function readPref(key, allowed, fallback) {
  try {
    const value = localStorage.getItem(key);
    return allowed.has(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function writePref(key, value) {
  try { localStorage.setItem(key, value); } catch { /* storage can be unavailable */ }
}

const params = new URLSearchParams(location.search);
const rawView = params.get('view');
const rawLanguage = params.get('language');
const viewParam = VIEWS.has(rawView) ? rawView : null;

const state = {
  files: [],
  index: new Map(),
  loading: true,
  error: '',
  view: viewParam === 'favorites' ? 'favorites' : 'all',
  viewParam,
  language: LANGUAGE_IDS.has(rawLanguage) ? rawLanguage : 'all',
  query: params.get('q') || '',
  sort: readPref('cv_sort', SORTS, 'updated'),
  layout: readPref('cv_layout', LAYOUTS, 'grid'),
  pendingFavorites: new Set(),
  pendingDeletes: new Set()
};

const activeNav = state.viewParam === 'favorites' ? 'favorites' : state.viewParam === 'all' ? 'all' : 'dashboard';

const app = await initApp({
  active: activeNav,
  crumbs: [{ label: state.view === 'favorites' ? 'Favorites' : 'Dashboard' }],
  showNew: true,
  loadSidebarData: false
});

const main = app.main;

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function todayLabel() {
  return new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}

function pageShell() {
  const sortOptions = SORT_OPTIONS.map((option) => `<option value="${option.value}"${option.value === state.sort ? ' selected' : ''}>${option.label}</option>`).join('');
  main.innerHTML = `
    <header class="page-head">
      <div class="page-head__copy">
        <span class="eyebrow eyebrow--plain page-head__eyebrow">${icon('calendar', 14)}<span>${escapeHtml(todayLabel())}</span></span>
        <h1 class="page-title">${greeting()}, ${escapeHtml(app.username)}.</h1>
        <p class="page-sub">Everything you've saved, ready to search, copy, or pick up where you left off.</p>
      </div>
    </header>

    <section aria-label="Vault summary">
      <div class="stats-grid" data-stats aria-live="polite"></div>
    </section>

    <section class="library" aria-labelledby="library-title">
      <div class="section-head">
        <div>
          <h2 class="section-title" id="library-title">${state.view === 'favorites' ? 'Favorite snippets' : 'Your snippets'}</h2>
          <p class="section-sub" data-library-sub>Sorted by ${escapeHtml(SORT_OPTIONS.find((o) => o.value === state.sort)?.label.toLowerCase() || 'recently updated')}</p>
        </div>
        <a class="section-link" href="activity.html">View activity${icon('arrowRight', 14)}</a>
      </div>

      <div class="library__toolbar" role="search">
        <div class="search-field">
          <span class="search-field__icon">${icon('search', 18)}</span>
          <input class="input" id="library-search" type="search" placeholder="Search titles, code, tags…" aria-label="Search snippets" autocomplete="off" spellcheck="false" maxlength="120">
          <span class="search-field__kbd" aria-hidden="true"><kbd class="kbd">/</kbd></span>
          <button type="button" class="search-field__clear" data-search-clear aria-label="Clear search" title="Clear search" hidden>${icon('x', 16)}</button>
        </div>
        <div class="toolbar-controls">
          <div class="select-wrap toolbar-select">
            <select class="input" data-sort aria-label="Sort snippets">${sortOptions}</select>
            <span class="select-wrap__chevron">${icon('chevronDown', 16)}</span>
          </div>
          <div class="seg-control" role="group" aria-label="Layout">
            <button type="button" class="seg-control__btn" data-layout="grid" aria-label="Grid view" title="Grid view" aria-pressed="${state.layout === 'grid'}">${icon('grid', 17)}</button>
            <button type="button" class="seg-control__btn" data-layout="list" aria-label="List view" title="List view" aria-pressed="${state.layout === 'list'}">${icon('list', 17)}</button>
          </div>
        </div>
      </div>

      <div class="chip-row" data-lang-chips role="group" aria-label="Filter by language"></div>

      <div class="results-bar">
        <span data-results-count aria-live="polite"></span>
        <button type="button" class="results-bar__clear" data-clear-filters hidden>${icon('x', 13)}<span>Clear filters</span></button>
      </div>

      <div data-results></div>
    </section>`;
}

const searchInput = () => document.getElementById('library-search');
const searchField = () => main.querySelector('.search-field');
const chipsEl = () => main.querySelector('[data-lang-chips]');
const resultsEl = () => main.querySelector('[data-results]');

function syncSearchChrome() {
  const input = searchInput();
  if (!input) return;
  input.value = state.query;
  const field = searchField();
  if (field) field.classList.toggle('has-value', Boolean(state.query));
  const clear = main.querySelector('[data-search-clear]');
  if (clear) clear.hidden = !state.query;
}

function syncLayoutButtons() {
  main.querySelectorAll('[data-layout]').forEach((button) => {
    const active = button.dataset.layout === state.layout;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function syncSortControl() {
  const select = main.querySelector('[data-sort]');
  if (select) select.value = state.sort;
  const sub = main.querySelector('[data-library-sub]');
  if (sub) sub.textContent = `Sorted by ${SORT_OPTIONS.find((o) => o.value === state.sort)?.label.toLowerCase() || 'recently updated'}`;
}

function syncUrl() {
  const next = new URLSearchParams();
  if (state.viewParam === 'favorites') next.set('view', 'favorites');
  else if (state.viewParam === 'all') next.set('view', 'all');
  if (state.language !== 'all') next.set('language', state.language);
  const query = state.query.trim();
  if (query) next.set('q', query);
  const search = next.toString();
  const url = `${location.pathname}${search ? `?${search}` : ''}`;
  history.replaceState(null, '', url);
}

function timestamp(file, key) {
  const date = new Date(key === 'createdAt' ? file.createdAt : (file.updatedAt || file.createdAt));
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

function buildIndex() {
  state.index = new Map();
  for (const file of state.files) {
    const language = getLanguage(file.language);
    const tags = Array.isArray(file.tags) ? file.tags : [];
    const haystack = [file.filename, file.description || '', language.name, language.id, tags.join(' '), file.content || '']
      .join('\n')
      .toLowerCase();
    state.index.set(String(file._id), haystack);
  }
}

function inViewFiles() {
  return state.view === 'favorites' ? state.files.filter((file) => file.favorite) : state.files;
}

function queryTerms() {
  return state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

function languageCounts(files) {
  const counts = new Map();
  for (const file of files) {
    const id = getLanguage(file.language).id;
    counts.set(id, (counts.get(id) || 0) + 1);
  }
  return counts;
}

function compareFiles(sort) {
  return (a, b) => {
    if (sort === 'title') return String(a.filename || '').localeCompare(String(b.filename || ''), undefined, { sensitivity: 'base' });
    if (sort === 'language') {
      const langDiff = getLanguage(a.language).name.localeCompare(getLanguage(b.language).name);
      if (langDiff) return langDiff;
      return String(a.filename || '').localeCompare(String(b.filename || ''), undefined, { sensitivity: 'base' });
    }
    if (sort === 'created') return timestamp(b, 'createdAt') - timestamp(a, 'createdAt');
    return timestamp(b, 'updatedAt') - timestamp(a, 'updatedAt') || timestamp(b, 'createdAt') - timestamp(a, 'createdAt');
  };
}

// ===== Stats =====
function statCard({ label, value, meta, iconName, accent = false }) {
  return `
    <div class="stat-card">
      <div class="stat-card__top">
        <span class="stat-card__label">${escapeHtml(label)}</span>
        <span class="stat-card__icon${accent ? ' stat-card__icon--accent' : ''}">${icon(iconName, 16)}</span>
      </div>
      <span class="stat-card__value">${escapeHtml(value)}</span>
      <span class="stat-card__meta">${escapeHtml(meta)}</span>
    </div>`;
}

function renderStats() {
  const box = main.querySelector('[data-stats]');
  if (!box) return;
  if (state.loading) {
    box.setAttribute('aria-busy', 'true');
    box.innerHTML = Array.from({ length: 4 }, () => `
      <div class="stat-card" aria-hidden="true">
        <div class="stat-card__top">
          <span class="skeleton skeleton--line" style="width:84px;height:11px;margin-top:3px"></span>
          <span class="skeleton skeleton--stat-icon"></span>
        </div>
        <span class="skeleton skeleton--stat"></span>
        <span class="skeleton skeleton--line" style="width:58%;height:9px;margin-top:10px"></span>
      </div>`).join('');
    return;
  }
  box.setAttribute('aria-busy', 'false');
  if (state.error) {
    const labels = [
      ['Total snippets', 'fileCode', true], ['Languages used', 'terminal', false],
      ['Favorites', 'star', false], ['Updated this week', 'clock', false]
    ];
    box.innerHTML = labels.map(([label, iconName, accent]) => statCard({ label, value: '—', meta: 'Unavailable right now', iconName, accent })).join('');
    return;
  }

  const files = state.files;
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const updatedThisWeek = files.filter((file) => timestamp(file, 'updatedAt') >= weekAgo).length;
  const languageTotal = languageCounts(files).size;
  const favorites = files.filter((file) => file.favorite).length;

  box.innerHTML = [
    statCard({
      label: 'Total snippets', iconName: 'fileCode', accent: true, value: String(files.length),
      meta: files.length ? 'Saved in your vault' : 'Nothing saved yet'
    }),
    statCard({
      label: 'Languages used', iconName: 'terminal', value: String(languageTotal),
      meta: files.length ? `Across ${pluralize(files.length, 'snippet')}` : 'Add one to get started'
    }),
    statCard({
      label: 'Favorites', iconName: 'star', value: String(favorites),
      meta: favorites ? 'Starred for quick access' : 'Star snippets to pin them here'
    }),
    statCard({
      label: 'Updated this week', iconName: 'clock', value: String(updatedThisWeek),
      meta: 'In the last 7 days'
    })
  ].join('');
}

// ===== Snippet markup =====
function codeExcerpt(content) {
  const lines = String(content || '')
    .split('\n')
    .map((line) => line.replace(/\s+$/, ''))
    .filter((line) => line.trim() !== '');
  return lines.slice(0, 2).join('\n').slice(0, 200) || 'No code preview';
}

function updatedTitle(file) {
  return `Updated ${formatDateTime(file.updatedAt || file.createdAt)}`;
}

function favoriteButton(file) {
  const label = file.favorite ? `Remove ${file.filename} from favorites` : `Add ${file.filename} to favorites`;
  return `<button type="button" class="icon-btn fav-btn${file.favorite ? ' is-active' : ''}" data-action="favorite" data-id="${escapeHtml(String(file._id))}" aria-pressed="${Boolean(file.favorite)}" aria-label="${label}" title="${file.favorite ? 'Remove from favorites' : 'Add to favorites'}">${icon('star', 16)}</button>`;
}

function actionButtons(file) {
  const id = String(file._id);
  return `
    ${favoriteButton(file)}
    <button type="button" class="icon-btn" data-action="copy" data-id="${escapeHtml(id)}" aria-label="Copy ${escapeHtml(file.filename)}" title="Copy code">${icon('copy', 16)}</button>
    <a class="icon-btn" href="editfile.html?id=${encodeURIComponent(id)}" aria-label="Edit ${escapeHtml(file.filename)}" title="Edit snippet">${icon('edit', 16)}</a>
    <button type="button" class="icon-btn icon-btn--danger" data-action="delete" data-id="${escapeHtml(id)}" aria-label="Delete ${escapeHtml(file.filename)}" title="Delete snippet">${icon('trash', 16)}</button>`;
}

function tagsPreview(file, limit) {
  const tags = Array.isArray(file.tags) ? file.tags : [];
  if (!tags.length) return '';
  return `<div class="tag-row">${tags.slice(0, limit).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}</div>`;
}

function cardTemplate(file) {
  const lang = getLanguage(file.language);
  const id = String(file._id);
  const hasDescription = Boolean(file.description && file.description.trim());
  const preview = hasDescription
    ? `<p class="snippet-card__desc">${escapeHtml(file.description.trim())}</p>`
    : `<pre class="snippet-card__code"><code>${escapeHtml(codeExcerpt(file.content))}</code></pre>`;
  return `
    <article class="snippet-card" data-id="${escapeHtml(id)}">
      <div class="snippet-card__top">
        ${languageBadge(lang.id)}
        <div class="snippet-card__heading">
          <a class="snippet-card__title" href="viewfile.html?id=${encodeURIComponent(id)}" title="${escapeHtml(file.filename)}">${escapeHtml(file.filename)}</a>
          <div class="snippet-card__meta">${escapeHtml(lang.name)}</div>
        </div>
        ${favoriteButton(file)}
      </div>
      ${preview}
      ${tagsPreview(file, 3)}
      <div class="snippet-card__footer">
        <span class="snippet-card__time" title="${escapeHtml(updatedTitle(file))}">${icon('clock', 13)}<span>Updated ${escapeHtml(timeAgo(file.updatedAt || file.createdAt))}</span></span>
        <div class="snippet-card__actions">
          <button type="button" class="icon-btn" data-action="copy" data-id="${escapeHtml(id)}" aria-label="Copy ${escapeHtml(file.filename)}" title="Copy code">${icon('copy', 16)}</button>
          <a class="icon-btn" href="editfile.html?id=${encodeURIComponent(id)}" aria-label="Edit ${escapeHtml(file.filename)}" title="Edit snippet">${icon('edit', 16)}</a>
          <button type="button" class="icon-btn icon-btn--danger" data-action="delete" data-id="${escapeHtml(id)}" aria-label="Delete ${escapeHtml(file.filename)}" title="Delete snippet">${icon('trash', 16)}</button>
        </div>
      </div>
    </article>`;
}

function rowTemplate(file) {
  const lang = getLanguage(file.language);
  const id = String(file._id);
  const tags = Array.isArray(file.tags) ? file.tags : [];
  const description = file.description && file.description.trim()
    ? file.description.trim()
    : codeExcerpt(file.content).replace(/\s+/g, ' ').trim();
  return `
    <article class="snippet-row" data-id="${escapeHtml(id)}">
      ${languageBadge(lang.id, { size: 'sm' })}
      <div class="snippet-row__main">
        <div class="snippet-row__titleline">
          <a class="snippet-row__title" href="viewfile.html?id=${encodeURIComponent(id)}" title="${escapeHtml(file.filename)}">${escapeHtml(file.filename)}</a>
          <span class="snippet-row__lang">${escapeHtml(lang.name)}</span>
        </div>
        <p class="snippet-row__desc">${escapeHtml(description)}</p>
        <div class="snippet-row__meta">
          <span title="${escapeHtml(updatedTitle(file))}">${icon('clock', 12)}Updated ${escapeHtml(timeAgo(file.updatedAt || file.createdAt))}</span>
          ${tags.slice(0, 2).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}
        </div>
      </div>
      <div class="snippet-row__actions">${actionButtons(file)}</div>
    </article>`;
}

function skeletonTemplate() {
  const cards = Array.from({ length: 6 }, () => `
    <div class="snippet-card skeleton-card" aria-hidden="true">
      <div class="snippet-card__top">
        <span class="skeleton skeleton--badge"></span>
        <div class="snippet-card__heading">
          <div class="skeleton skeleton--title"></div>
          <div class="skeleton skeleton--sub"></div>
        </div>
        <span class="skeleton skeleton--icon"></span>
      </div>
      <div class="skeleton-card__lines">
        <div class="skeleton skeleton--desc"></div>
        <div class="skeleton skeleton--desc skeleton--desc-short"></div>
      </div>
      <div class="skeleton-card__footer">
        <span class="skeleton skeleton--line" style="width:76px;height:9px"></span>
        <span class="skeleton skeleton--pill"></span>
      </div>
    </div>`).join('');
  const rows = Array.from({ length: 6 }, () => `
    <div class="snippet-row" aria-hidden="true">
      <span class="skeleton skeleton--badge"></span>
      <div class="snippet-row__main">
        <div class="skeleton skeleton--title" style="width:32%"></div>
        <div class="skeleton skeleton--desc" style="width:64%"></div>
      </div>
      <span class="skeleton skeleton--pill" style="width:112px;height:30px"></span>
    </div>`).join('');
  return `<span class="sr-only" role="status">Loading snippets…</span>${state.layout === 'list' ? `<div class="snippet-list">${rows}</div>` : `<div class="snippet-grid">${cards}</div>`}`;
}

function emptyState({ iconName = 'fileCode', title, text, actions = '', variant = '' }) {
  return `
    <div class="empty-state${variant ? ` empty-state--${variant}` : ''}">
      <div class="empty-state__icon">${icon(iconName, 24)}</div>
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(text)}</p>
      ${actions ? `<div class="empty-state__actions">${actions}</div>` : ''}
    </div>`;
}

// ===== Library rendering =====
function renderChips(inView) {
  const box = chipsEl();
  if (!box) return;
  const counts = languageCounts(inView);
  if (state.language !== 'all' && !counts.has(state.language)) {
    state.language = 'all';
    syncUrl();
  }
  if (!inView.length) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }
  box.hidden = false;
  const allActive = state.language === 'all';
  const chips = [
    `<button type="button" class="chip${allActive ? ' is-active' : ''}" data-language="all" aria-pressed="${allActive}"><span>All</span><span class="chip__count">${inView.length}</span></button>`
  ];
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1] || getLanguage(a[0]).name.localeCompare(getLanguage(b[0]).name));
  for (const [id, count] of sorted) {
    const lang = getLanguage(id);
    const active = state.language === id;
    chips.push(`<button type="button" class="chip${active ? ' is-active' : ''}" data-language="${escapeHtml(id)}" aria-pressed="${active}"><span class="lang-dot" style="--lang:${lang.color}"></span><span>${escapeHtml(lang.name)}</span><span class="chip__count">${count}</span></button>`);
  }
  box.innerHTML = chips.join('');
}

function getFiltered() {
  const inView = inViewFiles();
  const terms = queryTerms();
  let searched = inView;
  if (terms.length) {
    searched = inView.filter((file) => {
      const haystack = state.index.get(String(file._id)) || '';
      return terms.every((term) => haystack.includes(term));
    });
  }
  const counts = languageCounts(inView);
  let language = state.language;
  if (language !== 'all' && !counts.has(language)) language = 'all';
  const filtered = searched.filter((file) => language === 'all' || getLanguage(file.language).id === language);
  filtered.sort(compareFiles(state.sort));
  return { inView, filtered, hasFilters: terms.length > 0 || language !== 'all' };
}

function renderLibrary() {
  const countEl = main.querySelector('[data-results-count]');
  const clearBtn = main.querySelector('[data-clear-filters]');
  const results = resultsEl();
  const chips = chipsEl();
  if (!results || !countEl) return;

  if (state.loading) {
    if (chips) chips.hidden = true;
    clearBtn.hidden = true;
    countEl.textContent = 'Loading snippets…';
    results.innerHTML = skeletonTemplate();
    return;
  }

  if (state.error) {
    if (chips) chips.hidden = true;
    clearBtn.hidden = true;
    countEl.textContent = 'Snippets unavailable';
    results.innerHTML = emptyState({
      variant: 'error',
      iconName: 'alertTriangle',
      title: "Couldn't load your snippets",
      text: state.error,
      actions: `<button type="button" class="btn btn-primary" data-action="retry">${icon('refresh', 16)}<span>Try again</span></button>`
    });
    return;
  }

  const inView = inViewFiles();
  renderChips(inView);
  const { filtered, hasFilters } = getFiltered();

  clearBtn.hidden = !hasFilters;
  const noun = inView.length === 1 ? 'snippet' : 'snippets';
  const viewNoun = state.view === 'favorites' ? 'favorite ' : '';
  countEl.innerHTML = hasFilters
    ? `Showing <strong>${filtered.length}</strong> of ${inView.length} ${viewNoun}${noun}`
    : `<strong>${inView.length}</strong> ${viewNoun}${noun}${state.view === 'favorites' ? '' : ' in your vault'}`;

  if (!state.files.length) {
    results.innerHTML = emptyState({
      iconName: 'fileCode',
      title: 'Your vault is empty',
      text: 'Save your first snippet and it will show up here — ready to search, copy, and edit whenever you need it.',
      actions: `<a class="btn btn-primary" href="newfile.html">${icon('plus', 16)}<span>Create your first snippet</span></a>`
    });
    return;
  }

  if (!filtered.length) {
    if (hasFilters) {
      const activeLang = state.language !== 'all' ? ` in ${getLanguage(state.language).name}` : '';
      const queryText = state.query.trim() ? ` matching “${state.query.trim()}”` : '';
      results.innerHTML = emptyState({
        iconName: 'search',
        title: 'No snippets match your filters',
        text: `Nothing found${queryText}${activeLang}${state.view === 'favorites' ? ' in your favorites' : ''}. Try a different search term or clear the active filters.`,
        actions: `<button type="button" class="btn btn-secondary" data-action="clear-filters">${icon('x', 15)}<span>Clear filters</span></button>`
      });
    } else if (state.view === 'favorites') {
      results.innerHTML = emptyState({
        iconName: 'star',
        title: 'No favorites yet',
        text: "Star the snippets you reach for most and they'll be one click away here.",
        actions: `<a class="btn btn-secondary" href="dashboard.html?view=all">${icon('fileCode', 16)}<span>Browse all snippets</span></a>`
      });
    } else {
      results.innerHTML = emptyState({
        iconName: 'fileCode',
        title: 'Nothing here yet',
        text: 'Save your first snippet and it will show up here.'
      });
    }
    return;
  }

  if (state.layout === 'list') {
    results.innerHTML = `<div class="snippet-list">${filtered.map(rowTemplate).join('')}</div>`;
  } else {
    results.innerHTML = `<div class="snippet-grid">${filtered.map(cardTemplate).join('')}</div>`;
  }
}

function clearFilters({ focusSearch = true } = {}) {
  state.query = '';
  state.language = 'all';
  syncSearchChrome();
  syncUrl();
  renderLibrary();
  if (focusSearch) searchInput()?.focus();
}

function focusResultsFallback() {
  const results = resultsEl();
  if (!results) return;
  const target = results.querySelector('.snippet-card__title, .snippet-row__title, .empty-state .btn, [data-action="clear-filters"], [data-action="retry"]');
  if (target) target.focus({ preventScroll: true });
}

// ===== Data =====
async function loadFiles() {
  state.loading = true;
  state.error = '';
  renderStats();
  renderLibrary();
  try {
    const files = await apiRequest('/api/files');
    state.files = Array.isArray(files) ? files : [];
    buildIndex();
    app.setSidebarData(state.files);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return;
    state.error = err instanceof Error ? err.message : "We couldn't load your snippets. Please try again.";
    app.setSidebarUnavailable();
  } finally {
    state.loading = false;
    renderStats();
    renderLibrary();
    syncUrl();
  }
}

function updateFavoriteButtons(id, favorite, filename) {
  const buttons = resultsEl()?.querySelectorAll(`[data-action="favorite"][data-id="${CSS.escape(id)}"]`) || [];
  buttons.forEach((btn) => {
    btn.classList.toggle('is-active', favorite);
    btn.setAttribute('aria-pressed', String(favorite));
    btn.setAttribute('aria-label', favorite ? `Remove ${filename} from favorites` : `Add ${filename} to favorites`);
    btn.title = favorite ? 'Remove from favorites' : 'Add to favorites';
  });
}

async function toggleFavorite(id, button) {
  const file = state.files.find((item) => String(item._id) === id);
  if (!file || state.pendingFavorites.has(id)) return;
  const next = !file.favorite;
  const favoritesView = state.view === 'favorites';
  state.pendingFavorites.add(id);
  file.favorite = next;

  if (favoritesView) {
    renderStats();
    renderLibrary();
    focusResultsFallback();
  } else {
    updateFavoriteButtons(id, next, file.filename);
    button.classList.add('is-popping');
    setTimeout(() => button.classList.remove('is-popping'), 360);
    renderStats();
  }
  app.setSidebarData(state.files);

  try {
    await apiRequest(`/api/files/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: { favorite: next }
    });
    showToast(next ? 'Added to favorites' : 'Removed from favorites', { type: 'success' });
  } catch (err) {
    if (!(err instanceof ApiError && err.status === 401)) {
      file.favorite = !next;
      renderStats();
      app.setSidebarData(state.files);
      if (favoritesView) {
        renderLibrary();
        focusResultsFallback();
      } else {
        updateFavoriteButtons(id, !next, file.filename);
      }
      showToast(err instanceof Error ? err.message : "Couldn't update favorite. Please try again.", { type: 'error' });
    }
  } finally {
    state.pendingFavorites.delete(id);
  }
}

async function removeSnippet(id, button) {
  const file = state.files.find((item) => String(item._id) === id);
  if (!file || state.pendingDeletes.has(id)) return;
  const ok = await confirmDialog({
    title: 'Delete this snippet?',
    message: `“${file.filename}” will be permanently deleted. This can’t be undone.`,
    confirmLabel: 'Delete snippet',
    cancelLabel: 'Keep it',
    danger: true
  });
  if (!ok) {
    button.focus({ preventScroll: true });
    return;
  }
  state.pendingDeletes.add(id);
  button.disabled = true;
  try {
    await apiRequest(`/api/files/${encodeURIComponent(id)}`, { method: 'DELETE' });
    state.files = state.files.filter((item) => String(item._id) !== id);
    state.index.delete(id);
    app.setSidebarData(state.files);
    renderStats();
    renderLibrary();
    syncUrl();
    showToast(`Deleted ${file.filename}`, { type: 'success' });
    focusResultsFallback();
  } catch (err) {
    if (!(err instanceof ApiError && err.status === 401)) {
      button.disabled = false;
      showToast(err instanceof Error ? err.message : "Couldn't delete the snippet. Please try again.", { type: 'error' });
    }
  } finally {
    state.pendingDeletes.delete(id);
  }
}

// ===== Events =====
function bindEvents() {
  const input = searchInput();
  const clearSearch = main.querySelector('[data-search-clear]');
  const sortSelect = main.querySelector('[data-sort]');
  const clearFiltersBtn = main.querySelector('[data-clear-filters]');

  input.addEventListener('input', () => {
    state.query = input.value;
    syncSearchChrome();
    syncUrl();
    renderLibrary();
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (input.value) {
        event.preventDefault();
        state.query = '';
        syncSearchChrome();
        syncUrl();
        renderLibrary();
      } else {
        input.blur();
      }
    }
  });

  clearSearch.addEventListener('click', () => {
    state.query = '';
    syncSearchChrome();
    syncUrl();
    renderLibrary();
    input.focus();
  });

  sortSelect.addEventListener('change', () => {
    state.sort = SORTS.has(sortSelect.value) ? sortSelect.value : 'updated';
    writePref('cv_sort', state.sort);
    syncSortControl();
    renderLibrary();
  });

  main.querySelectorAll('[data-layout]').forEach((button) => {
    button.addEventListener('click', () => {
      if (!LAYOUTS.has(button.dataset.layout)) return;
      state.layout = button.dataset.layout;
      writePref('cv_layout', state.layout);
      syncLayoutButtons();
      renderLibrary();
    });
  });

  chipsEl().addEventListener('click', (event) => {
    const chip = event.target.closest('[data-language]');
    if (!chip) return;
    state.language = chip.dataset.language;
    syncUrl();
    renderLibrary();
    chipsEl().querySelector(`[data-language="${CSS.escape(state.language)}"]`)?.focus();
  });

  clearFiltersBtn.addEventListener('click', () => clearFilters());

  resultsEl().addEventListener('click', async (event) => {
    const trigger = event.target.closest('[data-action]');
    if (!trigger) return;
    const action = trigger.dataset.action;
    if (action === 'retry') {
      loadFiles();
      return;
    }
    if (action === 'clear-filters') {
      clearFilters();
      return;
    }
    const id = trigger.dataset.id;
    const file = state.files.find((item) => String(item._id) === id);
    if (!file) return;

    if (action === 'favorite') {
      toggleFavorite(id, trigger);
    } else if (action === 'copy') {
      await copyWithToast(file.content, { successMessage: `Copied ${file.filename} to clipboard` });
    } else if (action === 'delete') {
      removeSnippet(id, trigger);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    const target = event.target;
    const tag = target && target.tagName ? target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || (target && target.isContentEditable)) return;
    event.preventDefault();
    input.focus();
    input.select();
  });
}

// ===== Boot =====
pageShell();
syncSearchChrome();
syncLayoutButtons();
syncSortControl();
bindEvents();
loadFiles();
