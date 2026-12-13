(() => {
  const rows = document.getElementById('live-reservations-rows');
  const status = document.getElementById('live-reservations-status');
  const money = value => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(value));
  const date = value => new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  const paymentSection = document.querySelector('[data-qr-payments]');
  const paymentRows = document.getElementById('qr-payments-rows');
  const paymentStatus = document.getElementById('qr-payments-status');
  const paymentMore = document.getElementById('qr-payments-more');
  let paymentCursor = null;
  const initialParams = new URLSearchParams(location.search);
  let targetPayment = /^\d+$/.test(initialParams.get('payment_id') || '') ? initialParams.get('payment_id') : null;
  const targetReservation = /^\d+$/.test(initialParams.get('reservation_id') || '') ? initialParams.get('reservation_id') : null;
  const walkin = document.getElementById('live-walkin-form');
  const walkinStatus = document.getElementById('live-walkin-status');
  const walkinDialog = document.getElementById('live-walkin-dialog');
  const filters = document.getElementById('live-reservation-filters');
  filters.elements.search.value = new URLSearchParams(location.search).get('search') || '';
  filters.elements.view.value = new URLSearchParams(location.search).get('view') || '';
  document.getElementById('walkin-open').addEventListener('click', () => walkinDialog.showModal());
  document.getElementById('walkin-close').addEventListener('click', () => walkinDialog.close());
  if (new URLSearchParams(location.search).get('action') === 'walkin') walkinDialog.showModal();
  function filterRows() {
    const search = filters.elements.search.value.trim().toLowerCase(), selected = filters.elements.status.value, view = filters.elements.view.value;
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    rows.querySelectorAll('tr').forEach(row => { const outsideView = view === 'arrivals' ? row.dataset.startDate !== today || !['Pending', 'Confirmed'].includes(row.dataset.status) : view === 'inhouse' ? !['Checked-In', 'To Be Reviewed'].includes(row.dataset.status) : false; row.hidden = Boolean(outsideView || (selected && row.dataset.status !== selected) || (search && !row.dataset.search.includes(search))); });
  }
  filters.addEventListener('input', filterRows);
  filters.addEventListener('change', filterRows);
  filters.addEventListener('submit', event => event.preventDefault());
  filters.addEventListener('reset', () => setTimeout(filterRows));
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
    let response;
    try { response = await fetch('../../../backend/api/bookings.php', { method: 'POST', body }); }
    catch (error) {
      if (action !== 'extend_hours') throw error;
      response = await fetch('../../../backend/api/bookings.php', { method: 'POST', body });
    }
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Could not update booking.');
    await Promise.all([load(), loadPayments()]); status.textContent = result.message;
  }
  function actionButton(label, operation, errorTarget = status) {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'rb-button secondary'; button.textContent = label;
    button.addEventListener('click', async () => { button.disabled = true; try { await operation(); } catch (error) { errorTarget.textContent = error.message || 'Could not update booking.'; } finally { button.disabled = false; } });
    return button;
  }
  async function showDetails(booking) {
    const response = await fetch(`../../../backend/api/bookings.php?action=detail&reservation_id=${encodeURIComponent(booking.reservation_id)}`);
    const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Could not load booking.');
    const details = result.booking, dialog = document.createElement('dialog'); dialog.className = 'rb-live-folio';
    const title = document.createElement('h2'); title.textContent = `Booking ${details.booking_reference}`; dialog.append(title);
    const summary = document.createElement('p'); summary.textContent = `${details.guest_name} · Room ${details.room_number} · ${details.display_status} · Balance ${money(details.balance)}`; dialog.append(summary);
    const dialogError = document.createElement('p'); dialogError.setAttribute('role', 'alert'); dialog.append(dialogError);
    const heading = document.createElement('h3'); heading.textContent = 'Folio items'; dialog.append(heading);
    const canChange = ['Pending','Confirmed','Checked-In','To Be Reviewed'].includes(details.status);
    async function changeFolio(values) {
      const body = new URLSearchParams({ csrf: paymentSection.dataset.csrf, reservation_id: details.reservation_id, ...values });
      const response = await fetch('../../../backend/api/folio.php', { method: 'POST', body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not update the bill.');
      dialog.close(); await load(); status.textContent = result.message; await showDetails(booking);
    }
    details.items.filter(item => !item.is_void).forEach(item => {
      const line = document.createElement('p'); line.textContent = `${item.description} × ${item.quantity}: ${money(item.line_total)} `;
      const hourlyExtension = item.type === 'extension' && item.description.startsWith('Hourly extension (');
      if (canChange && !hourlyExtension) line.append(actionButton('Void', async () => { const reason = prompt('Reason for voiding this line:'); if (reason?.trim()) await changeFolio({ action: 'void', folio_item_id: item.folio_item_id, reason }); }, dialogError));
      dialog.append(line);
    });
    const bill = details.bill;
    if (bill) {
      const totals = document.createElement('p');
      totals.textContent = `Subtotal: ${money(bill.subtotal)} · Discount: ${money(bill.discount)} · Receipt fee: ${money(bill.receipt_fee)} · Total: ${money(bill.total)} · Verified payments: ${money(details.paid)} · Balance: ${money(details.balance)}`;
      dialog.append(totals);
    }
    if (Number(details.pending_amount) > 0) { const pending = document.createElement('p'); pending.textContent = `Pending verification: ${money(details.pending_amount)}. Pending payments are not deducted from the balance.`; dialog.append(pending); }
    let catalog = null;
    if (canChange) {
      const catalogResponse = await fetch('../../../backend/api/folio.php'); catalog = await catalogResponse.json();
      if (!catalogResponse.ok) throw new Error(catalog.message || 'Could not load bill options.');
      const options = document.createElement('div');
      const receipt = document.createElement('select'); receipt.setAttribute('aria-label', 'Receipt type');
      const physicalFee = catalog.physical_receipt_fee_percent;
      const physicalLabel = physicalFee === null ? 'Physical receipt (fee unavailable)' : `Physical receipt (+${Number(physicalFee)}%)`;
      [['digital','Digital receipt'],['physical',physicalLabel]].forEach(([value,label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; option.selected = details.bill?.receipt_type === value; if (value === 'physical' && physicalFee === null) option.disabled = true; receipt.append(option); });
      options.append(receipt, actionButton('Save receipt option', () => changeFolio({ action: 'receipt', receipt_type: receipt.value }), dialogError));
      if (Number(details.bill?.discount) === 0) {
        const discount = document.createElement('select'); discount.setAttribute('aria-label','Discount');
        catalog.discounts.filter(item => item.is_active).forEach(item => { const option = document.createElement('option'); option.value = item.discount_type_id; option.textContent = item.discount_name; discount.append(option); });
        if (discount.options.length) options.append(discount, actionButton('Apply verified discount', () => { if (confirm('Apply this verified discount? One discount is allowed per bill.')) return changeFolio({ action: 'discount', discount_id: discount.value }); }, dialogError));
      }
      dialog.append(options);
    }
    if (['Confirmed','Checked-In','To Be Reviewed'].includes(details.status)) {
      const form = document.createElement('form'), label = document.createElement('label'), select = document.createElement('select');
      label.textContent = 'Add-on '; select.name = 'add_on_id'; select.required = true;
      catalog.add_ons.forEach(item => { const option = document.createElement('option'); option.value = item.add_on_id; option.textContent = `${item.add_on_name} · ${money(item.amount)}${item.linked_inventory_item_id ? ` · stock: ${item.current_stock ?? 'unavailable'}` : ''}`; if (item.linked_inventory_item_id && Number(item.current_stock) < 1) option.disabled = true; select.append(option); });
      label.append(select); form.append(label);
      const quantity = document.createElement('input'); quantity.type = 'number'; quantity.min = '1'; quantity.max = '100'; quantity.value = '1'; quantity.required = true; quantity.setAttribute('aria-label', 'Quantity'); form.append(quantity);
      const submit = document.createElement('button'); submit.type = 'submit'; submit.className = 'rb-button secondary'; submit.textContent = 'Add to bill'; form.append(submit);
      const error = document.createElement('p'); error.setAttribute('role','alert'); form.append(error);
      const operationKey = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
      form.addEventListener('submit', async event => { event.preventDefault(); submit.disabled = true; try { await changeFolio({ action: 'add', add_on_id: select.value, quantity: quantity.value, operation_key: operationKey }); } catch (problem) { error.textContent = problem.message; } finally { submit.disabled = false; } });
      dialog.append(form);
    }
    if (canChange && Number(details.balance) > 0 && Number(details.pending_amount) === 0) {
      const form = document.createElement('form');
      const heading = document.createElement('h3'); heading.textContent = 'Record desk payment'; form.append(heading);
      const method = document.createElement('select'); method.setAttribute('aria-label','Payment method');
      [['cash','Cash'],['card','Credit card'],['debit','Debit card']].forEach(([value,label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; method.append(option); }); form.append(method);
      const amount = document.createElement('input'); amount.type = 'number'; amount.min = '0.01'; amount.max = String(details.balance); amount.step = '0.01'; amount.value = String(details.balance); amount.required = true; amount.setAttribute('aria-label','Payment amount'); form.append(amount);
      const tendered = document.createElement('input'); tendered.type = 'number'; tendered.min = '0.01'; tendered.step = '0.01'; tendered.placeholder = 'Cash received'; tendered.setAttribute('aria-label','Cash received'); tendered.required = true; form.append(tendered);
      const reference = document.createElement('input'); reference.type = 'text'; reference.maxLength = 100; reference.placeholder = 'Reference (optional)'; reference.setAttribute('aria-label','Payment reference'); form.append(reference);
      method.addEventListener('change', () => { tendered.hidden = method.value !== 'cash'; tendered.required = method.value === 'cash'; });
      const submit = document.createElement('button'); submit.type = 'submit'; submit.className = 'rb-button secondary'; submit.textContent = 'Record payment'; form.append(submit);
      const error = document.createElement('p'); error.setAttribute('role','alert'); form.append(error);
      form.addEventListener('submit', async event => {
        event.preventDefault(); submit.disabled = true;
        try {
          const body = new URLSearchParams({ action:'record', csrf:paymentSection.dataset.csrf, reservation_id:details.reservation_id, method:method.value, amount:amount.value, amount_tendered:tendered.value, reference_number:reference.value });
          const response = await fetch('../../../backend/api/payments.php',{method:'POST',body}); const result = await response.json();
          if (!response.ok) throw new Error(result.message || 'Could not record payment.');
          dialog.close(); await Promise.all([load(),loadPayments()]); paymentStatus.textContent = result.message;
        } catch (problem) { error.textContent = problem.message; } finally { submit.disabled = false; }
      });
      dialog.append(form);
    }
    if (['Checked-In','To Be Reviewed'].includes(details.status)) {
      const needsReview = details.status === 'To Be Reviewed' && details.early_checkout_status !== 'approved';
      if (needsReview) {
        const notice = document.createElement('p');
        notice.textContent = 'Approve the early checkout request before inspection or checkout.';
        dialog.append(notice);
      } else if (!details.inspection) {
        const form = document.createElement('form');
        const title = document.createElement('h3'); title.textContent = 'Checkout inspection'; form.append(title);
        const key = document.createElement('select'); key.required = true; key.setAttribute('aria-label','Key returned');
        [['','Key returned?'],['true','Yes'],['false','No — lost key fee applies']].forEach(([value,label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; key.append(option); }); form.append(key);
        const condition = document.createElement('select'); condition.setAttribute('aria-label','Room condition');
        [['good','Good'],['needs_attention','Needs attention'],['damaged','Damaged']].forEach(([value,label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; condition.append(option); }); form.append(condition);
        const notes = document.createElement('textarea'); notes.maxLength = 1000; notes.placeholder = 'Inspection notes (optional)'; notes.setAttribute('aria-label','Inspection notes'); form.append(notes);
        const submit = document.createElement('button'); submit.type = 'submit'; submit.className = 'rb-button secondary'; submit.textContent = 'Save inspection'; form.append(submit);
        const error = document.createElement('p'); error.setAttribute('role','alert'); form.append(error);
        form.addEventListener('submit', async event => { event.preventDefault(); submit.disabled = true; try { await changeBooking('inspect', booking, { key_returned:key.value, room_condition:condition.value, notes:notes.value }); dialog.close(); await showDetails(booking); } catch (problem) { error.textContent = problem.message; } finally { submit.disabled = false; } });
        dialog.append(form);
      } else {
        const inspection = document.createElement('p'); inspection.textContent = `Inspection completed · Key ${details.inspection.key_returned ? 'returned' : 'not returned'} · ${details.inspection.room_condition.replaceAll('_',' ')}`; dialog.append(inspection);
        if (Number(details.balance) === 0) dialog.append(actionButton('Complete checkout', async () => { if (confirm('Complete checkout and issue the receipt?')) { await changeBooking('checkout', booking); dialog.close(); } }, dialogError));
      }
    }
    if (details.status === 'Completed') {
      const response = await fetch(`../../../backend/api/bookings.php?action=receipt&reservation_id=${encodeURIComponent(details.reservation_id)}`);
      const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Could not load receipt.');
      const receipt = document.createElement('p'); receipt.textContent = `Receipt ${result.receipt.receipt_number} · Final total ${money(result.receipt.final_total)}`; dialog.append(receipt);
    }
    const close = actionButton('Close', () => dialog.close()); dialog.append(close); dialog.addEventListener('close', () => dialog.remove()); document.body.append(dialog); dialog.showModal();
  }
  async function loadPayments(append = false) {
    if (append && !paymentCursor) return;
    paymentMore.disabled = true;
    paymentStatus.textContent = 'Loading payments…';
    try {
      const params = new URLSearchParams({ action:'list' }); if (append && paymentCursor) params.set('before_id', paymentCursor);
      if (targetPayment) params.set('payment_id', targetPayment);
      const response = await fetch(`../../../backend/api/payments.php?${params}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not load payments.');
      const payments = result.payments;
      if (!append) paymentRows.replaceChildren();
      paymentCursor = result.next_before_id; paymentMore.hidden = !paymentCursor;
      payments.forEach(payment => {
        const row = document.createElement('tr');
        row.dataset.paymentId = payment.payment_id;
        row.tabIndex = -1;
        const expiredProof = payment.method === 'qrph' && payment.status === 'cancelled' && payment.status_reason === 'Payment hold expired' && payment.reservation_status === 'Cancelled' && payment.has_proof;
        const state = payment.status === 'refunded' && payment.refund_reference ? `Refunded · reference ${payment.refund_reference}` : expiredProof && payment.refund_authorized_at ? 'Refund authorized; not yet recorded' : expiredProof && payment.late_reviewed_at ? 'Funds confirmed; booking cancelled' : payment.status;
        [payment.booking_reference, payment.guest_name, payment.method.toUpperCase(), money(payment.amount), payment.reference_number, state].forEach(value => {
          const cell = document.createElement('td'); cell.textContent = value || '—'; row.append(cell);
        });
        if (payment.late_reviewed_at) {
          const details = document.createElement('small');
          details.textContent = `Confirmed by ${payment.late_reviewer_name || 'staff'} · ${date(payment.late_reviewed_at)} · ${payment.late_review_note}`;
          row.lastElementChild.append(document.createElement('br'), details);
        }
        if (payment.refund_authorized_at) {
          const details = document.createElement('small');
          details.textContent = `Authorized by ${payment.refund_authorizer_name || 'manager'} · ${date(payment.refund_authorized_at)} · ${payment.refund_authorization_reason}`;
          row.lastElementChild.append(document.createElement('br'), details);
        }
        if (payment.refunded_at && payment.refund_reference) {
          const details = document.createElement('small');
          details.textContent = `Recorded by ${payment.refunder_name || 'manager'} · ${date(payment.refunded_at)} · ${payment.refund_reason}`;
          row.lastElementChild.append(document.createElement('br'), details);
        }
        const actions = document.createElement('td');
        if (payment.method === 'qrph' && payment.has_proof) {
          const proof = document.createElement('a');
          proof.href = `../../../backend/api/payments.php?action=proof&reservation_id=${encodeURIComponent(payment.reservation_id)}&payment_id=${encodeURIComponent(payment.payment_id)}`;
          proof.target = '_blank'; proof.rel = 'noopener'; proof.textContent = 'View proof'; actions.append(proof);
        }
        if (payment.status === 'pending' || (expiredProof && !payment.refund_authorized_at)) {
          const verify = document.createElement('button');
          verify.type = 'button'; verify.className = 'rb-button secondary ms-2'; verify.textContent = expiredProof ? 'Restore booking' : 'Approve';
          verify.addEventListener('click', async () => {
            if (!window.confirm(expiredProof ? 'Verify this payment and restore the booking if the original room and reserved add-ons are available?' : 'Confirm that you checked this payment?')) return;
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
          if (!payment.late_reviewed_at) actions.append(actionButton('Reject', async () => {
            const reason = prompt('Reason for rejecting this payment:'); if (!reason?.trim()) return;
            const body = new URLSearchParams({ action:'verify', decision:'reject', reason, csrf:paymentSection.dataset.csrf, payment_id:payment.payment_id, reservation_id:payment.reservation_id });
            const response = await fetch('../../../backend/api/payments.php',{method:'POST',body}); const result = await response.json();
            if (!response.ok) throw new Error(result.message || 'Could not reject payment.');
            await Promise.all([loadPayments(),load()]); paymentStatus.textContent = result.message;
          }, paymentStatus));
          if (expiredProof && !payment.late_reviewed_at) actions.append(actionButton('Confirm funds received', async () => {
            if (!confirm('Have you confirmed that the hotel received this payment? This does not record a refund.')) return;
            const note = prompt('How did you confirm the payment was received?'); if (!note?.trim()) return;
            const body = new URLSearchParams({ action:'review_expired_qrph', csrf:paymentSection.dataset.csrf, payment_id:payment.payment_id, note });
            const response = await fetch('../../../backend/api/payments.php',{method:'POST',body}); const result = await response.json();
            if (!response.ok) throw new Error(result.message || 'Could not save the review.');
            await loadPayments(); paymentStatus.textContent = result.message;
          }, paymentStatus));
        }
        if (expiredProof && payment.late_reviewed_at && result.can_manage_refunds) {
          const refundAction = async (action, reason, refundReference = '') => {
            const body = new URLSearchParams({ action, csrf:paymentSection.dataset.csrf, payment_id:payment.payment_id, reason, refund_reference:refundReference });
            const response = await fetch('../../../backend/api/payments.php',{method:'POST',body}); const reply = await response.json();
            if (!response.ok) throw new Error(reply.message || 'Could not update the refund.');
            await Promise.all([loadPayments(),load()]); paymentStatus.textContent = reply.message;
          };
          if (!payment.refund_authorized_at) actions.append(actionButton('Authorize full refund', async () => {
            const reason = prompt('Why is the original room or reserved add-on unavailable?'); if (!reason?.trim()) return;
            if (!confirm(`Authorize a full refund of ${money(payment.amount)}? The booking cannot be restored while this authorization is active. No refund is recorded yet.`)) return;
            await refundAction('authorize_refund', reason);
          }, paymentStatus));
          else {
            actions.append(actionButton('Record completed refund', async () => {
              const reference = prompt('Completed refund transaction reference:'); if (!reference?.trim()) return;
              const reason = prompt('Refund reason:'); if (!reason?.trim()) return;
              if (!confirm(`Confirm that the full ${money(payment.amount)} has actually been returned to the guest?`)) return;
              await refundAction('record_refund', reason, reference);
            }, paymentStatus));
            actions.append(actionButton('Cancel refund authorization', async () => {
              if (!confirm('Cancel authorization only if no refund has been sent. Continue?')) return;
              const reason = prompt('Reason for cancelling the authorization:'); if (!reason?.trim()) return;
              await refundAction('cancel_refund_authorization', reason);
            }, paymentStatus));
          }
        }
        row.append(actions); paymentRows.append(row);
      });
      paymentStatus.textContent = paymentRows.children.length ? `${paymentRows.children.length} payments shown` : 'No payments yet.';
      if (targetPayment) {
        const target = paymentRows.querySelector('[data-payment-id]');
        if (target) { target.scrollIntoView({ block:'center' }); target.focus({ preventScroll:true }); }
        else paymentStatus.textContent = 'This payment is no longer available.';
      }
    } catch (error) { paymentStatus.textContent = error.message || 'Could not load payments.'; }
    finally { paymentMore.disabled = false; }
  }
  async function load() {
    status.textContent = 'Loading reservations…';
    try {
      const response = await fetch('../../../backend/api/bookings.php?action=admin_list');
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not load reservations.');
      rows.replaceChildren();
      const kpis = document.getElementById('live-reservation-kpis'); kpis.replaceChildren();
      [['Pending', 'Pending'], ['Confirmed', 'Confirmed'], ['In-house', 'Checked-In'], ['Checkout review', 'To Be Reviewed']].forEach(([label, state]) => {
        const col = document.createElement('div'); col.className = 'col-6 col-xl-3';
        const card = document.createElement('article'); card.className = 'rb-kpi';
        const heading = document.createElement('span'); heading.textContent = label;
        const count = document.createElement('strong'); count.textContent = String(data.reservations.filter(item => item.status === state).length);
        card.append(heading, count); col.append(card); kpis.append(col);
      });
      data.reservations.forEach((booking) => {
        const row = document.createElement('tr');
        row.dataset.status = booking.status;
        row.dataset.startDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(booking.scheduled_start));
        row.dataset.search = `${booking.booking_reference} ${booking.guest_name} ${booking.room_number} ${booking.room_type}`.toLowerCase();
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
        if (booking.status === 'Checked-In') actions.append(actionButton('Add hours', async () => {
          const response = await fetch('../../../backend/api/bookings.php?action=hourly_rate');
          const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Could not load the hourly rate.');
          const hours = prompt(`Additional hours (1–24) at ${money(result.hourly_rate)} per hour:`, '1'); if (hours === null) return;
          if (!/^[1-9]\d*$/.test(hours.trim()) || Number(hours) > 24) throw new Error('Enter 1 to 24 whole hours.');
          const checkout = new Date(new Date(booking.scheduled_end).getTime() + Number(hours) * 3600000);
          const charge = Number(hours) * Number(result.hourly_rate);
          if (!confirm(`Extend checkout to ${date(checkout)}?\nHourly charge: ${money(charge)} before any bill adjustments.`)) return;
          const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
          await changeBooking('extend_hours', booking, { hours: hours.trim(), expected_rate: String(result.hourly_rate), operation_key: key });
        }));
        if (['Confirmed','Checked-In','To Be Reviewed'].includes(booking.status) && booking.package_code === 'OVERNIGHT') actions.append(actionButton('Extend nights', async () => {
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
      filterRows();
      status.textContent = data.reservations.length ? `${data.reservations.length} most recent reservations` : 'No reservations yet.';
    } catch (error) { status.textContent = error.message || 'Could not load reservations.'; }
  }
  document.getElementById('live-reservations-refresh').addEventListener('click', load);
  document.getElementById('qr-payments-refresh').addEventListener('click', () => { targetPayment = null; loadPayments(); });
  paymentMore.addEventListener('click', () => loadPayments(true));
  load();
  loadPayments();
  if (targetReservation && !targetPayment) showDetails({ reservation_id:targetReservation }).catch(error => { status.textContent = error.message; });
  updateWalkinFields();
  loadWalkinOptions();
})();
