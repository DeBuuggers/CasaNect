(() => {
  const profile = document.querySelector('[data-account-profile]');
  const password = document.querySelector('[data-account-password]');
  if (!profile || !password) return;
  const summary = document.querySelector('[data-profile-summary]');
  let profileLoadVersion = 0;

  function updateSummary(values) {
    if (!summary) return;
    const first = String(values.first_name || '').trim();
    const last = String(values.last_name || '').trim();
    const initials = [first, last].map(name => Array.from(name)[0] || '').join('').toLocaleUpperCase('en-PH');
    summary.querySelector('[data-profile-avatar]').textContent = initials || '—';
    summary.querySelector('[data-profile-name]').textContent = [first, last].filter(Boolean).join(' ') || 'Your profile';
    summary.querySelector('[data-profile-contact]').textContent = String(values.email || values.phone || '').trim() || 'Manage your details below.';
  }

  function profileMessage(feedback, message, state = '') {
    feedback.textContent = message;
    if (summary) feedback.dataset.state = state;
  }

  async function request(form, action) {
    const data = new FormData(form);
    data.set('action', action);
    const response = await fetch('../../../backend/api/account.php', { method: 'POST', body: data });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Account request failed.');
    return result;
  }

  async function loadProfile() {
    const feedback = profile.querySelector('[role="status"]');
    const button = profile.querySelector('[type="submit"]');
    const version = ++profileLoadVersion;
    if (summary) { button.disabled = true; profile.setAttribute('aria-busy', 'true'); }
    profileMessage(feedback, 'Loading your profile…', 'loading');
    try {
      const result = await request(profile, 'profile');
      if (version !== profileLoadVersion) return;
      for (const name of ['first_name', 'last_name', 'email', 'phone', 'barangay', 'municipality']) {
        if (profile.elements[name]) profile.elements[name].value = result.profile[name] ?? '';
      }
      updateSummary(result.profile);
      profileMessage(feedback, '');
      if (summary) button.disabled = false;
    } catch (error) {
      if (version === profileLoadVersion) profileMessage(feedback, error.message || 'Could not load your profile.', 'error');
    } finally {
      if (summary && version === profileLoadVersion) profile.removeAttribute('aria-busy');
    }
  }

  document.querySelectorAll('[data-profile-dropdown="profile"], [data-account-open="profile"]').forEach((button) => button.addEventListener('click', loadProfile));
  document.querySelectorAll('[data-account-open]').forEach((button) => button.addEventListener('click', () => {
    const dialog = document.getElementById('account-dialog');
    dialog.querySelectorAll('[data-account-section]').forEach((section) => { section.hidden = section.dataset.accountSection !== button.dataset.accountOpen; });
    dialog.showModal();
  }));
  document.querySelector('[data-account-close]')?.addEventListener('click', () => document.getElementById('account-dialog').close());

  profile.addEventListener('submit', async (event) => {
    event.preventDefault();
    const feedback = profile.querySelector('[role="status"]');
    const button = profile.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      const result = await request(profile, 'update_profile');
      profileMessage(feedback, result.message, 'success');
      updateSummary(Object.fromEntries(new FormData(profile).entries()));
      const first = profile.elements.first_name.value.trim();
      const last = profile.elements.last_name.value.trim();
      const guestHeading = document.querySelector('.profile-dropdown-heading strong');
      if (guestHeading) guestHeading.textContent = `Welcome, ${first}!`;
      const guestAvatar = document.querySelector('.profile-dropdown-avatar');
      if (guestAvatar) guestAvatar.textContent = first.slice(0, 1);
      const adminName = document.querySelector('.admin-profile-copy strong');
      if (adminName) adminName.textContent = `${first} ${last}`;
      const greeting = document.querySelector('#dash-greeting');
      if (greeting) greeting.textContent = `Welcome back, ${first}.`;
      const adminAvatar = document.querySelector('.admin-avatar');
      if (adminAvatar) adminAvatar.textContent = first.slice(0, 1) + last.slice(0, 1);
      const summaryName = document.querySelector('.admin-account-summary > strong');
      if (summaryName) summaryName.textContent = `${first} ${last}`;
      const summaryEmail = document.querySelector('.admin-account-summary > small');
      if (summaryEmail) summaryEmail.textContent = profile.elements.email.value.trim() || profile.elements.phone.value.trim();
    }
    catch (error) { profileMessage(feedback, error.message || 'Could not save your profile.', 'error'); }
    finally { button.disabled = false; }
  });

  profile.addEventListener('input', () => {
    const feedback = profile.querySelector('[role="status"]');
    if (summary && feedback.dataset.state === 'success') profileMessage(feedback, '');
  });

  function passwordMessage(feedback, message, state = '') {
    feedback.textContent = message;
    feedback.dataset.state = state;
  }

  function setPasswordVisibility(toggle, show) {
    const input = document.getElementById(toggle.dataset.profilePasswordToggle);
    if (!input || !password.contains(input)) return;
    input.type = show ? 'text' : 'password';
    toggle.setAttribute('aria-pressed', String(show));
    toggle.setAttribute('aria-label', `${show ? 'Hide' : 'Show'} ${toggle.dataset.passwordLabel}`);
  }

  password.querySelectorAll('[data-profile-password-toggle]').forEach(toggle => {
    toggle.addEventListener('click', () => setPasswordVisibility(toggle, toggle.getAttribute('aria-pressed') !== 'true'));
  });
  password.addEventListener('reset', () => {
    password.querySelectorAll('[data-profile-password-toggle]').forEach(toggle => setPasswordVisibility(toggle, false));
  });
  password.addEventListener('input', () => {
    const feedback = password.querySelector('[role="status"]');
    if (feedback.textContent) passwordMessage(feedback, '');
  });
  document.getElementById('profile-panel')?.addEventListener('hidden.bs.offcanvas', () => {
    passwordMessage(password.querySelector('[role="status"]'), '');
  });

  password.addEventListener('submit', async (event) => {
    event.preventDefault();
    const feedback = password.querySelector('[role="status"]');
    if (password.id === 'password-form') {
      for (const [field, label] of [['current_password', 'your current password'], ['new_password', 'a new password'], ['confirm_password', 'your new password again']]) {
        if (!password.elements[field].value) {
          passwordMessage(feedback, `Please enter ${label}.`, 'error');
          password.elements[field].focus();
          return;
        }
      }
    }
    const value = password.elements.new_password.value;
    if (!/^(?=.*[A-Z])(?=.*[^A-Za-z0-9\s]).{8,}$/.test(value)) {
      passwordMessage(feedback, 'Use at least 8 characters, one uppercase letter, and one special character.', 'error');
      return;
    }
    if (value !== password.elements.confirm_password.value) { passwordMessage(feedback, 'Passwords do not match.', 'error'); return; }
    if (value === password.elements.current_password.value) { passwordMessage(feedback, 'Your new password must be different from your current password.', 'error'); return; }
    const button = password.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      const result = await request(password, 'change_password');
      passwordMessage(feedback, result.message, 'success');
      password.reset();
      if (result.redirect) window.location.assign(result.redirect);
    } catch (error) { passwordMessage(feedback, error.message || 'Could not change your password.', 'error'); }
    finally { button.disabled = false; }
  });
})();
