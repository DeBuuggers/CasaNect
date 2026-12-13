(() => {
  const rows = document.getElementById('live-reservations-rows');
  const status = document.getElementById('live-reservations-status');
  const money = value => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(value));
  const date = value => new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  const paymentSection = document.querySelector('[data-qr-payments]');
  const paymentRows = document.getElementById('qr-payments-rows');
  const paymentStatus = document.getElementById('qr-payments-status');
  const walkin = document.getElementById('live-walkin-form');
  const walkinStatus = document.getElementById('live-walkin-status');
  async function loadWalkinOptions() {
    try {
      const responses = await Promise.all([fetch('../../../backend/api/rooms.php'), fetch('../../../backend/api/guests.php')]);
      if (responses.some(response => !response.ok)) throw new Error('Could not load rooms or guests.');
      const [roomData, guestData] = await Promise.all(responses.map(response => response.json()));
      const roomSelect = walkin.elements.room_id, guestSelect = walkin.elements.guest_id;
      roomSelect.replaceChildren();
      roomData.rooms.filter(room => room.is_active && room.status !== 'Out of Service').forEach(room => { const option = document.createElement('option'); option.value = room.room_id; option.textContent = `Room ${room.room_number} · ${room.type_name}`; roomSelect.append(option); });
      guestSelect.querySelectorAll('option:not(:first-child)').forEach(option => option.remove());
      guestData.guests.filter(guest => !guest.is_archived).forEach(guest => { const option = document.createElement('option'); option.value = guest.guest_id; option.textContent = `${guest.first_name} ${guest.last_name} · ${guest.phone}`; guestSelect.append(option); });
    } catch (error) { walkinStatus.textContent = error.message || 'Could not load rooms or guests.'; }
  }
  function updateWalkinFields() {
    const existing = Boolean(walkin.elements.guest_id.value);
    ['first_name','last_name','phone'].forEach(name => { walkin.elements[name].required = !existing; });
    const promo = walkin.elements.package.value !== 'overnight';
    if (promo) walkin.elements.nights.value = '1';
    walkin.elements.nights.readOnly = promo;
  }
  walkin.elements.guest_id.addEventListener('change', updateWalkinFields);
  walkin.elements.package.addEventListener('change', updateWalkinFields);
  walkin.addEventListener('submit', async event => {
    event.preventDefault();
    const ages = walkin.elements.child_ages.value.trim();
    const children = ages ? ages.split(',').map(age => age.trim()) : [];
    if (children.some(age => !/^\d+$/.test(age) || Number(age) > 17)) { walkinStatus.textContent = 'Enter child ages between 0 and 17.'; return; }
    const button = walkin.querySelector('[type="submit"]'); button.disabled = true;
    try {
      const body = new FormData(walkin); body.set('action', 'walkin'); body.set('csrf', paymentSection.dataset.csrf); children.forEach(age => body.append('ages[]', age));
      const response = await fetch('../../../backend/api/bookings.php', { method: 'POST', body }); const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not create reservation.');
      walkin.reset(); updateWalkinFields(); await Promise.all([load(), loadWalkinOptions()]); walkinStatus.textContent = `Reservation created: ${result.booking.p_booking_reference}.`;
    } catch (error) { walkinStatus.textContent = error.message || 'Could not create reservation.'; }
    finally { button.disabled = false; }
  });
  async function changeBooking(action, booking, values = {}) {
    const body = new URLSearchParams({ action, csrf: paymentSection.dataset.csrf, reservation_id: booking.reservation_id });
    Object.entries(values).forEach(([key, value]) => { if (Array.isArray(value)) value.forEach(age => body.append(`${key}[]`, age)); else body.set(key, value); });
    const response = await fetch('../../../backend/api/bookings.php', { method: 'POST', body });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Could not update booking.');
    await Promise.all([load(), loadPayments()]); status.textContent = result.message;
  }
  function actionButton(label, operation) {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'rb-button secondary'; button.textContent = label;
    button.addEventListener('click', async () => { button.disabled = true; try { await operation(); } catch (error) { status.textContent = error.message || 'Could not update booking.'; } finally { button.disabled = false; } });
    return button;
  }
  async function showDetails(booking) {
    const response = await fetch(`../../../backend/api/bookings.php?action=detail&reservation_id=${encodeURIComponent(booking.reservation_id)}`);
    const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Could not load booking.');
    const details = result.booking, dialog = document.createElement('dialog'); dialog.className = 'p-4 rounded border-0';
    const title = document.createElement('h2'); title.textContent = `Booking ${details.booking_reference}`; dialog.append(title);
    const summary = document.createElement('p'); summary.textContent = `${details.guest_name} · Room ${details.room_number} · ${details.display_status} · Balance ${money(details.balance)}`; dialog.append(summary);
    const heading = document.createElement('h3'); heading.textContent = 'Folio items'; dialog.append(heading);
    details.items.filter(item => !item.is_void).forEach(item => { const line = document.createElement('p'); line.textContent = `${item.description} × ${item.quantity}: ${money(item.line_total)}`; dialog.append(line); });
    const close = actionButton('Close', () => dialog.close()); dialog.append(close); dialog.addEventListener('close', () => dialog.remove()); document.body.append(dialog); dialog.showModal();
  }
  async function loadPayments() {
    paymentStatus.textContent = 'Loading payments…';
    try {
      const response = await fetch('../../../backend/api/payments.php?action=list');
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not load payments.');
      const payments = result.payments.filter(payment => payment.method === 'qrph');
      paymentRows.replaceChildren();
      payments.forEach(payment => {
        const row = document.createElement('tr');
        [payment.booking_reference, payment.guest_name, money(payment.amount), payment.reference_number, payment.status].forEach(value => {
          const cell = document.createElement('td'); cell.textContent = value || '—'; row.append(cell);
        });
        const actions = document.createElement('td');
        const proof = document.createElement('a');
        proof.href = `../../../backend/api/payments.php?action=proof&reservation_id=${encodeURIComponent(payment.reservation_id)}&payment_id=${encodeURIComponent(payment.payment_id)}`;
        proof.target = '_blank'; proof.rel = 'noopener'; proof.textContent = 'View proof';
        actions.append(proof);
        if (payment.status === 'pending') {
          const verify = document.createElement('button');
          verify.type = 'button'; verify.className = 'rb-button secondary ms-2'; verify.textContent = 'Approve';
          verify.addEventListener('click', async () => {
            if (!window.confirm('Confirm that you checked this QRPh payment with the guest?')) return;
            verify.disabled = true;
            try {
              const body = new URLSearchParams({ action: 'verify', csrf: paymentSection.dataset.csrf, payment_id: payment.payment_id, reservation_id: payment.reservation_id });
              const response = await fetch('../../../backend/api/payments.php', { method: 'POST', body });
              const result = await response.json();
              if (!response.ok) throw new Error(result.message || 'Could not verify payment.');
              await Promise.all([loadPayments(), load()]);
              paymentStatus.textContent = result.message;
            } catch (error) { paymentStatus.textContent = error.message || 'Could not verify payment.'; verify.disabled = false; }
          });
          actions.append(verify);
        }
        row.append(actions); paymentRows.append(row);
      });
      paymentStatus.textContent = payments.length ? `${payments.length} recent QRPh payments` : 'No QRPh payments yet.';
    } catch (error) { paymentStatus.textContent = error.message || 'Could not load payments.'; }
  }
  async function load() {
    status.textContent = 'Loading reservations…';
    try {
      const response = await fetch('../../../backend/api/bookings.php?action=admin_list');
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not load reservations.');
      rows.replaceChildren();
      data.reservations.forEach((booking) => {
        const row = document.createElement('tr');
        [booking.booking_reference, booking.guest_name, `Room ${booking.room_number} · ${booking.room_type}`, `${date(booking.scheduled_start)} – ${date(booking.scheduled_end)}`, booking.payment_option === 'qrph' ? (Number(booking.pending_amount) > 0 ? 'QRPh awaiting verification' : 'QRPh') : 'Pay at hotel', `${money(booking.total)} / ${money(booking.balance)}`, booking.display_status].forEach((value) => {
          const cell = document.createElement('td');
          cell.textContent = value;
          row.append(cell);
        });
        const actions = document.createElement('td');
        actions.append(actionButton('Details', () => showDetails(booking)));
        if (booking.status === 'Pending') actions.append(actionButton('Confirm', async () => { if (confirm('Confirm this fully paid reservation?')) await changeBooking('confirm', booking); }));
        if (booking.status === 'Confirmed') actions.append(actionButton('Check in', async () => { if (confirm('Check in this guest?')) await changeBooking('check_in', booking); }));
        if (['Pending','Confirmed'].includes(booking.status)) actions.append(actionButton('Cancel', async () => {
          if (Number(booking.paid) > 0 && !confirm('Verified payments are not automatically refunded. Continue?')) return;
          const reason = prompt('Cancellation reason:'); if (reason?.trim()) await changeBooking('cancel', booking, { reason });
        }));
        if (['Pending','Confirmed','Checked-In','To Be Reviewed'].includes(booking.status)) actions.append(actionButton('Guests', async () => {
          const adults = prompt('Number of adults:', String(booking.adults)); if (adults === null) return;
          const children = prompt('Child ages in years, separated by commas (leave blank if none):', ''); if (children === null) return;
          const ages = children.trim() ? children.split(',').map(age => age.trim()) : [];
          if (!/^\d+$/.test(adults.trim()) || ages.some(age => !/^\d+$/.test(age))) throw new Error('Enter whole-number guest counts and ages.');
          await changeBooking('guests', booking, { adults: adults.trim(), ages });
        }));
        if (['Confirmed','Checked-In','To Be Reviewed'].includes(booking.status)) actions.append(actionButton('Extend', async () => {
          const nights = prompt('Additional nights:', '1'); if (nights === null) return;
          if (!/^[1-9]\d*$/.test(nights.trim())) throw new Error('Enter a valid number of nights.');
          await changeBooking('extend', booking, { nights: nights.trim() });
        }));
        if (booking.status === 'To Be Reviewed' && booking.early_checkout_status === 'requested') {
          actions.append(actionButton('Approve early checkout', async () => { if (confirm('Approve this early checkout request?')) await changeBooking('review_early', booking, { approve: 'true', reason: '' }); }));
          actions.append(actionButton('Decline early checkout', async () => { const reason = prompt('Reason for declining:'); if (reason?.trim()) await changeBooking('review_early', booking, { approve: 'false', reason }); }));
        }
        row.append(actions);
        rows.append(row);
      });
      status.textContent = data.reservations.length ? `${data.reservations.length} most recent reservations` : 'No reservations yet.';
    } catch (error) { status.textContent = error.message || 'Could not load reservations.'; }
  }
  document.getElementById('live-reservations-refresh').addEventListener('click', load);
  document.getElementById('qr-payments-refresh').addEventListener('click', loadPayments);
  load();
  loadPayments();
  updateWalkinFields();
  loadWalkinOptions();
})();
