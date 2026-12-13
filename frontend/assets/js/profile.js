const profilePanel = document.querySelector('#profile-panel');
const profileViews = profilePanel.querySelectorAll('[data-profile-view]');
const profileTitle = document.querySelector('#profile-panel-title');
const titles = { menu: 'Your account', profile: 'My Profile', bookings: 'My Bookings', password: 'Change Password' };

async function loadBookings() {
  const list = document.querySelector('#profile-bookings');
  list.textContent = 'Loading your bookings…';
  try {
    const response = await fetch('../../../backend/api/bookings.php?action=mine');
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Could not load your bookings.');
    list.replaceChildren();
    if (!result.reservations.length) { list.textContent = 'You have no bookings yet.'; return; }
    const dates = new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' });
    const money = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
    result.reservations.forEach((booking) => {
      const card = document.createElement('article');
      card.className = 'profile-booking-card';
      const heading = document.createElement('div');
      heading.className = 'profile-booking-heading';
      const title = document.createElement('h4');
      title.textContent = `Room ${booking.room_number} · ${booking.booking_reference}`;
      const status = document.createElement('span');
      status.className = 'profile-status';
      status.textContent = Number(booking.pending_amount) > 0 ? 'Payment pending verification' : booking.display_status;
      heading.append(title, status);
      const details = document.createElement('p');
      details.textContent = `${dates.format(new Date(booking.scheduled_start))} – ${dates.format(new Date(booking.scheduled_end))} · ${booking.package_name}`;
      const payment = document.createElement('p');
      payment.textContent = `Total: ${money.format(Number(booking.total))} · Balance: ${money.format(Number(booking.balance))}${Number(booking.pending_amount) > 0 ? ' · Payment awaiting verification' : ''}`;
      card.append(heading, details, payment);
      if (booking.can_pay_qrph) {
        const pay = document.createElement('button');
        pay.type = 'button';
        pay.className = 'profile-action';
        pay.textContent = 'Pay with QRPh';
        pay.addEventListener('click', () => window.QrPayment.open(booking));
        card.append(pay);
      }
      if (booking.can_cancel) {
        const cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'profile-action'; cancel.textContent = 'Cancel booking';
        cancel.addEventListener('click', async () => {
          if (Number(booking.paid) > 0 && !confirm('This booking has a verified payment. Cancellation does not automatically issue a refund; contact the hotel about any refund. Continue?')) return;
          const reason = prompt('Enter your cancellation reason:');
          if (reason === null || !reason.trim()) return;
          cancel.disabled = true;
          try {
            const body = new URLSearchParams({ action: 'cancel', csrf: profilePanel.dataset.csrf, reservation_id: booking.reservation_id, reason });
            const response = await fetch('../../../backend/api/bookings.php', { method: 'POST', body }); const result = await response.json();
            if (!response.ok) throw new Error(result.message || 'Could not cancel booking.');
            await loadBookings();
          } catch (error) { payment.textContent = error.message; cancel.disabled = false; }
        });
        card.append(cancel);
      }
      if (booking.can_request_early_checkout) {
        const early = document.createElement('button'); early.type = 'button'; early.className = 'profile-action'; early.textContent = 'Request early checkout';
        early.addEventListener('click', async () => {
          if (!confirm('Request early checkout for this stay?')) return;
          early.disabled = true;
          try {
            const body = new URLSearchParams({ action: 'request_early', csrf: profilePanel.dataset.csrf, reservation_id: booking.reservation_id });
            const response = await fetch('../../../backend/api/bookings.php', { method: 'POST', body }); const result = await response.json();
            if (!response.ok) throw new Error(result.message || 'Could not request early checkout.');
            await loadBookings();
          } catch (error) { payment.textContent = error.message; early.disabled = false; }
        });
        card.append(early);
      }
      list.append(card);
    });
  } catch (error) { list.textContent = error.message || 'Could not load your bookings.'; }
}
window.addEventListener('booking-payment-submitted', loadBookings);

document.querySelectorAll('[data-profile-dropdown]').forEach((button) => {
  button.addEventListener('click', () => {
    const view = button.dataset.profileDropdown;
    profileViews.forEach((section) => { section.hidden = section.dataset.profileView !== view; });
    profileTitle.textContent = titles[view];
    profilePanel.querySelector('.profile-body').scrollTop = 0;
    if (view === 'bookings') loadBookings();
    bootstrap.Offcanvas.getOrCreateInstance(profilePanel).show();
  });
});
profilePanel.addEventListener('hidden.bs.offcanvas', () => {
  profileViews.forEach((section) => { section.hidden = true; });
  profileTitle.textContent = titles.menu;
  document.querySelector('#password-form').reset();
});
if (new URLSearchParams(window.location.search).get('view') === 'bookings') {
  document.querySelector('[data-profile-dropdown="bookings"]')?.click();
}
