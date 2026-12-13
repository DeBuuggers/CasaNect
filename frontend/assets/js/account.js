(() => {
  const profile = document.querySelector('[data-account-profile]');
  const password = document.querySelector('[data-account-password]');
  if (!profile || !password) return;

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
    feedback.textContent = 'Loading...';
    try {
      const result = await request(profile, 'profile');
      for (const name of ['first_name', 'last_name', 'email', 'phone']) profile.elements[name].value = result.profile[name] ?? '';
      feedback.textContent = '';
    } catch (error) { feedback.textContent = error.message || 'Could not load your profile.'; }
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
      feedback.textContent = (await request(profile, 'update_profile')).message;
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
    catch (error) { feedback.textContent = error.message || 'Could not save your profile.'; }
    finally { button.disabled = false; }
  });

  password.addEventListener('submit', async (event) => {
    event.preventDefault();
    const feedback = password.querySelector('[role="status"]');
    const value = password.elements.new_password.value;
    if (!/^(?=.*[A-Z])(?=.*[^A-Za-z0-9\s]).{8,}$/.test(value)) {
      feedback.textContent = 'Use at least 8 characters, one uppercase letter, and one special character.';
      return;
    }
    if (value !== password.elements.confirm_password.value) { feedback.textContent = 'Passwords do not match.'; return; }
    const button = password.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      feedback.textContent = (await request(password, 'change_password')).message;
      password.reset();
    } catch (error) { feedback.textContent = error.message || 'Could not change your password.'; }
    finally { button.disabled = false; }
  });
})();
