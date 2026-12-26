import {
  initApp,
  initTheme,
  apiRequest,
  ApiError,
  icon,
  escapeHtml,
  initials,
  showToast,
  redirectToLogin,
  isSessionError,
  bindPasswordToggles,
  setFieldError,
  clearFormErrors,
  setButtonLoading,
  updatePasswordStrength
} from './core.js';

const app = await initApp({
  active: 'settings',
  crumbs: [
    { label: 'Dashboard', href: 'dashboard.html' },
    { label: 'Settings' }
  ],
  showNew: false,
  loadSidebarData: true
});

const main = app.main;

function themeOption(theme, label) {
  return `
    <button type="button" class="theme-option" data-set-theme="${theme}" aria-pressed="false">
      <span class="theme-option__swatch theme-option__swatch--${theme}" aria-hidden="true"></span>
      <span class="theme-option__label">
        <span>${label}</span>
        <span class="theme-option__check">${icon('check', 15)}</span>
      </span>
    </button>`;
}

function passwordField({
  id, label, hint = '', autocomplete, toggleLabel = 'Show password'
}) {
  return `
    <div class="field">
      <label class="field__label" for="${id}">${label}</label>
      <div class="input-wrap input-wrap--action">
        <input class="input" id="${id}" name="${id}" type="password" autocomplete="${autocomplete}" placeholder="${hint || 'Enter password'}" maxlength="128" required aria-describedby="${id}-error">
        <button type="button" class="input-action" data-password-toggle aria-controls="${id}" aria-label="${toggleLabel}" aria-pressed="false">${icon('eye', 18)}</button>
      </div>
      <p class="field__error" id="${id}-error" data-field-error hidden></p>
    </div>`;
}

main.innerHTML = `
  <header class="page-head">
    <div class="page-head__copy">
      <span class="eyebrow eyebrow--plain page-head__eyebrow">${icon('settings', 14)}<span>Account</span></span>
      <h1 class="page-title">Settings</h1>
      <p class="page-sub">Manage your profile, appearance, and the password that protects your vault.</p>
    </div>
  </header>

  <div class="settings-stack">
    <section class="settings-card" aria-labelledby="settings-profile">
      <div class="settings-card__intro">
        <h2 id="settings-profile">${icon('user', 17)}Profile</h2>
        <p>The account you're signed in with on this browser.</p>
      </div>
      <div class="settings-card__body">
        <div class="profile-row">
          <div class="avatar avatar--lg" aria-hidden="true">${escapeHtml(initials(app.username))}</div>
          <div class="profile-row__info">
            <span class="profile-row__name">${escapeHtml(app.username)}</span>
            <span class="profile-row__note">Personal vault · Signed in</span>
          </div>
        </div>
        <div class="settings-note">${icon('info', 15)}<span>Your username is what you use to sign in. Changing usernames isn't supported yet.</span></div>
        <div class="account-row">
          <span class="account-row__text"><strong>Session</strong>Signed in on this browser.</span>
          <button type="button" class="btn btn-secondary btn-sm" data-settings-logout>${icon('logout', 15)}<span>Sign out</span></button>
        </div>
      </div>
    </section>

    <section class="settings-card" aria-labelledby="settings-appearance">
      <div class="settings-card__intro">
        <h2 id="settings-appearance">${icon('palette', 17)}Appearance</h2>
        <p>Choose the theme that feels best for long coding sessions.</p>
      </div>
      <div class="settings-card__body">
        <div class="theme-options" role="group" aria-label="Theme">
          ${themeOption('dark', 'Dark')}
          ${themeOption('light', 'Light')}
        </div>
        <p class="field__hint">Your choice is saved on this browser and applies to every CodeVault page. The code editor stays dark in both themes.</p>
      </div>
    </section>

    <section class="settings-card" aria-labelledby="settings-security">
      <div class="settings-card__intro">
        <h2 id="settings-security">${icon('shield', 17)}Security</h2>
        <p>Change the password for your account. You'll stay signed in on this browser.</p>
      </div>
      <div class="settings-card__body">
        <form class="settings-form" id="password-form" novalidate>
          <div class="form-alert" data-form-alert hidden></div>
          ${passwordField({ id: 'current-password', label: 'Current password', hint: 'Your current password', autocomplete: 'current-password' })}
          ${passwordField({ id: 'new-password', label: 'New password', hint: 'At least 8 characters', autocomplete: 'new-password' })}
          <div class="strength" data-strength data-score="0">
            <div class="strength__bars" aria-hidden="true"><span class="strength__bar"></span><span class="strength__bar"></span><span class="strength__bar"></span><span class="strength__bar"></span></div>
            <div class="strength__label"><span>Password strength</span><strong data-strength-label>Use at least 8 characters</strong></div>
          </div>
          ${passwordField({ id: 'confirm-password', label: 'Confirm new password', hint: 'Re-enter your new password', autocomplete: 'new-password' })}
          <div class="settings-note">${icon('key', 15)}<span>Email-based password recovery isn't available yet. Keep your password somewhere safe — you can change it here anytime while signed in, or sign out and back in with your new password to confirm it works.</span></div>
          <div class="settings-form__submit">
            <span class="settings-form__submit-note">Use 8+ characters. Mixing cases, numbers, and symbols makes it stronger.</span>
            <button type="submit" class="btn btn-primary" data-password-submit>${icon('shield', 16)}<span>Update password</span></button>
          </div>
        </form>
      </div>
    </section>
  </div>`;

initTheme();
bindPasswordToggles(main);

const form = main.querySelector('#password-form');
const alertEl = form.querySelector('[data-form-alert]');
const currentInput = form.querySelector('#current-password');
const newInput = form.querySelector('#new-password');
const confirmInput = form.querySelector('#confirm-password');
const submitBtn = form.querySelector('[data-password-submit]');
const strength = form.querySelector('[data-strength]');
const logoutBtn = main.querySelector('[data-settings-logout]');
let saving = false;

function setAlert(message, type = 'error') {
  if (!alertEl) return;
  if (!message) {
    alertEl.hidden = true;
    alertEl.textContent = '';
    return;
  }
  const iconName = type === 'success' ? 'checkCircle' : type === 'info' ? 'info' : 'alertCircle';
  alertEl.className = `form-alert form-alert--${type}`;
  alertEl.setAttribute('role', type === 'error' ? 'alert' : 'status');
  alertEl.innerHTML = `${icon(iconName, 17)}<span data-form-alert-text></span>`;
  alertEl.querySelector('[data-form-alert-text]').textContent = message;
  alertEl.hidden = false;
}

function resetPasswordVisibility() {
  [currentInput, newInput, confirmInput].forEach((input) => {
    input.type = 'password';
    const button = form.querySelector(`[data-password-toggle][aria-controls="${input.id}"]`);
    if (button) {
      button.innerHTML = icon('eye', 18);
      button.setAttribute('aria-label', 'Show password');
      button.setAttribute('aria-pressed', 'false');
      button.title = '';
    }
  });
}

function clearPasswordForm() {
  form.reset();
  clearFormErrors(form);
  updatePasswordStrength(strength, '');
  resetPasswordVisibility();
}

[newInput, currentInput, confirmInput].forEach((input) => {
  input.addEventListener('input', () => {
    if (input.getAttribute('aria-invalid') === 'true') setFieldError(input, '');
    if (input === newInput) {
      updatePasswordStrength(strength, newInput.value);
      if (confirmInput.value && confirmInput.getAttribute('aria-invalid') === 'true') {
        setFieldError(confirmInput, confirmInput.value === newInput.value ? '' : 'New passwords do not match.');
      }
    }
    if (input === confirmInput && confirmInput.getAttribute('aria-invalid') === 'true') {
      setFieldError(confirmInput, confirmInput.value === newInput.value ? '' : 'New passwords do not match.');
    }
    if (!alertEl.hidden && alertEl.classList.contains('form-alert--error')) setAlert('');
  });
});

logoutBtn.addEventListener('click', async () => {
  logoutBtn.disabled = true;
  try {
    await apiRequest('/api/logout', { redirectOn401: false });
    location.href = 'index.html';
  } catch (err) {
    logoutBtn.disabled = false;
    showToast(err instanceof Error ? err.message : 'Sign out failed. Please try again.', { type: 'error' });
  }
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (saving) return;
  clearFormErrors(form);
  setAlert('');

  const currentPassword = currentInput.value;
  const newPassword = newInput.value;
  const confirmPassword = confirmInput.value;
  let firstInvalid = null;

  if (!currentPassword) {
    setFieldError(currentInput, 'Enter your current password.');
    firstInvalid = firstInvalid || currentInput;
  }
  if (!newPassword) {
    setFieldError(newInput, 'Enter a new password.');
    firstInvalid = firstInvalid || newInput;
  } else if (newPassword.length < 8) {
    setFieldError(newInput, 'Use at least 8 characters.');
    firstInvalid = firstInvalid || newInput;
  } else if (newPassword.length > 128) {
    setFieldError(newInput, 'Use 128 characters or fewer.');
    firstInvalid = firstInvalid || newInput;
  } else if (currentPassword && newPassword === currentPassword) {
    setFieldError(newInput, 'Choose a password that differs from your current one.');
    firstInvalid = firstInvalid || newInput;
  }
  if (!confirmPassword) {
    setFieldError(confirmInput, 'Re-enter your new password.');
    firstInvalid = firstInvalid || confirmInput;
  } else if (confirmPassword !== newPassword) {
    setFieldError(confirmInput, 'New passwords do not match.');
    firstInvalid = firstInvalid || confirmInput;
  }
  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }

  saving = true;
  setButtonLoading(submitBtn, true, 'Updating…');
  try {
    await apiRequest('/api/change-password', {
      method: 'POST',
      body: { currentPassword, newPassword },
      redirectOn401: false
    });
    clearPasswordForm();
    setAlert('Password updated. Use your new password the next time you sign in.', 'success');
    showToast('Password changed successfully', { type: 'success' });
    currentInput.focus();
  } catch (err) {
    if (isSessionError(err)) {
      showToast('Your session ended. Sign in again to change your password.', { type: 'error' });
      redirectToLogin('session');
      return;
    }
    const message = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
    if (/current password is incorrect/i.test(message)) {
      setFieldError(currentInput, "That doesn't match your current password. Try again.");
      currentInput.focus();
      currentInput.select();
    } else if (/new password must be different/i.test(message)) {
      setFieldError(newInput, 'Choose a password that differs from your current one.');
      newInput.focus();
    } else if (/new password/i.test(message)) {
      setFieldError(newInput, message);
      newInput.focus();
    } else if (err instanceof ApiError && err.status === 400) {
      setAlert(message);
    } else {
      setAlert(message);
    }
  } finally {
    saving = false;
    setButtonLoading(submitBtn, false);
  }
});
