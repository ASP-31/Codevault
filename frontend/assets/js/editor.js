import {
  initApp,
  apiRequest,
  ApiError,
  icon,
  escapeHtml,
  getLanguage,
  pluralize,
  showToast,
  setFlash,
  confirmDialog,
  copyWithToast,
  setFieldError,
  clearFormErrors,
  setButtonLoading
} from './core.js';
import { LANGUAGES, detectLanguage, highlightCode } from './highlight.js';

const isNew = document.body.dataset.page === 'new';
const fileId = new URLSearchParams(location.search).get('id');

const state = {
  file: null,
  filename: '',
  language: 'plaintext',
  description: '',
  tags: [],
  content: '',
  languageTouched: !isNew,
  dirty: false,
  saving: false,
  loading: !isNew
};

const app = await initApp({
  active: 'all',
  crumbs: [
    { label: 'All snippets', href: 'dashboard.html?view=all' },
    { label: isNew ? 'New snippet' : 'Edit snippet' }
  ],
  showNew: false,
  loadSidebarData: true
});

const main = app.main;

// ===== Templates =====
function languageOptions(selected) {
  return LANGUAGES.map((lang) => `<option value="${escapeHtml(lang.id)}"${lang.id === selected ? ' selected' : ''}>${escapeHtml(lang.name)}</option>`).join('');
}

function editorTemplate() {
  return `
    <div class="editor-head">
      <div class="editor-head__copy">
        <a class="back-link editor-head__back" href="${isNew ? 'dashboard.html' : `viewfile.html?id=${encodeURIComponent(fileId || '')}`}">${icon('arrowLeft', 15)}<span>${isNew ? 'Back to dashboard' : 'Back to snippet'}</span></a>
        <div class="editor-head__title-row">
          <h1 class="page-title">${isNew ? 'New snippet' : 'Edit snippet'}</h1>
          <span class="save-state" data-save-state role="status" aria-live="polite">${isNew ? 'Not saved yet' : 'All changes saved'}</span>
        </div>
        <p class="page-sub">${isNew ? 'Capture a piece of code worth keeping. Add a clear title and a few tags so future-you can find it fast.' : 'Update your code or its details. Nothing changes until you save.'}</p>
      </div>
      <div class="editor-head__actions">
        <button type="button" class="btn btn-secondary" data-copy-btn>${icon('copy', 16)}<span>Copy code</span></button>
        <button type="button" class="btn btn-primary" data-save-btn>${icon('save', 16)}<span>${isNew ? 'Save snippet' : 'Save changes'}</span></button>
      </div>
    </div>
    <div data-editor-error></div>
    <div class="editor-layout">
      <div class="editor-main">
        <div class="code-editor">
          <div class="code-editor__bar">
            <div class="code-editor__file">${icon('fileCode', 15)}<span data-file-label>untitled.txt</span></div>
            <div class="code-editor__bar-right"><span class="code-editor__lang-pill" data-lang-pill>Plain text</span></div>
          </div>
          <div class="code-editor__body">
            <div class="code-editor__gutter" aria-hidden="true"><pre class="code-editor__numbers" data-line-numbers>1</pre></div>
            <div class="code-editor__area">
              <pre class="code-editor__pre" aria-hidden="true"><code data-highlight></code></pre>
              <textarea class="code-editor__input" data-code-input spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" placeholder="Paste or type your code here…" aria-label="Snippet code" aria-describedby="code-help"></textarea>
            </div>
          </div>
          <div class="code-editor__foot">
            <span data-position>Ln 1, Col 1</span>
            <span class="code-editor__foot-right"><span class="foot-hint">Spaces: 2</span><span data-size>0 characters</span></span>
          </div>
        </div>
        <div class="code-editor__below">
          <div class="code-editor__tips" id="code-help">
            <span><kbd class="kbd">Tab</kbd> indent</span>
            <span><kbd class="kbd">Ctrl</kbd>/<kbd class="kbd">⌘</kbd> + <kbd class="kbd">S</kbd> save</span>
          </div>
          <span data-lines-label>1 line</span>
        </div>
      </div>

      <aside class="editor-aside" aria-label="Snippet details">
        <div class="meta-panel" data-meta-panel>
          <div class="meta-panel__head">
            <h2 class="meta-panel__title">Snippet details</h2>
          </div>
          <div class="field">
            <div class="field__label-row">
              <label class="field__label" for="meta-title">Title</label>
              <span class="field__optional">Required</span>
            </div>
            <input class="input" id="meta-title" data-title-input type="text" maxlength="120" placeholder="e.g. debounce.ts" autocomplete="off" spellcheck="false" aria-describedby="meta-title-hint meta-title-error">
            <p class="field__hint" id="meta-title-hint">Used as the filename. Add an extension to auto-detect the language.</p>
            <p class="field__error" id="meta-title-error" data-field-error hidden></p>
          </div>
          <div class="field">
            <label class="field__label" for="meta-language">Language</label>
            <div class="select-wrap">
              <select class="input" id="meta-language" data-language-select>${languageOptions(state.language)}</select>
              <span class="select-wrap__chevron">${icon('chevronDown', 16)}</span>
            </div>
            <p class="field__hint">Controls syntax highlighting and library filters.</p>
            <p class="field__error" data-field-error hidden></p>
          </div>
          <div class="field field--full">
            <div class="field__label-row">
              <label class="field__label" for="meta-description">Description</label>
              <span class="field__optional"><span data-desc-count>0</span>/500</span>
            </div>
            <textarea class="input" id="meta-description" data-description-input rows="3" maxlength="500" placeholder="What does this snippet do, and when would you reach for it?" aria-describedby="meta-description-hint"></textarea>
            <p class="field__hint" id="meta-description-hint">Optional. Shown on the snippet page and searched with your code.</p>
            <p class="field__error" data-field-error hidden></p>
          </div>
          <div class="field field--full">
            <div class="field__label-row">
              <label class="field__label" for="meta-tag-input">Tags</label>
              <span class="field__optional"><span data-tag-count>0</span>/8</span>
            </div>
            <div class="tag-editor" data-tag-editor>
              <div data-tag-chips style="display:contents"></div>
              <input class="tag-editor__input" id="meta-tag-input" data-tag-input type="text" maxlength="24" placeholder="Add a tag, press Enter" autocomplete="off" spellcheck="false" aria-describedby="meta-tag-hint">
            </div>
            <p class="field__hint" id="meta-tag-hint">Enter or comma adds a tag. Backspace removes the last one.</p>
            <p class="field__error" data-field-error hidden></p>
          </div>
          <p class="meta-panel__hint">${icon('info', 15)}<span>Your snippet stays private to your account. Nothing is saved until you press ${isNew ? 'Save snippet' : 'Save changes'}.</span></p>
        </div>
      </aside>
    </div>`;
}

function loadingTemplate() {
  return `
    <div class="editor-loading" role="status" aria-live="polite">
      <span class="sr-only">Loading snippet…</span>
      <div class="editor-loading__bar">
        <span class="skeleton skeleton--line" style="width:124px;height:11px"></span>
        <span class="skeleton skeleton--pill" style="width:92px;height:24px"></span>
      </div>
      <span class="skeleton skeleton--line" style="width:min(320px,64%);height:28px"></span>
      <span class="skeleton skeleton--line" style="width:min(520px,88%);height:12px;margin-bottom:8px"></span>
      <div class="editor-loading__grid">
        <div class="skeleton editor-loading__code"></div>
        <div class="editor-loading__panel" aria-hidden="true">
          <span class="skeleton skeleton--line" style="width:112px;height:13px"></span>
          <span class="skeleton skeleton--line" style="width:48px;height:10px"></span>
          <span class="skeleton skeleton--field"></span>
          <span class="skeleton skeleton--line" style="width:64px;height:10px"></span>
          <span class="skeleton skeleton--field"></span>
          <span class="skeleton skeleton--line" style="width:88px;height:10px"></span>
          <span class="skeleton skeleton--area"></span>
        </div>
      </div>
    </div>`;
}

function loadErrorTemplate({ notFound, message = '' }) {
  const title = notFound ? 'Snippet not found' : "Couldn't load this snippet";
  const text = notFound
    ? 'It may have been deleted, or the link is incomplete. Head back to your library to find what you need.'
    : (message || "We couldn't reach the server to load this snippet. Check your connection and try again.");
  const actions = notFound
    ? `<a class="btn btn-primary" href="dashboard.html?view=all">${icon('arrowLeft', 16)}<span>Back to all snippets</span></a>`
    : `<button type="button" class="btn btn-primary" data-retry-load>${icon('refresh', 16)}<span>Try again</span></button><a class="btn btn-secondary" href="dashboard.html?view=all">Back to all snippets</a>`;
  return `
    <div class="viewer-back"><a class="back-link" href="dashboard.html?view=all">${icon('arrowLeft', 15)}<span>All snippets</span></a></div>
    <div class="empty-state${notFound ? '' : ' empty-state--error'}">
      <div class="empty-state__icon">${icon(notFound ? 'search' : 'alertTriangle', 24)}</div>
      <h1 style="font-size:1.05rem;font-weight:600;letter-spacing:-0.015em">${title}</h1>
      <p>${escapeHtml(text)}</p>
      <div class="empty-state__actions">${actions}</div>
    </div>`;
}

// ===== Editor mounting =====
let els = null;
let highlightFrame = 0;
let lastLineCount = -1;

function renderTags() {
  const box = els?.tagChips;
  if (!box) return;
  box.innerHTML = state.tags.map((tag, index) => `
    <span class="tag-editor__chip">
      <span>${escapeHtml(tag)}</span>
      <button type="button" class="tag-editor__remove" data-remove-tag="${index}" aria-label="Remove tag ${escapeHtml(tag)}" title="Remove tag">${icon('x', 12)}</button>
    </span>`).join('');
  const count = els.metaPanel.querySelector('[data-tag-count]');
  if (count) count.textContent = String(state.tags.length);
}

function updateLanguageUi() {
  const lang = getLanguage(state.language);
  if (els.languageSelect) els.languageSelect.value = lang.id;
  if (els.langPill) {
    els.langPill.textContent = lang.name;
    els.langPill.style.setProperty('--lang', lang.color);
  }
  updateFileLabel();
}

function updateFileLabel() {
  if (!els) return;
  const name = state.filename.trim();
  els.fileLabel.textContent = name || 'untitled.txt';
  document.title = `${name || (isNew ? 'New snippet' : 'Edit snippet')} — CodeVault`;
}

function setSaveState(kind) {
  const el = els?.saveState;
  if (!el) return;
  const labels = {
    initial: isNew ? 'Not saved yet' : 'All changes saved',
    dirty: 'Unsaved changes',
    saving: 'Saving…',
    saved: 'Saved',
    error: 'Not saved'
  };
  el.classList.remove('is-dirty', 'is-saved', 'is-error');
  if (kind === 'dirty') el.classList.add('is-dirty');
  else if (kind === 'saved' || (kind === 'initial' && !isNew)) el.classList.add('is-saved');
  else if (kind === 'error') el.classList.add('is-error');
  el.textContent = labels[kind] || labels.initial;
}

function markDirty() {
  state.dirty = true;
  setSaveState('dirty');
}

function updateDescriptionUi() {
  if (!els) return;
  const length = els.descriptionInput.value.length;
  els.descCount.textContent = String(length);
  els.metaPanel.querySelector('[data-desc-count]')?.classList.toggle('is-over', length > 500);
}

function updatePosition() {
  if (!els) return;
  const value = els.textarea.value;
  const pos = els.textarea.selectionStart || 0;
  const before = value.slice(0, pos);
  const lastBreak = before.lastIndexOf('\n');
  const line = before.split('\n').length;
  const col = pos - lastBreak;
  els.position.textContent = `Ln ${line}, Col ${col}`;
}

function syncScroll() {
  if (!els) return;
  const top = els.textarea.scrollTop;
  els.highlightPre.scrollTop = top;
  els.highlightPre.scrollLeft = els.textarea.scrollLeft;
  els.lineNumbers.style.transform = `translateY(${-top}px)`;
}

function paintCode() {
  if (!els) return;
  const value = els.textarea.value;
  els.highlightEl.innerHTML = highlightCode(value, state.language);
  const lineCount = value.length ? value.split('\n').length : 1;
  if (lineCount !== lastLineCount) {
    lastLineCount = lineCount;
    // ponytail: gutter numbers render up to 20k lines; highlighting already stops at 120k chars.
    const gutterLines = Math.min(lineCount, 20000);
    let numbers = '';
    for (let i = 1; i <= gutterLines; i++) numbers += `${i}${i === gutterLines ? '' : '\n'}`;
    els.lineNumbers.textContent = numbers;
  }
  els.linesLabel.textContent = pluralize(lineCount, 'line');
  els.sizeLabel.textContent = `${value.length.toLocaleString()} ${value.length === 1 ? 'character' : 'characters'}`;
  syncScroll();
}

function scheduleCodePaint() {
  if (highlightFrame) return;
  highlightFrame = requestAnimationFrame(() => {
    highlightFrame = 0;
    paintCode();
  });
}

function showEditorError(message) {
  const box = main.querySelector('[data-editor-error]');
  if (!box) return;
  if (!message) {
    box.innerHTML = '';
    return;
  }
  box.innerHTML = `<div class="editor-error" role="alert"><span>${icon('alertCircle', 17)}<span>${escapeHtml(message)}</span></span><button type="button" class="btn btn-sm btn-secondary" data-dismiss-error>Dismiss</button></div>`;
  const dismiss = box.querySelector('[data-dismiss-error]');
  if (dismiss) dismiss.addEventListener('click', () => showEditorError(''));
}

function collectPayload() {
  commitTagInput();
  return {
    filename: els.titleInput.value.trim(),
    content: els.textarea.value,
    language: state.language,
    description: els.descriptionInput.value.trim(),
    tags: [...state.tags]
  };
}

function handleCodeChanged() {
  if (!els) return;
  state.content = els.textarea.value;
  paintCode();
  updatePosition();
  markDirty();
}

function commitTagInput() {
  if (!els) return;
  const input = els.tagInput;
  const raw = input.value;
  if (!raw.trim()) {
    input.value = '';
    return;
  }
  if (raw.includes(',')) {
    const parts = raw.split(',');
    input.value = '';
    parts.forEach((part) => addTag(part));
    return;
  }
  addTag(raw);
}

function addTag(raw) {
  if (!els) return;
  const tag = String(raw || '').trim().replace(/^#+/, '').replace(/\s+/g, ' ').slice(0, 24);
  if (!tag) return;
  if (state.tags.length >= 8) {
    els.tagInput.value = '';
    setFieldError(els.tagInput, 'You can add up to 8 tags.');
    return;
  }
  if (state.tags.some((existing) => existing.toLowerCase() === tag.toLowerCase())) {
    els.tagInput.value = '';
    setFieldError(els.tagInput, 'That tag is already added.');
    return;
  }
  state.tags.push(tag);
  els.tagInput.value = '';
  setFieldError(els.tagInput, '');
  renderTags();
  markDirty();
}

function bindEditorEvents() {
  const {
    titleInput, languageSelect, descriptionInput, textarea, tagInput, tagEditor, tagChips,
    copyBtn, saveBtn, metaPanel
  } = els;

  titleInput.addEventListener('input', () => {
    state.filename = titleInput.value;
    if (titleInput.getAttribute('aria-invalid') === 'true') setFieldError(titleInput, '');
    if (!state.languageTouched) {
      const detected = detectLanguage(state.filename);
      if (detected !== state.language) {
        state.language = detected;
        languageSelect.value = detected;
        updateLanguageUi();
        paintCode();
      }
    }
    updateFileLabel();
    markDirty();
  });

  languageSelect.addEventListener('change', () => {
    state.language = getLanguage(languageSelect.value).id;
    state.languageTouched = true;
    updateLanguageUi();
    paintCode();
    markDirty();
  });

  descriptionInput.addEventListener('input', () => {
    state.description = descriptionInput.value;
    if (descriptionInput.getAttribute('aria-invalid') === 'true') {
      const field = descriptionInput.closest('.field');
      setFieldError(descriptionInput, '');
      if (field) field.classList.remove('has-error');
    }
    updateDescriptionUi();
    markDirty();
  });

  tagEditor.addEventListener('click', (event) => {
    if (event.target.closest('[data-remove-tag]')) return;
    tagInput.focus();
  });

  tagChips.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-tag]');
    if (!button) return;
    const index = Number(button.dataset.removeTag);
    if (!Number.isInteger(index) || index < 0 || index >= state.tags.length) return;
    state.tags.splice(index, 1);
    renderTags();
    setFieldError(tagInput, '');
    markDirty();
    tagInput.focus();
  });

  tagInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      commitTagInput();
    } else if (event.key === 'Backspace' && !tagInput.value && state.tags.length) {
      state.tags.pop();
      renderTags();
      markDirty();
    }
  });

  tagInput.addEventListener('input', () => {
    if (tagInput.getAttribute('aria-invalid') === 'true') setFieldError(tagInput, '');
    if (tagInput.value.includes(',')) commitTagInput();
  });

  tagInput.addEventListener('blur', () => {
    if (tagInput.value.trim()) commitTagInput();
  });

  textarea.addEventListener('input', () => {
    if (textarea.getAttribute('aria-invalid') === 'true') {
      textarea.setAttribute('aria-invalid', 'false');
      showEditorError('');
    }
    updatePosition();
    markDirty();
    scheduleCodePaint();
  });
  textarea.addEventListener('scroll', syncScroll, { passive: true });
  textarea.addEventListener('click', updatePosition);
  textarea.addEventListener('keyup', updatePosition);
  textarea.addEventListener('select', updatePosition);
  textarea.addEventListener('keydown', handleCodeKeydown);

  copyBtn.addEventListener('click', async () => {
    if (!textarea.value) {
      showToast('Nothing to copy yet — add some code first.', { type: 'info' });
      return;
    }
    await copyWithToast(textarea.value, { successMessage: 'Copied code to clipboard' });
  });

  saveBtn.addEventListener('click', handleSave);

  metaPanel.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      handleSave();
    }
  });

  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 's') {
      event.preventDefault();
      if (!document.querySelector('dialog[open]')) handleSave();
    }
  });

  document.addEventListener('click', async (event) => {
    if (!state.dirty) return;
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link) return;
    if (link.target === '_blank' || link.hasAttribute('download')) return;
    const href = link.getAttribute('href') || '';
    if (!href || href.startsWith('#') || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(href)) return;
    event.preventDefault();
    const ok = await confirmDialog({
      title: 'Discard unsaved changes?',
      message: "Your latest edits haven't been saved. Leaving now will discard them.",
      confirmLabel: 'Discard changes',
      cancelLabel: 'Keep editing',
      danger: true
    });
    if (ok) {
      state.dirty = false;
      location.href = link.href;
    }
  });

  document.addEventListener('click', async (event) => {
    if (!state.dirty) return;
    const logout = event.target.closest('[data-logout]');
    if (!logout) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const ok = await confirmDialog({
      title: 'Discard unsaved changes?',
      message: "Your latest edits haven't been saved. Signing out now will discard them.",
      confirmLabel: 'Discard & sign out',
      cancelLabel: 'Keep editing',
      danger: true
    });
    if (ok) {
      state.dirty = false;
      logout.click();
    }
  }, true);

  window.addEventListener('beforeunload', (event) => {
    if (!state.dirty) return;
    event.preventDefault();
    event.returnValue = '';
  });
}

function handleCodeKeydown(event) {
  if (event.isComposing || !els) return;
  const ta = els.textarea;
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const value = ta.value;

  if (event.key === 'Tab') {
    event.preventDefault();
    if (event.shiftKey) {
      if (start !== end) return;
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const remove = value.startsWith('  ', lineStart) ? 2 : value[lineStart] === ' ' ? 1 : 0;
      if (!remove) return;
      ta.setRangeText('', lineStart, lineStart + remove, 'end');
      const nextPos = Math.max(lineStart, start - remove);
      ta.setSelectionRange(nextPos, nextPos);
    } else {
      ta.setRangeText('  ', start, end, 'end');
    }
    handleCodeChanged();
    return;
  }

  if (event.key === 'Enter' && !event.shiftKey && start === end) {
    event.preventDefault();
    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    const line = value.slice(lineStart, start);
    const indentMatch = line.match(/^[ \t]*/);
    let indent = indentMatch ? indentMatch[0] : '';
    const trimmed = line.replace(/[ \t]+$/, '');
    if (/[{[(]$/.test(trimmed) || (state.language === 'python' && /:$/.test(trimmed))) indent += '  ';
    ta.setRangeText(`\n${indent}`, start, end, 'end');
    handleCodeChanged();
    return;
  }

  if (event.ctrlKey || event.metaKey || event.altKey) return;

  const pairs = { '{': '}', '[': ']', '(': ')', '"': '"', "'": "'", '`': '`' };
  if (pairs[event.key]) {
    event.preventDefault();
    const open = event.key;
    const close = pairs[open];
    if (start !== end) {
      const selected = value.slice(start, end);
      ta.setRangeText(`${open}${selected}${close}`, start, end, 'end');
      ta.setSelectionRange(start + 1, start + 1 + selected.length);
    } else if (open === close && value[start] === close) {
      ta.setSelectionRange(start + 1, start + 1);
    } else {
      ta.setRangeText(`${open}${close}`, start, end, 'end');
      ta.setSelectionRange(start + 1, start + 1);
    }
    handleCodeChanged();
    return;
  }

  const closers = ['}', ']', ')'];
  if (closers.includes(event.key) && start === end && value[start] === event.key) {
    event.preventDefault();
    ta.setSelectionRange(start + 1, start + 1);
  }
}

function mountEditor() {
  main.innerHTML = editorTemplate();
  els = {
    titleInput: main.querySelector('[data-title-input]'),
    languageSelect: main.querySelector('[data-language-select]'),
    descriptionInput: main.querySelector('[data-description-input]'),
    descCount: main.querySelector('[data-desc-count]'),
    tagEditor: main.querySelector('[data-tag-editor]'),
    tagChips: main.querySelector('[data-tag-chips]'),
    tagInput: main.querySelector('[data-tag-input]'),
    textarea: main.querySelector('[data-code-input]'),
    highlightPre: main.querySelector('.code-editor__pre'),
    highlightEl: main.querySelector('[data-highlight]'),
    lineNumbers: main.querySelector('[data-line-numbers]'),
    position: main.querySelector('[data-position]'),
    sizeLabel: main.querySelector('[data-size]'),
    linesLabel: main.querySelector('[data-lines-label]'),
    fileLabel: main.querySelector('[data-file-label]'),
    langPill: main.querySelector('[data-lang-pill]'),
    saveState: main.querySelector('[data-save-state]'),
    copyBtn: main.querySelector('[data-copy-btn]'),
    saveBtn: main.querySelector('[data-save-btn]'),
    metaPanel: main.querySelector('[data-meta-panel]')
  };

  els.titleInput.value = state.filename;
  els.languageSelect.value = state.language;
  els.descriptionInput.value = state.description;
  els.textarea.value = state.content;

  renderTags();
  updateDescriptionUi();
  updateLanguageUi();
  paintCode();
  updatePosition();
  setSaveState('initial');

  if (!isNew) {
    const currentCrumb = app.root.querySelector('.crumb--current');
    if (currentCrumb) {
      currentCrumb.textContent = state.filename || 'Edit snippet';
      currentCrumb.title = state.filename || '';
    }
  }

  bindEditorEvents();
}

// ===== Saving =====
function currentSnapshot() {
  return JSON.stringify({
    filename: els.titleInput.value.trim(),
    content: els.textarea.value,
    language: state.language,
    description: els.descriptionInput.value.trim(),
    tags: [...state.tags]
  });
}

function mapServerError(message) {
  if (/filename|title/i.test(message)) return 'title';
  if (/description/i.test(message)) return 'description';
  if (/tags?/i.test(message)) return 'tags';
  if (/content|too large|1 mb/i.test(message)) return 'content';
  return 'general';
}

async function handleSave() {
  if (!els || state.saving) return;
  clearFormErrors(els.metaPanel);
  showEditorError('');

  const payload = collectPayload();
  els.textarea.setAttribute('aria-invalid', 'false');
  let firstInvalid = null;

  if (!payload.filename) {
    setFieldError(els.titleInput, 'Add a title for this snippet.');
    firstInvalid = firstInvalid || els.titleInput;
  } else if (payload.filename.length > 120) {
    setFieldError(els.titleInput, 'Keep the title to 120 characters or fewer.');
    firstInvalid = firstInvalid || els.titleInput;
  }
  if (!payload.content.trim()) {
    els.textarea.setAttribute('aria-invalid', 'true');
    showEditorError('Add some code before saving your snippet.');
    firstInvalid = firstInvalid || els.textarea;
  }
  if (payload.description.length > 500) {
    setFieldError(els.descriptionInput, 'Keep the description to 500 characters or fewer.');
    firstInvalid = firstInvalid || els.descriptionInput;
  }
  if (payload.tags.length > 8) {
    setFieldError(els.tagInput, 'You can add up to 8 tags.');
    firstInvalid = firstInvalid || els.tagInput;
  }
  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }

  const snapshot = currentSnapshot();
  state.saving = true;
  setButtonLoading(els.saveBtn, true, 'Saving…');
  setSaveState('saving');

  try {
    if (isNew) {
      const result = await apiRequest('/api/files', { method: 'POST', body: payload });
      const created = result && result.file;
      if (!created || !created._id) throw new Error('The server did not return the saved snippet. Check your library before trying again.');
      state.dirty = false;
      setFlash(`Saved ${created.filename}`, 'success');
      location.href = `viewfile.html?id=${encodeURIComponent(created._id)}`;
      return;
    }

    const result = await apiRequest(`/api/files/${encodeURIComponent(fileId)}`, { method: 'PUT', body: payload });
    state.file = (result && result.file) || state.file;
    if (currentSnapshot() === snapshot) {
      state.dirty = false;
      setSaveState('saved');
    } else {
      state.dirty = true;
      setSaveState('dirty');
    }
    showToast('Changes saved', { type: 'success' });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return;
    const message = err instanceof Error ? err.message : "Couldn't save your snippet. Please try again.";
    const where = mapServerError(message);
    if (where === 'title') {
      setFieldError(els.titleInput, message);
      els.titleInput.focus();
    } else if (where === 'description') {
      setFieldError(els.descriptionInput, message);
      els.descriptionInput.focus();
    } else if (where === 'tags') {
      setFieldError(els.tagInput, message);
      els.tagInput.focus();
    } else if (where === 'content') {
      showEditorError(message);
      els.textarea.focus();
    } else {
      showEditorError(message);
    }
    setSaveState('error');
    showToast(message, { type: 'error', title: "Couldn't save snippet" });
  } finally {
    state.saving = false;
    setButtonLoading(els.saveBtn, false);
  }
}

// ===== Loading =====
async function loadFile() {
  if (!fileId) {
    state.loading = false;
    main.innerHTML = loadErrorTemplate({ notFound: true });
    return;
  }
  state.loading = true;
  main.innerHTML = loadingTemplate();
  try {
    const file = await apiRequest(`/api/files/${encodeURIComponent(fileId)}`);
    state.file = file;
    state.filename = file.filename || '';
    state.language = getLanguage(file.language).id;
    state.languageTouched = true;
    state.description = file.description || '';
    state.tags = Array.isArray(file.tags) ? [...file.tags] : [];
    state.content = file.content || '';
    state.dirty = false;
    state.loading = false;
    mountEditor();
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return;
    state.loading = false;
    const notFound = err instanceof ApiError && err.status === 404;
    main.innerHTML = loadErrorTemplate({ notFound, message: err instanceof Error ? err.message : '' });
    const retry = main.querySelector('[data-retry-load]');
    if (retry) retry.addEventListener('click', loadFile);
  }
}

if (isNew) {
  mountEditor();
} else {
  loadFile();
}
