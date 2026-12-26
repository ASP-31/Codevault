import {
  initApp,
  apiRequest,
  ApiError,
  icon,
  escapeHtml,
  getLanguage,
  languageBadge,
  timeAgo,
  formatDate,
  formatDateTime,
  pluralize,
  showToast,
  setFlash,
  confirmDialog,
  copyWithToast
} from './core.js';
import { highlightCode } from './highlight.js';

const fileId = new URLSearchParams(location.search).get('id');

const app = await initApp({
  active: 'all',
  crumbs: [
    { label: 'All snippets', href: 'dashboard.html?view=all' },
    { label: 'Snippet' }
  ],
  showNew: true,
  loadSidebarData: true
});

const main = app.main;
let file = null;
let pendingFavorite = false;
let pendingDelete = false;

function loadingTemplate() {
  return `
    <div class="viewer-skeleton" role="status" aria-live="polite">
      <span class="sr-only">Loading snippet…</span>
      <div class="viewer-skeleton__title">
        <span class="skeleton skeleton--badge" style="width:42px;height:42px;border-radius:12px"></span>
        <div style="flex:1;min-width:0">
          <div class="skeleton skeleton--line" style="width:min(360px,68%);height:28px"></div>
          <div class="skeleton skeleton--line" style="width:min(260px,48%);height:11px;margin-top:12px"></div>
        </div>
      </div>
      <div class="skeleton skeleton--line" style="width:min(560px,86%);height:12px"></div>
      <div class="skeleton viewer-skeleton__code"></div>
    </div>`;
}

function missingTemplate({ notFound, noId = false, message = '' }) {
  if (noId) {
    return {
      title: 'No snippet selected',
      text: 'Open a snippet from your library to view it here.',
      iconName: 'fileCode',
      variant: '',
      actions: `<a class="btn btn-primary" href="dashboard.html?view=all">${icon('arrowLeft', 16)}<span>Back to all snippets</span></a>`
    };
  }
  if (notFound) {
    return {
      title: 'Snippet not found',
      text: "This snippet doesn't exist or isn't part of your vault. It may have been deleted, or the link could be incomplete.",
      iconName: 'search',
      variant: '',
      actions: `<a class="btn btn-primary" href="dashboard.html?view=all">${icon('arrowLeft', 16)}<span>Back to all snippets</span></a>`
    };
  }
  return {
    title: "Couldn't load this snippet",
    text: message || "We couldn't reach the server. Check your connection and try again.",
    iconName: 'alertTriangle',
    variant: 'error',
    actions: `<button type="button" class="btn btn-primary" data-action="retry">${icon('refresh', 16)}<span>Try again</span></button><a class="btn btn-secondary" href="dashboard.html?view=all">Back to all snippets</a>`
  };
}

function renderMissing(options) {
  const info = missingTemplate(options);
  main.innerHTML = `
    <div class="viewer-back"><a class="back-link" href="dashboard.html?view=all">${icon('arrowLeft', 15)}<span>All snippets</span></a></div>
    <div class="empty-state${info.variant ? ` empty-state--${info.variant}` : ''}">
      <div class="empty-state__icon">${icon(info.iconName, 24)}</div>
      <h1 style="font-size:1.05rem;font-weight:600;letter-spacing:-0.015em">${escapeHtml(info.title)}</h1>
      <p>${escapeHtml(info.text)}</p>
      <div class="empty-state__actions">${info.actions}</div>
    </div>`;
  if (options.notFound || options.noId) document.title = 'Snippet not found — CodeVault';
}

function favoriteLabel() {
  return file.favorite ? `Remove ${file.filename} from favorites` : `Add ${file.filename} to favorites`;
}

function paintFavoriteButton() {
  const btn = main.querySelector('[data-action="favorite"]');
  if (!btn || !file) return;
  btn.classList.toggle('is-active', Boolean(file.favorite));
  btn.setAttribute('aria-pressed', String(Boolean(file.favorite)));
  btn.setAttribute('aria-label', favoriteLabel());
  btn.title = file.favorite ? 'Remove from favorites' : 'Add to favorites';
}

function renderViewer() {
  const lang = getLanguage(file.language);
  const content = String(file.content ?? '');
  const lineCount = content.length ? content.split('\n').length : 1;
  const highlighted = highlightCode(content, file.language);
  let numbers = '';
  for (let i = 1; i <= lineCount; i++) numbers += `${i}${i === lineCount ? '' : '\n'}`;
  const description = typeof file.description === 'string' ? file.description.trim() : '';
  const tags = Array.isArray(file.tags) ? file.tags : [];
  const idAttr = escapeHtml(String(file._id));
  const filename = escapeHtml(file.filename);
  const created = file.createdAt;
  const updated = file.updatedAt || file.createdAt;

  document.title = `${file.filename} — CodeVault`;
  const currentCrumb = app.root.querySelector('.crumb--current');
  if (currentCrumb) {
    currentCrumb.textContent = file.filename;
    currentCrumb.title = file.filename;
  }

  main.innerHTML = `
    <article class="viewer">
      <div class="viewer-head">
        <div class="viewer-head__top">
          <div class="viewer-title-group">
            ${languageBadge(lang.id, { size: 'lg' })}
            <h1 class="viewer-title">${filename}</h1>
          </div>
          <div class="viewer-actions">
            <button type="button" class="icon-btn fav-btn${file.favorite ? ' is-active' : ''}" data-action="favorite" aria-pressed="${Boolean(file.favorite)}" aria-label="${escapeHtml(favoriteLabel())}" title="${file.favorite ? 'Remove from favorites' : 'Add to favorites'}">${icon('star', 18)}</button>
            <button type="button" class="btn btn-secondary" data-action="copy">${icon('copy', 16)}<span>Copy code</span></button>
            <a class="btn btn-secondary" href="editfile.html?id=${encodeURIComponent(String(file._id))}">${icon('edit', 16)}<span>Edit</span></a>
            <button type="button" class="btn btn-danger-ghost" data-action="delete">${icon('trash', 16)}<span>Delete</span></button>
          </div>
        </div>
        ${description ? `<p class="viewer-desc">${escapeHtml(description)}</p>` : ''}
        ${tags.length ? `<div class="tag-row viewer-tags">${tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}</div>` : ''}
        <div class="viewer-meta">
          <span title="${escapeHtml(formatDateTime(created))}">${icon('calendar', 14)}Created ${escapeHtml(formatDate(created))}</span>
          <span title="${escapeHtml(formatDateTime(updated))}">${icon('clock', 14)}Updated ${escapeHtml(timeAgo(updated))}</span>
          <span>${icon('fileCode', 14)}${pluralize(lineCount, 'line')}</span>
          <span>${icon('code', 14)}${escapeHtml(lang.name)}</span>
        </div>
      </div>

      <div class="code-viewer">
        <div class="code-viewer__bar">
          <div class="code-viewer__label">${icon('fileCode', 15)}<span>${filename}</span></div>
          <div class="code-viewer__bar-right">
            <span class="code-viewer__stats">${content.length.toLocaleString()} chars</span>
            <button type="button" class="code-btn" data-action="copy" aria-label="Copy code to clipboard">${icon('copy', 14)}<span>Copy</span></button>
          </div>
        </div>
        <div class="code-viewer__body" tabindex="0" role="region" aria-label="Snippet code, scrollable">
          <pre class="code-viewer__gutter" aria-hidden="true">${numbers}</pre>
          <pre class="code-viewer__pre"><code>${highlighted}</code></pre>
        </div>
        <div class="code-viewer__foot">
          <span>${icon('shield', 12)}Private to your account</span>
          <span>${pluralize(lineCount, 'line')} · ${content.length.toLocaleString()} chars</span>
        </div>
      </div>
    </article>`;
}

async function loadSnippet() {
  if (!fileId) {
    renderMissing({ noId: true });
    return;
  }
  main.innerHTML = loadingTemplate();
  document.title = 'Loading snippet — CodeVault';
  try {
    file = await apiRequest(`/api/files/${encodeURIComponent(fileId)}`);
    renderViewer();
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return;
    renderMissing({
      notFound: err instanceof ApiError && err.status === 404,
      message: err instanceof Error ? err.message : ''
    });
  }
}

async function toggleFavorite() {
  if (!file || pendingFavorite) return;
  pendingFavorite = true;
  const next = !file.favorite;
  file.favorite = next;
  paintFavoriteButton();
  try {
    const result = await apiRequest(`/api/files/${encodeURIComponent(fileId)}`, {
      method: 'PUT',
      body: { favorite: next }
    });
    if (result && result.file) file = { ...file, ...result.file };
    paintFavoriteButton();
    showToast(next ? 'Added to favorites' : 'Removed from favorites', { type: 'success' });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return;
    file.favorite = !next;
    paintFavoriteButton();
    showToast(err instanceof Error ? err.message : "Couldn't update favorite. Please try again.", { type: 'error' });
  } finally {
    pendingFavorite = false;
  }
}

async function deleteSnippet(button) {
  if (!file || pendingDelete) return;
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
  pendingDelete = true;
  button.disabled = true;
  try {
    await apiRequest(`/api/files/${encodeURIComponent(fileId)}`, { method: 'DELETE' });
    setFlash(`Deleted ${file.filename}`, 'success');
    location.href = 'dashboard.html?view=all';
  } catch (err) {
    pendingDelete = false;
    button.disabled = false;
    if (!(err instanceof ApiError && err.status === 401)) {
      showToast(err instanceof Error ? err.message : "Couldn't delete the snippet. Please try again.", { type: 'error' });
    }
  }
}

main.addEventListener('click', async (event) => {
  const trigger = event.target.closest('[data-action]');
  if (!trigger) return;
  const action = trigger.dataset.action;
  if (action === 'retry') {
    loadSnippet();
  } else if (action === 'copy' && file) {
    await copyWithToast(file.content, { successMessage: `Copied ${file.filename} to clipboard` });
  } else if (action === 'favorite') {
    toggleFavorite();
  } else if (action === 'delete') {
    deleteSnippet(trigger);
  }
});

loadSnippet();
