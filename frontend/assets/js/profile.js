const profilePanel = document.querySelector('#profile-panel');
const profileViews = profilePanel.querySelectorAll('[data-profile-view]');
const profileTitle = document.querySelector('#profile-panel-title');
const titles = { menu: 'Your account', profile: 'My Profile', bookings: 'My Bookings', password: 'Change Password', auth: 'Account access', logout: 'Logout' };

function openProfileView(view) {
  profileViews.forEach((section) => { section.hidden = section.dataset.profileView !== view; });
  profileTitle.textContent = titles[view];
  profilePanel.querySelector('.profile-body').scrollTop = 0;
}

document.querySelectorAll('[data-profile-dropdown]').forEach((button) => {
  button.addEventListener('click', () => {
    openProfileView(button.dataset.profileDropdown);
    bootstrap.Offcanvas.getOrCreateInstance(profilePanel).show();
  });
});

profilePanel.addEventListener('hidden.bs.offcanvas', () => {
  profileViews.forEach((section) => { section.hidden = true; });
  profileTitle.textContent = titles.menu;
  document.querySelector('#password-form').reset();
  document.querySelector('#login-form').reset();
  document.querySelector('#signup-form').reset();
});

document.querySelector('#profile-form').addEventListener('submit', (event) => {
  event.preventDefault();
  document.querySelector('#profile-feedback').textContent = 'Preview validated. Details were not saved; account and uniqueness checks are not connected.';
});

function checkPassword(password, confirmation) {
  password.setCustomValidity(/^(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}$/.test(password.value) ? '' : 'Use at least 8 characters, including an uppercase letter and a special character.');
  confirmation.setCustomValidity(confirmation.value === password.value ? '' : 'Passwords do not match.');
}

const passwordForm = document.querySelector('#password-form');
passwordForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const password = document.querySelector('#new-password');
  const confirmation = document.querySelector('#confirm-password');
  checkPassword(password, confirmation);
  if (!passwordForm.reportValidity()) return;
  document.querySelector('#password-feedback').textContent = 'Preview validated. Your current password was not verified and no password was changed.';
  passwordForm.reset();
});
profilePanel.querySelectorAll('input[type="password"]').forEach((input) => input.addEventListener('input', () => {
  input.setCustomValidity('');
  if (input.id === 'new-password') document.querySelector('#confirm-password').setCustomValidity('');
  if (input.id === 'signup-password') document.querySelector('#signup-confirm').setCustomValidity('');
}));

profilePanel.querySelectorAll('[data-auth-tab]').forEach((button) => button.addEventListener('click', () => {
  const login = button.dataset.authTab === 'login';
  document.querySelector('#login-form').hidden = !login;
  document.querySelector('#signup-form').hidden = login;
  profilePanel.querySelectorAll('[data-auth-tab]').forEach((tab) => tab.classList.toggle('active', tab === button));
  document.querySelector('#auth-feedback').textContent = '';
}));
const loginForm = document.querySelector('#login-form');
loginForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const identity = document.querySelector('#login-identity');
  const value = identity.value.trim();
  identity.setCustomValidity(/^[0-9]{11}$/.test(value) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? '' : 'Enter a valid email address or 11-digit phone number.');
  if (!loginForm.reportValidity()) return;
  document.querySelector('#auth-feedback').textContent = 'Preview validated. No credentials were verified and you are not signed in.';
  document.querySelector('#login-password').value = '';
});
document.querySelector('#login-identity').addEventListener('input', (event) => event.target.setCustomValidity(''));
const signupForm = document.querySelector('#signup-form');
signupForm.addEventListener('submit', (event) => {
  event.preventDefault();
  checkPassword(document.querySelector('#signup-password'), document.querySelector('#signup-confirm'));
  if (!signupForm.reportValidity()) return;
  document.querySelector('#auth-feedback').textContent = 'Preview validated. No account was created and uniqueness was not checked.';
  document.querySelector('#signup-password').value = '';
  document.querySelector('#signup-confirm').value = '';
});

function sampleDate(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}

const sampleBookings = [
  { room: 'Standard Room · 102', reference: 'CE-DEMO-001', dates: `Upcoming: ${sampleDate(4)} - ${sampleDate(5)}`, package: 'Overnight', status: 'Pending', canCancel: true },
  { room: 'Standard Deluxe · 101', reference: 'CE-DEMO-002', dates: `Current: ${sampleDate(-1)} - ${sampleDate(1)}`, package: 'Overnight', status: 'Confirmed', checkedIn: true },
  { room: 'Garden Suite · 108', reference: 'CE-DEMO-003', dates: `Past: ${sampleDate(-12)} - ${sampleDate(-11)}`, package: 'Overnight', status: 'Completed' },
  { room: 'Standard Room · 104', reference: 'CE-DEMO-004', dates: `Past: ${sampleDate(-12)} - ${sampleDate(-11)}`, package: '10-hour day promo', status: 'Cancelled' },
  { room: 'Standard Deluxe · 103', reference: 'CE-DEMO-005', dates: `Current: ${sampleDate(-1)} - ${sampleDate(1)}`, package: 'Overnight', status: 'To Be Reviewed' }
];
const bookingsList = document.querySelector('#profile-bookings');
function renderBookings() {
  bookingsList.replaceChildren();
  sampleBookings.forEach((booking) => {
    const card = document.createElement('article');
    card.className = 'profile-booking-card';
    const heading = document.createElement('div');
    heading.className = 'profile-booking-heading';
    const title = document.createElement('h4');
    title.textContent = booking.room;
    const status = document.createElement('span');
    status.className = 'profile-status';
    status.textContent = booking.status;
    heading.append(title, status);
    const info = document.createElement('p');
    info.textContent = `${booking.dates} · ${booking.package} · ${booking.reference}. Sample dates.`;
    card.append(heading, info);
    if (booking.canCancel && ['Pending', 'Confirmed'].includes(booking.status) && !booking.checkedIn) {
      const cancel = document.createElement('button');
      cancel.type = 'button'; cancel.className = 'profile-action'; cancel.textContent = 'Cancel booking';
      cancel.addEventListener('click', () => {
        if (confirm('Preview cancellation? Voluntary cancellations are non-refundable. No real reservation will be changed.')) {
          booking.status = 'Cancelled'; booking.canCancel = false; renderBookings();
        }
      });
      card.append(cancel);
    }
    if (booking.checkedIn && booking.status === 'Confirmed') {
      const early = document.createElement('button');
      early.type = 'button'; early.className = 'profile-action'; early.textContent = 'Request early checkout';
      early.addEventListener('click', () => {
        if (confirm('Preview an early checkout request? No request will be sent.')) { booking.status = 'To Be Reviewed'; renderBookings(); }
      });
      card.append(early);
    }
    if (booking.status === 'Completed') {
      const receipt = document.createElement('button');
      receipt.type = 'button'; receipt.className = 'profile-action'; receipt.textContent = 'View receipt';
      receipt.addEventListener('click', () => { document.querySelector('#receipt-preview').hidden = false; document.querySelector('#receipt-preview').scrollIntoView({ block: 'nearest' }); });
      card.append(receipt);
    }
    bookingsList.append(card);
  });
}
document.querySelector('#close-receipt').addEventListener('click', () => { document.querySelector('#receipt-preview').hidden = true; });
renderBookings();
