const profilePanel = document.querySelector('#profile-panel');
const profileViews = profilePanel.querySelectorAll('[data-profile-view]');
const profileTitle = document.querySelector('#profile-panel-title');
const titles = { menu: 'Your account', profile: 'My Profile', bookings: 'My Bookings', password: 'Change Password' };
const requestedReservation = new URLSearchParams(window.location.search).get('reservation_id');
let targetReservation = /^\d+$/.test(requestedReservation || '') ? requestedReservation : null;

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
      card.dataset.reservationId = booking.reservation_id;
      card.tabIndex = -1;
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
      const bill = document.createElement('button'); bill.type = 'button'; bill.className = 'profile-action'; bill.textContent = 'View bill';
      bill.addEventListener('click', async () => {
        bill.disabled = true;
        try {
          const response = await fetch(`../../../backend/api/bookings.php?action=detail&reservation_id=${encodeURIComponent(booking.reservation_id)}`);
          const result = await response.json();
          if (!response.ok) throw new Error(result.message || 'Could not load the bill.');
          const data = result.booking, dialog = document.createElement('dialog'); dialog.className = 'p-4 rounded border-0';
          const title = document.createElement('h3'); title.textContent = `Bill · ${data.booking_reference}`; dialog.append(title);
          data.items.forEach(item => { const line = document.createElement('p'); line.textContent = `${item.description} × ${item.quantity}: ${money.format(Number(item.line_total))}`; dialog.append(line); });
          if (data.bill) {
            const totals = document.createElement('p');
            totals.textContent = `Subtotal: ${money.format(Number(data.bill.subtotal))} · Discount: ${money.format(Number(data.bill.discount))} · Receipt fee: ${money.format(Number(data.bill.receipt_fee))} · Total: ${money.format(Number(data.bill.total))}`;
            dialog.append(totals);
          }
          const balance = document.createElement('p'); balance.textContent = `Verified payments: ${money.format(Number(data.paid))} · Balance: ${money.format(Number(data.balance))}`; dialog.append(balance);
          if (Number(data.pending_amount) > 0) { const pending = document.createElement('p'); pending.textContent = `Pending verification: ${money.format(Number(data.pending_amount))}. Pending payments are not deducted from the balance.`; dialog.append(pending); }
          const close = document.createElement('button'); close.type = 'button'; close.className = 'profile-action'; close.textContent = 'Close'; close.addEventListener('click', () => dialog.close()); dialog.append(close);
          dialog.addEventListener('close', () => dialog.remove()); document.body.append(dialog); dialog.showModal();
        } catch (error) { payment.textContent = error.message || 'Could not load the bill.'; }
        finally { bill.disabled = false; }
      });
      card.append(bill);
      if (booking.status === 'Completed') {
        const receipt = document.createElement('button'); receipt.type = 'button'; receipt.className = 'profile-action'; receipt.textContent = 'View receipt';
        receipt.addEventListener('click', async () => {
          receipt.disabled = true;
          try {
            const response = await fetch(`../../../backend/api/bookings.php?action=receipt&reservation_id=${encodeURIComponent(booking.reservation_id)}`); const result = await response.json();
            if (!response.ok) throw new Error(result.message || 'Could not load the receipt.');
            const data = result.receipt, dialog = document.createElement('dialog'); dialog.className = 'p-4 rounded border-0';
            const title = document.createElement('h3'); title.textContent = `Receipt ${data.receipt_number}`; dialog.append(title);
            const summary = document.createElement('p'); summary.textContent = `${data.booking_reference} · ${data.guest_name} · Room ${data.room_number}`; dialog.append(summary);
            data.items.forEach(item => { const line = document.createElement('p'); line.textContent = `${item.description} × ${item.quantity}: ${money.format(Number(item.line_total))}`; dialog.append(line); });
            const total = document.createElement('p'); total.textContent = `Discount: ${money.format(Number(data.bill.discount))} · Receipt fee: ${money.format(Number(data.bill.receipt_fee))} · Total: ${money.format(Number(data.final_total))}`; dialog.append(total);
            const close = document.createElement('button'); close.type = 'button'; close.className = 'profile-action'; close.textContent = 'Close'; close.addEventListener('click', () => dialog.close()); dialog.append(close);
            dialog.addEventListener('close', () => dialog.remove()); document.body.append(dialog); dialog.showModal();
          } catch (error) { payment.textContent = error.message || 'Could not load the receipt.'; }
          finally { receipt.disabled = false; }
        });
        card.append(receipt);
      }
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
      if (targetReservation === String(booking.reservation_id)) {
        targetReservation = null;
        requestAnimationFrame(() => { card.scrollIntoView({ block:'center' }); card.focus({ preventScroll:true }); bill.click(); });
      }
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
