import {
  initApp,
  apiRequest,
  ApiError,
  icon,
  escapeHtml,
  getLanguage,
  formatDateTime
} from './core.js';

const app = await initApp({
  active: 'activity',
  crumbs: [
    { label: 'Dashboard', href: 'dashboard.html' },
    { label: 'Activity' }
  ],
  showNew: true,
  loadSidebarData: false
});

const main = app.main;

const state = {
  loading: true,
  error: '',
  files: [],
  events: []
};

main.innerHTML = `
  <header class="page-head">
    <div class="page-head__copy">
      <span class="eyebrow eyebrow--plain page-head__eyebrow">${icon('activity', 14)}<span>History</span></span>
      <h1 class="page-title">Activity</h1>
      <p class="page-sub">A timeline of every snippet you've added and last edited, newest first.</p>
    </div>
  </header>

  <div class="activity-wrap">
    <div class="activity-head">
      <div>
        <h2 class="section-title">Recent activity</h2>
        <p class="section-sub" data-activity-summary>Loading your history…</p>
      </div>
      <a class="section-link" href="dashboard.html?view=all">All snippets${icon('arrowRight', 14)}</a>
    </div>
    <div data-activity aria-live="polite"></div>
    <p class="activity-foot" data-activity-foot hidden>${icon('info', 15)}<span>Activity is built from each snippet's creation and last-updated time, so it always reflects what's actually in your vault.</span></p>
  </div>`;

const activityEl = () => main.querySelector('[data-activity]');
const summaryEl = () => main.querySelector('[data-activity-summary]');
const footEl = () => main.querySelector('[data-activity-foot]');

function skeletonTemplate() {
  const row = `
    <div class="timeline-skeleton__row" aria-hidden="true">
      <span class="skeleton skeleton--badge" style="width:34px;height:34px;border-radius:10px"></span>
      <div class="timeline-skeleton__lines">
        <span class="skeleton skeleton--line" style="width:52%;height:12px"></span>
        <span class="skeleton skeleton--line" style="width:30%;height:9px"></span>
      </div>
    </div>`;
  return `
    <span class="sr-only" role="status">Loading activity…</span>
    <div class="timeline-skeleton" aria-hidden="true">
      <span class="skeleton skeleton--line" style="width:84px;height:10px;margin:14px 0 4px"></span>
      ${row.repeat(3)}
      <span class="skeleton skeleton--line" style="width:64px;height:10px;margin:20px 0 4px"></span>
      ${row.repeat(2)}
    </div>`;
}

function emptyTemplate({ variant = '', iconName = 'activity', title, text, actions = '' }) {
  return `
    <div class="empty-state${variant ? ` empty-state--${variant}` : ''}">
      <div class="empty-state__icon">${icon(iconName, 24)}</div>
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(text)}</p>
      ${actions ? `<div class="empty-state__actions">${actions}</div>` : ''}
    </div>`;
}

function buildEvents(files) {
  const events = [];
  for (const file of files) {
    const created = new Date(file.createdAt);
    const updated = new Date(file.updatedAt || file.createdAt);
    if (!Number.isNaN(created.getTime())) {
      events.push({ type: 'created', at: created, file });
    }
    if (!Number.isNaN(updated.getTime()) && (Number.isNaN(created.getTime()) || updated.getTime() - created.getTime() > 1000)) {
      events.push({ type: 'updated', at: updated, file });
    }
  }
  events.sort((a, b) => b.at.getTime() - a.at.getTime());
  return events;
}

function dayKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function dayLabel(date) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((startOfToday.getTime() - startOfDay.getTime()) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays > 1 && diffDays < 7) return date.toLocaleDateString(undefined, { weekday: 'long' });
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric'
  });
}

function groupEvents(events) {
  const groups = [];
  for (const event of events) {
    const key = dayKey(event.at);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.events.push(event);
    else groups.push({ key, date: event.at, events: [event] });
  }
  return groups;
}

function itemTemplate(event) {
  const { type, at, file } = event;
  const lang = getLanguage(file.language);
  const id = encodeURIComponent(String(file._id));
  const verb = type === 'created' ? 'Created' : 'Updated';
  const time = at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  return `
    <a class="timeline-item" href="viewfile.html?id=${id}" title="${escapeHtml(`${verb} ${file.filename} · ${formatDateTime(at)}`)}">
      <span class="timeline-item__icon timeline-item__icon--${type}" aria-hidden="true">${icon(type === 'created' ? 'plus' : 'edit', 16)}</span>
      <span class="timeline-item__body">
        <span class="timeline-item__text">${verb} <strong>${escapeHtml(file.filename)}</strong></span>
        <span class="timeline-item__meta">
          <span><span class="lang-dot" style="--lang:${lang.color}"></span>${escapeHtml(lang.name)}</span>
          <span>${icon('clock', 12)}${escapeHtml(time)}</span>
        </span>
      </span>
      <span class="timeline-item__arrow" aria-hidden="true">${icon('arrowUpRight', 16)}</span>
    </a>`;
}

function timelineTemplate(events) {
  return groupEvents(events).map((group) => `
    <section class="timeline-day" aria-label="${escapeHtml(dayLabel(group.date))}">
      <h3 class="timeline-day__label">${escapeHtml(dayLabel(group.date))}</h3>
      <div class="timeline-list">${group.events.map(itemTemplate).join('')}</div>
    </section>`).join('');
}

function render() {
  const box = activityEl();
  const summary = summaryEl();
  const foot = footEl();
  if (!box) return;

  if (state.loading) {
    summary.textContent = 'Loading your history…';
    foot.hidden = true;
    box.innerHTML = skeletonTemplate();
    return;
  }

  if (state.error) {
    summary.textContent = 'History unavailable';
    foot.hidden = true;
    box.innerHTML = emptyTemplate({
      variant: 'error',
      iconName: 'alertTriangle',
      title: "Couldn't load activity",
      text: state.error,
      actions: `<button type="button" class="btn btn-primary" data-action="retry">${icon('refresh', 16)}<span>Try again</span></button>`
    });
    return;
  }

  if (!state.events.length) {
    summary.textContent = state.files.length ? 'No timestamped events yet' : 'Nothing to show yet';
    foot.hidden = true;
    box.innerHTML = emptyTemplate({
      iconName: 'activity',
      title: 'No activity yet',
      text: 'Create your first snippet and its creation and edit history will show up here.',
      actions: `<a class="btn btn-primary" href="newfile.html">${icon('plus', 16)}<span>New snippet</span></a>`
    });
    return;
  }

  summary.textContent = `${state.events.length} ${state.events.length === 1 ? 'event' : 'events'} across ${state.files.length} ${state.files.length === 1 ? 'snippet' : 'snippets'}`;
  foot.hidden = false;
  box.innerHTML = timelineTemplate(state.events);
}

async function loadActivity() {
  state.loading = true;
  state.error = '';
  render();
  try {
    const files = await apiRequest('/api/files');
    state.files = Array.isArray(files) ? files : [];
    state.events = buildEvents(state.files);
    app.setSidebarData(state.files);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return;
    state.error = err instanceof Error ? err.message : "We couldn't load your activity. Please try again.";
    app.setSidebarUnavailable();
  } finally {
    state.loading = false;
    render();
  }
}

main.addEventListener('click', (event) => {
  if (event.target.closest('[data-action="retry"]')) loadActivity();
});

loadActivity();
