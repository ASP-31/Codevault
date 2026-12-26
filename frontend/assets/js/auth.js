import {
  initTheme,
  icon,
  brandHtml,
  apiRequest,
  ApiError,
  showToast,
  setFlash,
  consumeFlash,
  bindPasswordToggles,
  setFieldError,
  clearFormErrors,
  setButtonLoading,
  updatePasswordStrength,
  isValidNextPath
} from './core.js';
import { highlightCode } from './highlight.js';

const YEAR = 2026;
const PREFILL_KEY = 'cv_prefill_username';

const PREVIEW_SOURCE = [
  'type Snippet = {',
  '  title: string;',
  "  language: 'typescript' | 'python' | 'go';",
  '  tags: string[];',
  '};',
  '',
  'export async function findSnippet(query: string) {',
  '  const results = await vault.search(query);',
  '  return results.filter((item) => item.favorite);',
  '}'
].join('\n');

function previewTemplate() {
  const lines = PREVIEW_SOURCE.split('\n');
  const highlighted = highlightCode(PREVIEW_SOURCE, 'typescript');
  const numbers = lines.map((_, index) => `<span>${index + 1}</span>`).join('');
  return `
    <div class="preview-wrap" aria-hidden="true">
      <div class="auth__preview">
        <div class="preview__bar">
          <span class="preview__dots"><span></span><span></span><span></span></span>
          <span class="preview__file">${icon('fileCode', 14)}rate-limit.ts</span>
          <span class="preview__lang">TypeScript</span>
        </div>
        <div class="preview__body">
          <div class="preview__gutter">${numbers}</div>
          <pre class="preview__code"><code>${highlighted}</code></pre>
        </div>
        <div class="preview__foot">
          <span>${icon('shield', 13)}Private to your account</span>
          <span>${lines.length} lines</span>
        </div>
      </div>
      <span class="preview__chip preview__chip--fav">${icon('star', 14)}Favorites</span>
      <span class="preview__chip preview__chip--copy">${icon('check', 14)}Copied</span>
    </div>`;
}

function visualTemplate() {
  return `
    <section class="auth__visual" aria-label="About CodeVault">
      <div class="auth__visual-inner">
        <div class="auth__visual-top">
          ${brandHtml({ href: 'index.html', size: 32 })}
          <button class="icon-btn" type="button" data-theme-toggle aria-label="Toggle theme"></button>
        </div>
        <div class="auth__hero">
          <span class="eyebrow">Developer knowledge vault</span>
          <h1 class="auth__headline">Your code.<br>Your knowledge.<br><span>One searchable vault.</span></h1>
          <p class="auth__sub">Save, organize, and retrieve your most useful code snippets from anywhere.</p>
          <ul class="auth__points">
            <li>${icon('sparkles', 15)}Syntax highlighting built in</li>
            <li>${icon('search', 15)}Search code, titles &amp; tags</li>
            <li>${icon('copy', 15)}Copy or edit in one click</li>
          </ul>
          ${previewTemplate()}
        </div>
      </div>
    </section>`;
}

function mobileTopTemplate() {
  return `
    <div class="auth__mobile-top">
      <div class="auth__mobile-bar">
        ${brandHtml({ href: 'index.html', size: 30 })}
        <button class="icon-btn" type="button" data-theme-toggle aria-label="Toggle theme"></button>
      </div>
      <div class="auth__mobile-hero">
        <h1 class="auth__title">Your code. Your knowledge. <span style="color:var(--accent-text)">One searchable vault.</span></h1>
        <p class="auth__lead">Save, organize, and retrieve your most useful code snippets from anywhere.</p>
      </div>
    </div>`;
}

function pageTemplate(card) {
  return `
    <div class="auth">
      ${visualTemplate()}
      <section class="auth__panel">
        <div class="auth__panel-inner">
          ${mobileTopTemplate()}
          <div class="auth__card">${card}</div>
          <p class="auth__copyright">© ${YEAR} CodeVault · Your snippets stay yours.</p>
        </div>
      </section>
    </div>`;
}

function alertTemplate() {
  return `<div class="form-alert form-alert--error" role="alert" data-form-alert hidden>${icon('alertCircle', 17)}<span data-form-alert-text></span></div>`;
}

function showAlert(el, message, type = 'error') {
  if (!el) return;
  if (!message) {
    el.hidden = true;
    return;
  }
  el.className = `form-alert form-alert--${type}`;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  const iconName = type === 'success' ? 'checkCircle' : type === 'info' ? 'info' : 'alertCircle';
  el.innerHTML = `${icon(iconName, 17)}<span data-form-alert-text></span>`;
  el.querySelector('[data-form-alert-text]').textContent = message;
  el.hidden = false;
}

function clearErrorOnInput(form) {
  form.addEventListener('input', (event) => {
    const input = event.target.closest('input, textarea');
    if (input && input.getAttribute('aria-invalid') === 'true') setFieldError(input, '');
  });
}

function getNext() {
  const raw = new URLSearchParams(location.search).get('next');
  if (isValidNextPath(raw) && !/^\/?index\.html(?:[?#]|$)/.test(raw)) return raw;
  return 'dashboard.html';
}

function withNext(href, next) {
  if (!next || next === 'dashboard.html') return href;
  return `${href}?next=${encodeURIComponent(next)}`;
}

function safeNavigate(next) {
  location.replace(isValidNextPath(next) && !/^\/?index\.html(?:[?#]|$)/.test(next) ? next : 'dashboard.html');
}

function checkAlreadySignedIn(next) {
  apiRequest('/api/me', { redirectOn401: false })
    .then(() => {
      safeNavigate(next);
      return true;
    })
    .catch(() => false);
}

// ===== Login =====
function loginTemplate(next) {
  const registerHref = withNext('register.html', next);
  return pageTemplate(`
    <div class="auth__form-head">
      <span class="eyebrow">Welcome back</span>
      <h2 class="auth__title">Sign in to your vault</h2>
      <p class="auth__lead">Pick up where you left off. Your snippets are right where you saved them.</p>
    </div>
    ${alertTemplate()}
    <form class="auth-form" id="login-form" novalidate>
      <div class="field">
        <label class="field__label" for="login-username">Username</label>
        <div class="input-wrap input-wrap--icon">
          <span class="input-wrap__icon">${icon('user', 18)}</span>
          <input class="input" id="login-username" name="username" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="your-username" maxlength="32" required aria-describedby="login-username-error">
        </div>
        <p class="field__error" id="login-username-error" data-field-error hidden></p>
      </div>
      <div class="field">
        <div class="field__label-row">
          <label class="field__label" for="login-password">Password</label>
          <a class="text-link" href="reset-password.html" style="font-size:0.77rem">Forgot password?</a>
        </div>
        <div class="input-wrap input-wrap--action">
          <input class="input" id="login-password" name="password" type="password" autocomplete="current-password" placeholder="Enter your password" maxlength="128" required aria-describedby="login-password-error">
          <button type="button" class="input-action" data-password-toggle aria-controls="login-password" aria-label="Show password" aria-pressed="false">${icon('eye', 18)}</button>
        </div>
        <p class="field__error" id="login-password-error" data-field-error hidden></p>
      </div>
      <button class="btn btn-primary btn-lg" type="submit" id="login-submit"><span>Sign in</span>${icon('arrowRight', 17)}</button>
    </form>
    <p class="auth__switch">New to CodeVault? <a class="text-link" href="${registerHref}">Create an account</a></p>
    <p class="auth__foot">${icon('lock', 14)}<span>Your vault is private to your account.</span></p>
  `);
}

function mountLogin(root, next) {
  const params = new URLSearchParams(location.search);
  root.innerHTML = loginTemplate(next);
  initTheme();
  bindPasswordToggles(root);

  const form = root.querySelector('#login-form');
  const alertEl = form.previousElementSibling;
  const username = form.querySelector('#login-username');
  const password = form.querySelector('#login-password');
  const submit = form.querySelector('#login-submit');

  try {
    const prefill = sessionStorage.getItem(PREFILL_KEY);
    if (prefill) {
      sessionStorage.removeItem(PREFILL_KEY);
      username.value = prefill.slice(0, 32);
    }
  } catch { /* storage can be unavailable */ }

  const flash = consumeFlash();
  if (flash) showToast(flash.message, { type: flash.type || 'success' });
  if (params.get('reason') === 'session') {
    showAlert(alertEl, 'Your session ended. Sign in again to continue.', 'info');
  }

  clearErrorOnInput(form);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFormErrors(form);
    showAlert(alertEl, '');

    const nameValue = username.value.trim();
    const passValue = password.value;
    let firstInvalid = null;

    if (!nameValue) {
      setFieldError(username, 'Enter your username.');
      firstInvalid = firstInvalid || username;
    } else if (nameValue.length < 3) {
      setFieldError(username, 'Usernames are at least 3 characters.');
      firstInvalid = firstInvalid || username;
    }
    if (!passValue) {
      setFieldError(password, 'Enter your password.');
      firstInvalid = firstInvalid || password;
    }
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    setButtonLoading(submit, true, 'Signing in…');
    try {
      await apiRequest('/api/login', {
        method: 'POST',
        body: { username: nameValue, password: passValue },
        redirectOn401: false
      });
      safeNavigate(next);
    } catch (err) {
      setButtonLoading(submit, false);
      if (err instanceof ApiError && err.status === 401) {
        showAlert(alertEl, "That username and password don't match. Check them and try again.");
        password.focus();
        password.select();
      } else if (err instanceof ApiError && err.status === 400) {
        showAlert(alertEl, err.message || 'Enter your username and password.');
      } else {
        showAlert(alertEl, err instanceof Error ? err.message : 'Sign in failed. Please try again.');
      }
    }
  });

  checkAlreadySignedIn(next);
}

// ===== Register =====
function registerTemplate(next) {
  const loginHref = withNext('index.html', next);
  return pageTemplate(`
    <div class="auth__form-head">
      <span class="eyebrow">Create your vault</span>
      <h2 class="auth__title">Start saving code worth keeping</h2>
      <p class="auth__lead">Set up a private workspace for the snippets you reach for again and again.</p>
    </div>
    ${alertTemplate()}
    <form class="auth-form" id="register-form" novalidate>
      <div class="field">
        <div class="field__label-row">
          <label class="field__label" for="register-username">Username</label>
          <span class="field__optional">3–32 characters</span>
        </div>
        <div class="input-wrap input-wrap--icon">
          <span class="input-wrap__icon">${icon('user', 18)}</span>
          <input class="input" id="register-username" name="username" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="e.g. alex.chen" maxlength="32" required aria-describedby="register-username-hint register-username-error">
        </div>
        <p class="field__hint" id="register-username-hint">Letters, numbers, dots, dashes, or underscores.</p>
        <p class="field__error" id="register-username-error" data-field-error hidden></p>
      </div>
      <div class="field">
        <div class="field__label-row">
          <label class="field__label" for="register-password">Password</label>
          <span class="field__optional">8+ characters</span>
        </div>
        <div class="input-wrap input-wrap--action">
          <input class="input" id="register-password" name="password" type="password" autocomplete="new-password" placeholder="Create a strong password" maxlength="128" required aria-describedby="register-password-error">
          <button type="button" class="input-action" data-password-toggle aria-controls="register-password" aria-label="Show password" aria-pressed="false">${icon('eye', 18)}</button>
        </div>
        <div class="strength" data-strength data-score="0">
          <div class="strength__bars" aria-hidden="true"><span class="strength__bar"></span><span class="strength__bar"></span><span class="strength__bar"></span><span class="strength__bar"></span></div>
          <div class="strength__label"><span>Password strength</span><strong data-strength-label>Use at least 8 characters</strong></div>
        </div>
        <p class="field__error" id="register-password-error" data-field-error hidden></p>
      </div>
      <div class="field">
        <label class="field__label" for="register-confirm">Confirm password</label>
        <div class="input-wrap input-wrap--action">
          <input class="input" id="register-confirm" name="confirmPassword" type="password" autocomplete="new-password" placeholder="Re-enter your password" maxlength="128" required aria-describedby="register-confirm-error">
          <button type="button" class="input-action" data-password-toggle aria-controls="register-confirm" aria-label="Show password" aria-pressed="false">${icon('eye', 18)}</button>
        </div>
        <p class="field__error" id="register-confirm-error" data-field-error hidden></p>
      </div>
      <button class="btn btn-primary btn-lg" type="submit" id="register-submit"><span>Create account</span>${icon('arrowRight', 17)}</button>
    </form>
    <p class="auth__switch">Already have an account? <a class="text-link" href="${loginHref}">Sign in</a></p>
    <p class="auth__foot">${icon('shield', 14)}<span>No credit card, no tracking scripts — just your vault.</span></p>
  `);
}

function mountRegister(root, next) {
  root.innerHTML = registerTemplate(next);
  initTheme();
  bindPasswordToggles(root);

  const form = root.querySelector('#register-form');
  const alertEl = form.previousElementSibling;
  const username = form.querySelector('#register-username');
  const password = form.querySelector('#register-password');
  const confirm = form.querySelector('#register-confirm');
  const submit = form.querySelector('#register-submit');
  const strength = form.querySelector('[data-strength]');
  const USERNAME_RE = /^[A-Za-z0-9._-]{3,32}$/;

  clearErrorOnInput(form);
  password.addEventListener('input', () => {
    updatePasswordStrength(strength, password.value);
    if (confirm.value && confirm.getAttribute('aria-invalid') === 'true') {
      setFieldError(confirm, confirm.value === password.value ? '' : 'Passwords do not match.');
    }
  });
  confirm.addEventListener('input', () => {
    if (confirm.getAttribute('aria-invalid') === 'true') {
      setFieldError(confirm, confirm.value === password.value ? '' : 'Passwords do not match.');
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFormErrors(form);
    showAlert(alertEl, '');

    const nameValue = username.value.trim();
    const passValue = password.value;
    const confirmValue = confirm.value;
    let firstInvalid = null;

    if (!nameValue) {
      setFieldError(username, 'Choose a username.');
      firstInvalid = firstInvalid || username;
    } else if (!USERNAME_RE.test(nameValue)) {
      setFieldError(username, 'Use 3–32 letters, numbers, dots, dashes, or underscores.');
      firstInvalid = firstInvalid || username;
    }
    if (!passValue) {
      setFieldError(password, 'Choose a password.');
      firstInvalid = firstInvalid || password;
    } else if (passValue.length < 8) {
      setFieldError(password, 'Use at least 8 characters.');
      firstInvalid = firstInvalid || password;
    }
    if (!confirmValue) {
      setFieldError(confirm, 'Re-enter your password.');
      firstInvalid = firstInvalid || confirm;
    } else if (confirmValue !== passValue) {
      setFieldError(confirm, 'Passwords do not match.');
      firstInvalid = firstInvalid || confirm;
    }
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    setButtonLoading(submit, true, 'Creating account…');
    try {
      await apiRequest('/api/register', {
        method: 'POST',
        body: { username: nameValue, password: passValue },
        redirectOn401: false
      });
      try { sessionStorage.setItem(PREFILL_KEY, nameValue); } catch { /* ignore */ }
      setFlash('Account created. Sign in to open your vault.', 'success');
      location.replace(withNext('index.html', next));
    } catch (err) {
      setButtonLoading(submit, false);
      const message = err instanceof Error ? err.message : 'Registration failed. Please try again.';
      if (/username already exists/i.test(message)) {
        setFieldError(username, 'That username is already taken. Try another.');
        username.focus();
        username.select();
      } else if (/username/i.test(message)) {
        setFieldError(username, message);
        username.focus();
      } else if (/password/i.test(message) && !/current|incorrect|match/i.test(message)) {
        setFieldError(password, message);
        password.focus();
      } else {
        showAlert(alertEl, message);
      }
    }
  });

  checkAlreadySignedIn(next);
}

// ===== Recovery info =====
function mountReset(root, next) {
  root.innerHTML = pageTemplate(`
    <div class="auth__form-head">
      <span class="eyebrow">Account recovery</span>
      <h2 class="auth__title">Forgot your password?</h2>
      <p class="auth__lead">CodeVault doesn't offer self-service password resets right now.</p>
    </div>
    <div class="auth__recovery">
      <div class="auth__recovery-icon">${icon('key', 22)}</div>
      <div class="form-alert form-alert--info" role="note">
        ${icon('info', 17)}
        <span>There's no verified email recovery channel yet, so passwords can't be safely reset from a signed-out page. We'd rather tell you than pretend to send a reset link.</span>
      </div>
      <ul class="recovery-list">
        <li>${icon('shield', 17)}<span><strong>Still signed in on this browser?</strong> You can change your password from Settings → Security.</span></li>
        <li>${icon('lock', 17)}<span><strong>Signed out?</strong> Make sure you're using the right username and try signing in again. Passwords are case-sensitive.</span></li>
      </ul>
      <div class="auth__recovery-actions">
        <a class="btn btn-primary btn-lg btn-block" href="${withNext('index.html', next)}" data-recovery-primary>${icon('arrowLeft', 17)}<span>Back to sign in</span></a>
        <a class="btn btn-secondary btn-block" href="register.html" hidden data-recovery-settings>${icon('settings', 17)}<span>Open Settings → Security</span></a>
        <a class="text-link" href="register.html" style="text-align:center;font-size:0.82rem" data-recovery-register>Need a different account? Register instead</a>
      </div>
    </div>
  `);
  initTheme();

  const primary = root.querySelector('[data-recovery-primary]');
  const settingsLink = root.querySelector('[data-recovery-settings]');
  const registerLink = root.querySelector('[data-recovery-register]');

  apiRequest('/api/me', { redirectOn401: false })
    .then(() => {
      primary.href = next;
      primary.innerHTML = `${icon('dashboard', 17)}<span>Go to your vault</span>`;
      settingsLink.hidden = false;
      registerLink.hidden = true;
    })
    .catch(() => { /* Signed out or offline: the default sign-in action stays. */ });
}

// ===== Boot =====
const root = document.getElementById('app');
const page = document.body.dataset.page || 'login';
const next = getNext();

if (root) {
  document.body.dataset.authPage = 'true';
  if (page === 'register') mountRegister(root, next);
  else if (page === 'reset') mountReset(root, next);
  else mountLogin(root, next);
}
