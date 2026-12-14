const profilePanel = document.querySelector('#profile-panel');
const profileViews = profilePanel.querySelectorAll('[data-profile-view]');
const profileTitle = document.querySelector('#profile-panel-title');
const titles = { menu: 'Your account', profile: 'My Profile', bookings: 'My Bookings', password: 'Change Password' };
const requestedReservation = new URLSearchParams(window.location.search).get('reservation_id');
let targetReservation = /^\d+$/.test(requestedReservation || '') ? requestedReservation : null;
const cancelDialog = document.getElementById('profile-cancel-dialog');
const cancelForm = document.getElementById('profile-cancel-form');
const cancelReason = document.getElementById('profile-cancel-reason');
const cancelError = document.getElementById('profile-cancel-error');
const cancelBack = document.getElementById('profile-cancel-back');
let cancellationBooking = null;

function showCancellation(booking) {
  cancellationBooking = booking;
  cancelForm.reset();
  cancelError.textContent = '';
  document.getElementById('profile-cancel-reference').textContent = booking.booking_reference;
  document.getElementById('profile-cancel-warning').hidden = Number(booking.paid) <= 0;
  cancelDialog.showModal();
  cancelReason.focus();
}

cancelDialog.addEventListener('cancel', event => event.preventDefault());
cancelDialog.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); } });
cancelDialog.addEventListener('close', () => { cancellationBooking = null; });
cancelBack.addEventListener('click', () => cancelDialog.close());
cancelReason.addEventListener('input', () => { cancelError.textContent = ''; });
cancelForm.addEventListener('submit', async event => {
  event.preventDefault();
  const reason = cancelReason.value.trim();
  if (!reason) { cancelError.textContent = 'Please enter a cancellation reason.'; cancelReason.focus(); return; }
  if (!cancellationBooking) return;
  const submit = cancelForm.querySelector('[type="submit"]');
  if (submit.disabled) return;
  submit.disabled = true; cancelBack.disabled = true; cancelReason.disabled = true; cancelError.textContent = '';
  try {
    const body = new URLSearchParams({ action: 'cancel', csrf: profilePanel.dataset.csrf, reservation_id: cancellationBooking.reservation_id, reason });
    const response = await fetch('../../../backend/api/bookings.php', { method: 'POST', body });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Could not cancel booking.');
    cancelDialog.close();
    await loadBookings();
  } catch (error) { cancelError.textContent = error.message || 'Could not cancel booking.'; }
  finally { submit.disabled = false; cancelBack.disabled = false; cancelReason.disabled = false; }
});

function showBookingBill(data, money, receipt = false) {
  const dialog = document.createElement('dialog'); dialog.className = 'profile-bill-dialog';
  dialog.setAttribute('aria-labelledby', 'profile-bill-title');
  const header = document.createElement('div'); header.className = 'profile-bill-heading';
  const heading = document.createElement('div');
  const eyebrow = document.createElement('span'); eyebrow.className = 'profile-bill-eyebrow'; eyebrow.textContent = receipt ? 'Receipt' : 'Booking details';
  const title = document.createElement('h3'); title.id = 'profile-bill-title'; title.textContent = receipt ? 'Your receipt' : 'Your Bill';
  const reference = document.createElement('p'); reference.textContent = receipt ? `Receipt ${data.receipt_number} · ${data.booking_reference}` : data.booking_reference;
  heading.append(eyebrow, title, reference);
  if (receipt && (data.guest_name || data.room_number)) {
    const guest = document.createElement('p'); guest.textContent = [data.guest_name, data.room_number ? `Room ${data.room_number}` : ''].filter(Boolean).join(' · '); heading.append(guest);
  }
  const close = document.createElement('button'); close.type = 'button'; close.className = 'profile-bill-close'; close.setAttribute('aria-label', 'Close'); close.textContent = '×'; close.addEventListener('click', () => dialog.close());
  header.append(heading, close);
  const lines = document.createElement('div'); lines.className = 'profile-bill-lines';
  function addLine(target, label, value, highlight = false) {
    const row = document.createElement('div'); row.className = `profile-bill-line${highlight ? ' is-total' : ''}`;
    const caption = document.createElement('span'); caption.textContent = label;
    const amount = document.createElement('strong'); amount.textContent = value;
    row.append(caption, amount); target.append(row);
  }
  (data.items || []).forEach(item => addLine(lines, `${item.description} × ${item.quantity}`, money.format(Number(item.line_total))));
  const totals = document.createElement('div'); totals.className = 'profile-bill-totals';
  if (data.bill) {
    addLine(totals, 'Subtotal', money.format(Number(data.bill.subtotal)));
    if (Number(data.bill.discount) > 0) addLine(totals, 'Discount', `−${money.format(Number(data.bill.discount))}`);
    if (Number(data.bill.receipt_fee) > 0) addLine(totals, 'Receipt Fee', money.format(Number(data.bill.receipt_fee)));
    addLine(totals, 'Total', money.format(Number(receipt ? data.final_total : data.bill.total)), true);
  }
  if (!receipt) {
    addLine(totals, 'Verified Payment', money.format(Number(data.paid)));
    addLine(totals, 'Balance', money.format(Number(data.balance)), true);
  }
  dialog.append(header, lines, totals);
  if (!receipt && Number(data.pending_amount) > 0) {
    const pending = document.createElement('p'); pending.className = 'profile-bill-note';
    pending.textContent = `${money.format(Number(data.pending_amount))} is awaiting verification and is not yet deducted from the balance.`;
    dialog.append(pending);
  }
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog); dialog.showModal();
}

async function loadBookings() {
  const list = document.querySelector('#profile-bookings');
  list.className = 'profile-bookings-list';
  list.textContent = 'Loading your bookings…';
  try {
    const response = await fetch('../../../backend/api/bookings.php?action=mine');
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Could not load your bookings.');
    list.replaceChildren();
    if (!result.reservations.length) {
      const empty = document.createElement('div'); empty.className = 'profile-bookings-empty';
      const icon = document.createElement('span'); icon.className = 'profile-bookings-empty-icon'; icon.setAttribute('aria-hidden', 'true'); icon.textContent = '✦';
      const title = document.createElement('h3'); title.textContent = 'Your next stay starts here';
      const copy = document.createElement('p'); copy.textContent = 'Your bookings will appear here once you have made a reservation.';
      const link = document.createElement('a'); link.href = 'rooms.php'; link.textContent = 'Explore rooms';
      empty.append(icon, title, copy, link); list.append(empty); return;
    }
    const dates = new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' });
    const money = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
    result.reservations.forEach((booking) => {
      const card = document.createElement('article');
      card.className = 'profile-booking-card';
      card.dataset.reservationId = booking.reservation_id;
      card.tabIndex = -1;
      const heading = document.createElement('div');
      heading.className = 'profile-booking-heading d-flex flex-wrap';
      const headingText = document.createElement('div'); headingText.className = 'profile-booking-heading-text';
      const reference = document.createElement('span'); reference.className = 'profile-booking-reference'; reference.textContent = booking.booking_reference;
      const title = document.createElement('h4');
      title.textContent = `Room ${booking.room_number}`;
      headingText.append(reference, title);
      const status = document.createElement('span');
      status.className = 'profile-status';
      status.textContent = booking.status === 'Cancelled' ? 'Cancelled' : Number(booking.pending_amount) > 0 ? 'Payment Pending Verification' : booking.display_status;
      if (booking.status === 'Cancelled') status.classList.add('is-cancelled');
      else if (booking.status === 'Pending' || Number(booking.pending_amount) > 0) status.classList.add('is-pending');
      heading.append(headingText, status);
      const packageName = document.createElement('p'); packageName.className = 'profile-booking-package';
      packageName.textContent = [booking.room_type, booking.package_name].filter(Boolean).join(' · ');
      const datesRow = document.createElement('div'); datesRow.className = 'profile-booking-dates row g-2';
      [['Check-in', booking.scheduled_start], ['Check-out', booking.scheduled_end]].forEach(([label, value]) => {
        const column = document.createElement('div'); column.className = 'col-12 col-sm-6';
        const detail = document.createElement('div'); detail.className = 'profile-booking-date';
        const caption = document.createElement('span'); caption.textContent = label;
        const time = document.createElement('time'); time.dateTime = value; time.textContent = dates.format(new Date(value));
        detail.append(caption, time); column.append(detail); datesRow.append(column);
      });
      const amounts = document.createElement('div'); amounts.className = 'profile-booking-amounts d-flex flex-wrap';
      [['Total', booking.total], ['Balance', booking.balance]].forEach(([label, value]) => {
        const detail = document.createElement('div');
        const caption = document.createElement('span'); caption.textContent = label;
        const amount = document.createElement('strong'); amount.textContent = money.format(Number(value));
        detail.append(caption, amount); amounts.append(detail);
      });
      const actions = document.createElement('div'); actions.className = 'profile-booking-actions d-flex flex-wrap';
      const cardError = document.createElement('p'); cardError.className = 'profile-booking-error'; cardError.setAttribute('role', 'status');
      card.append(heading, packageName, datesRow, amounts, actions, cardError);
      if (booking.status === 'Cancelled' && booking.cancellation_reason) {
        const reason = document.createElement('p'); reason.className = 'profile-booking-error';
        reason.textContent = `Cancellation reason: ${booking.cancellation_reason}`;
        card.insertBefore(reason, actions);
      }
      const bill = document.createElement('button'); bill.type = 'button'; bill.className = 'profile-booking-button'; bill.textContent = 'View Bill';
      bill.addEventListener('click', async () => {
        bill.disabled = true;
        cardError.textContent = '';
        try {
          const response = await fetch(`../../../backend/api/bookings.php?action=detail&reservation_id=${encodeURIComponent(booking.reservation_id)}`);
          const result = await response.json();
          if (!response.ok) throw new Error(result.message || 'Could not load the bill.');
          showBookingBill(result.booking, money);
        } catch (error) { cardError.textContent = error.message || 'Could not load the bill.'; }
        finally { bill.disabled = false; }
      });
      actions.append(bill);
      if (booking.status === 'Completed') {
        const receipt = document.createElement('button'); receipt.type = 'button'; receipt.className = 'profile-booking-button'; receipt.textContent = 'View receipt';
        receipt.addEventListener('click', async () => {
          receipt.disabled = true;
          cardError.textContent = '';
          try {
            const response = await fetch(`../../../backend/api/bookings.php?action=receipt&reservation_id=${encodeURIComponent(booking.reservation_id)}`); const result = await response.json();
            if (!response.ok) throw new Error(result.message || 'Could not load the receipt.');
            showBookingBill(result.receipt, money, true);
          } catch (error) { cardError.textContent = error.message || 'Could not load the receipt.'; }
          finally { receipt.disabled = false; }
        });
        actions.append(receipt);
      }
      if (booking.can_pay_qrph) {
        const pay = document.createElement('button');
        pay.type = 'button';
        pay.className = 'profile-booking-button is-primary';
        pay.textContent = 'Proceed to QR Code Payment';
        pay.addEventListener('click', () => window.QrPayment.open(booking));
        actions.append(pay);
      }
      if (booking.can_cancel) {
        const cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'profile-booking-button is-destructive'; cancel.textContent = 'Cancel Booking';
        cancel.addEventListener('click', () => showCancellation(booking));
        actions.append(cancel);
      }
      if (booking.can_request_early_checkout) {
        const early = document.createElement('button'); early.type = 'button'; early.className = 'profile-booking-button'; early.textContent = 'Request early checkout';
        early.addEventListener('click', async () => {
          if (!confirm('Request early checkout for this stay?')) return;
          early.disabled = true;
          cardError.textContent = '';
          try {
            const body = new URLSearchParams({ action: 'request_early', csrf: profilePanel.dataset.csrf, reservation_id: booking.reservation_id });
            const response = await fetch('../../../backend/api/bookings.php', { method: 'POST', body }); const result = await response.json();
            if (!response.ok) throw new Error(result.message || 'Could not request early checkout.');
            await loadBookings();
          } catch (error) { cardError.textContent = error.message; early.disabled = false; }
        });
        actions.append(early);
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
