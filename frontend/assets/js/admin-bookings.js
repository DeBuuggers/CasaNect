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
  let walkinGuests = [];
  let walkinOptionsReady = false;
  const walkinDropdowns = new Map();
  function setupWalkinDropdown(select) {
    const wrapper = document.createElement('div'); wrapper.className = 'rb-walkin-dropdown';
    const trigger = document.createElement('button'); trigger.type = 'button'; trigger.className = 'rb-walkin-dropdown-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox'); trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-label', select.closest('label').firstChild.textContent.trim());
    const text = document.createElement('span'); const arrow = document.createElement('span'); arrow.className = 'rb-walkin-chevron'; arrow.setAttribute('aria-hidden', 'true');
    trigger.append(text, arrow);
    const menu = document.createElement('div'); menu.className = 'rb-walkin-dropdown-menu'; menu.setAttribute('role', 'listbox'); menu.hidden = true;
    wrapper.append(trigger, menu); select.after(wrapper); select.hidden = true; select.required = false;
    const close = () => { menu.hidden = true; trigger.setAttribute('aria-expanded', 'false'); };
    const open = () => {
      render(); menu.classList.remove('opens-up'); menu.hidden = false;
      const field = trigger.getBoundingClientRect(), dialogBounds = walkinDialog.getBoundingClientRect();
      if (dialogBounds.bottom - field.bottom < Math.min(menu.offsetHeight, 160) && field.top - dialogBounds.top > dialogBounds.bottom - field.bottom) menu.classList.add('opens-up');
      trigger.setAttribute('aria-expanded', 'true');
    };
    const render = () => {
      text.textContent = select.selectedOptions[0]?.textContent || 'Select an Option';
      menu.replaceChildren();
      [...select.options].forEach(option => {
        const item = document.createElement('button'); item.type = 'button'; item.className = 'rb-walkin-dropdown-option';
        item.setAttribute('role', 'option'); item.setAttribute('aria-selected', String(option.selected)); item.disabled = option.disabled; item.textContent = option.textContent;
        item.addEventListener('click', () => { select.value = option.value; select.dispatchEvent(new Event('change', { bubbles: true })); close(); trigger.focus(); });
        menu.append(item);
      });
      trigger.disabled = select.disabled;
    };
    trigger.addEventListener('click', () => {
      const opening = menu.hidden;
      walkinDropdowns.forEach(dropdown => dropdown.close());
      if (opening) open();
    });
    wrapper.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !menu.hidden) { event.preventDefault(); close(); trigger.focus(); }
      if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
        event.preventDefault();
        if (menu.hidden) open();
        const items = [...menu.querySelectorAll('button:not(:disabled)')];
        if (items.length) { const current = items.indexOf(document.activeElement); items[(current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus(); }
      }
    });
    select.addEventListener('change', render);
    walkinDropdowns.set(select, { render, close }); render();
  }
  walkin.querySelectorAll('select').forEach(setupWalkinDropdown);
  const childAges = document.getElementById('walkin-child-ages');
  const checkoutSection = document.getElementById('walkin-checkout-field');
  const nightsNote = document.getElementById('walkin-nights');
  const isoDate = date => date.toISOString().slice(0, 10);
  const asUTC = value => new Date(`${value}T00:00:00Z`);
  const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const dateText = value => value ? `${value.slice(5, 7)}/${value.slice(8, 10)}/${value.slice(0, 4)}` : 'MM/DD/YYYY';
  function updateWalkinDates() {
    const checkin = walkin.elements.date.value, checkout = walkin.elements.checkout_date.value;
    const overnight = walkin.elements.package.value === 'overnight';
    checkoutSection.hidden = !overnight;
    document.getElementById('walkin-checkin-value').textContent = dateText(checkin);
    document.getElementById('walkin-checkout-value').textContent = dateText(checkout);
    const count = checkin && checkout ? Math.round((asUTC(checkout) - asUTC(checkin)) / 86400000) : 0;
    walkin.elements.nights.value = overnight && count > 0 && count <= 60 ? String(count) : '1';
    nightsNote.hidden = !overnight;
    nightsNote.textContent = count > 0 && count <= 60 ? `${count} ${count === 1 ? 'night' : 'nights'}` : 'Select check-in and check-out dates.';
  }
  function closeWalkinCalendars() {
    walkin.querySelectorAll('.rb-walkin-calendar').forEach(calendar => { calendar.hidden = true; });
    walkin.querySelectorAll('[data-date-trigger]').forEach(trigger => trigger.setAttribute('aria-expanded', 'false'));
  }
  walkin.querySelectorAll('[data-date-trigger]').forEach(trigger => {
    const name = trigger.dataset.dateTrigger, field = walkin.elements[name], calendar = walkin.querySelector(`[data-calendar="${name}"]`);
    let month;
    function draw() {
      calendar.replaceChildren();
      const header = document.createElement('div'); header.className = 'rb-walkin-calendar-header';
      const prev = document.createElement('button'), next = document.createElement('button'), title = document.createElement('strong');
      prev.type = next.type = 'button'; prev.textContent = '‹'; next.textContent = '›'; prev.setAttribute('aria-label', 'Previous month'); next.setAttribute('aria-label', 'Next month');
      title.textContent = new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(month);
      prev.addEventListener('click', () => { month.setUTCMonth(month.getUTCMonth() - 1); draw(); });
      next.addEventListener('click', () => { month.setUTCMonth(month.getUTCMonth() + 1); draw(); });
      header.append(prev, title, next); calendar.append(header);
      const grid = document.createElement('div'); grid.className = 'rb-walkin-calendar-grid';
      ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].forEach(day => { const label = document.createElement('span'); label.textContent = day; grid.append(label); });
      const lastDay = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
      const leadingDays = month.getUTCDay();
      const cells = Math.ceil((leadingDays + lastDay) / 7) * 7;
      for (let index = 0; index < cells; index++) {
        const dateObject = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), index - leadingDays + 1));
        const dateValue = isoDate(dateObject);
        const item = document.createElement('button'); item.type = 'button'; item.textContent = String(dateObject.getUTCDate());
        item.classList.toggle('is-other-month', dateObject.getUTCMonth() !== month.getUTCMonth());
        const checkin = walkin.elements.date.value;
        const difference = checkin ? Math.round((asUTC(dateValue) - asUTC(checkin)) / 86400000) : 0;
        item.disabled = name === 'date' ? dateValue < today() : !checkin || difference < 1 || difference > 60;
        item.classList.toggle('is-selected', dateValue === field.value);
        item.setAttribute('aria-label', new Intl.DateTimeFormat('en-PH', { dateStyle: 'full', timeZone: 'UTC' }).format(asUTC(dateValue)));
        item.addEventListener('click', () => {
          field.value = dateValue;
          if (name === 'date' && walkin.elements.checkout_date.value) {
            const days = Math.round((asUTC(walkin.elements.checkout_date.value) - asUTC(dateValue)) / 86400000);
            if (days < 1 || days > 60) walkin.elements.checkout_date.value = '';
          }
          updateWalkinDates(); closeWalkinCalendars(); trigger.focus();
        });
        grid.append(item);
      }
      calendar.append(grid);
    }
    trigger.addEventListener('click', () => {
      const show = calendar.hidden; closeWalkinCalendars(); walkinDropdowns.forEach(dropdown => dropdown.close());
      if (!show) return;
      const base = field.value || walkin.elements.date.value || today();
      month = asUTC(`${base.slice(0, 7)}-01`); draw(); calendar.hidden = false;
      const bounds = trigger.getBoundingClientRect(), container = walkinDialog.querySelector('.rb-walkin-scroll').getBoundingClientRect();
      calendar.classList.toggle('opens-up', container.bottom - bounds.bottom < calendar.offsetHeight && bounds.top - container.top > container.bottom - bounds.bottom);
      trigger.setAttribute('aria-expanded', 'true');
    });
  });
  document.addEventListener('click', event => { if (!event.target.closest('.rb-walkin-date-field')) closeWalkinCalendars(); });
  walkin.addEventListener('keydown', event => { if (event.key === 'Escape' && walkin.querySelector('.rb-walkin-calendar:not([hidden])')) { event.preventDefault(); event.stopPropagation(); closeWalkinCalendars(); } });
  function renderChildAges() {
    const countField = walkin.elements.children_count;
    const count = Math.min(20, Math.max(0, Number.parseInt(countField.value, 10) || 0));
    const oldValues = [...childAges.querySelectorAll('select')].map(select => select.value);
    childAges.querySelectorAll('select').forEach(select => walkinDropdowns.delete(select));
    childAges.replaceChildren(); childAges.hidden = count === 0;
    for (let i = 0; i < count; i++) {
      const label = document.createElement('label'); label.append(document.createTextNode(`Child ${i + 1} Age`));
      const select = document.createElement('select'); select.append(new Option('Select Age', ''));
      for (let age = 1; age <= 11; age++) select.append(new Option(`${age} ${age === 1 ? 'Month' : 'Months'}`, String(age)));
      for (let age = 1; age <= 17; age++) select.append(new Option(`${age} ${age === 1 ? 'Year' : 'Years'}`, String(age * 12)));
      select.value = oldValues[i] || ''; label.append(select); childAges.append(label); setupWalkinDropdown(select);
    }
  }
  walkin.elements.children_count.addEventListener('input', renderChildAges);
  const validateWalkinContact = input => {
    const value = input.value.trim();
    const invalid = !input.readOnly && (input.name === 'phone' ? value && !/^[0-9]{11}$/.test(value) : value && !/^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$/i.test(value));
    document.getElementById(`walkin-${input.name}-error`).textContent = invalid ? (input.name === 'phone' ? 'Enter exactly 11 digits.' : 'Enter a valid email address, such as name@example.com.') : '';
    input.setCustomValidity(invalid ? (input.name === 'phone' ? 'Enter exactly 11 digits.' : 'Enter a valid email address.') : '');
    input.setAttribute('aria-invalid', String(Boolean(invalid)));
  };
  ['phone', 'email'].forEach(name => {
    const input = walkin.elements[name];
    input.addEventListener('input', () => { if (name === 'phone') input.value = input.value.replace(/[^0-9]/g, ''); validateWalkinContact(input); });
    input.addEventListener('blur', () => validateWalkinContact(input));
  });
  document.addEventListener('click', event => { if (!event.target.closest('.rb-walkin-dropdown')) walkinDropdowns.forEach(dropdown => dropdown.close()); });
  async function openWalkin() {
    walkinDialog.showModal();
    await loadWalkinOptions();
  }
  document.getElementById('walkin-open').addEventListener('click', openWalkin);
  document.getElementById('walkin-close').addEventListener('click', () => walkinDialog.close());
  if (new URLSearchParams(location.search).get('action') === 'walkin') openWalkin();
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
    const submit = walkin.querySelector('[type="submit"]');
    walkinOptionsReady = false;
    submit.disabled = true;
    walkinStatus.textContent = 'Loading rooms and guests…';
    try {
      async function loadGuests() {
        const guests = [];
        let page;
        do {
          const response = await fetch(`../../../backend/api/guests.php?offset=${guests.length}`, { cache: 'no-store' });
          if (!response.ok) throw new Error('Could not load guests. Please try again.');
          const data = await response.json(); page = data.guests; guests.push(...page);
        } while (page.length === 200);
        return guests;
      }
      const [roomResponse, guests] = await Promise.all([fetch('../../../backend/api/rooms.php', { cache: 'no-store' }), loadGuests()]);
      if (!roomResponse.ok) throw new Error('Could not load rooms. Please try again.');
      const roomData = await roomResponse.json();
      const roomSelect = walkin.elements.room_id, guestSelect = walkin.elements.guest_id;
      const selectedRoom = roomSelect.value, selectedGuest = guestSelect.value;
      roomSelect.replaceChildren(new Option('Select a Room', ''));
      roomData.rooms.filter(room => room.is_active && room.status !== 'Out of Service').forEach(room => { const option = document.createElement('option'); option.value = room.room_id; option.textContent = `Room ${room.room_number} · ${room.type_name}`; roomSelect.append(option); });
      guestSelect.querySelectorAll('option:not(:first-child)').forEach(option => option.remove());
      walkinGuests = guests.filter(guest => !guest.is_archived);
      walkinGuests.forEach(guest => { const option = document.createElement('option'); option.value = guest.guest_id; option.textContent = `${guest.first_name} ${guest.last_name} · ${guest.phone}`; guestSelect.append(option); });
      roomSelect.value = [...roomSelect.options].some(option => option.value === selectedRoom) ? selectedRoom : '';
      guestSelect.value = [...guestSelect.options].some(option => option.value === selectedGuest) ? selectedGuest : '';
      if (selectedGuest && !guestSelect.value) ['first_name','last_name','phone','email'].forEach(name => { walkin.elements[name].value = ''; });
      walkinDropdowns.forEach(dropdown => dropdown.render());
      updateWalkinFields();
      walkinStatus.textContent = roomSelect.options.length > 1 ? '' : 'No active rooms are available to select.';
      walkinOptionsReady = roomSelect.options.length > 1;
      submit.disabled = !walkinOptionsReady;
    } catch (error) { walkinStatus.textContent = error.message || 'Could not load rooms or guests.'; }
  }
  function updateWalkinFields() {
    const existing = Boolean(walkin.elements.guest_id.value);
    ['first_name','last_name','phone'].forEach(name => { walkin.elements[name].required = !existing; });
    ['first_name','last_name','phone','email'].forEach(name => { walkin.elements[name].readOnly = existing; });
    const promo = walkin.elements.package.value !== 'overnight';
    if (promo) walkin.elements.checkout_date.value = '';
    updateWalkinDates();
  }
  walkin.elements.guest_id.addEventListener('change', () => {
    const guest = walkinGuests.find(item => String(item.guest_id) === walkin.elements.guest_id.value);
    ['first_name','last_name','phone','email'].forEach(name => { walkin.elements[name].value = guest?.[name] || ''; });
    updateWalkinFields();
    ['phone', 'email'].forEach(name => validateWalkinContact(walkin.elements[name]));
  });
  walkin.elements.package.addEventListener('change', updateWalkinFields);
  walkin.addEventListener('submit', async event => {
    event.preventDefault();
    if (!walkin.elements.room_id.value) { walkinStatus.textContent = 'Please select a room.'; walkinDropdowns.get(walkin.elements.room_id).render(); return; }
    const checkin = walkin.elements.date.value, checkout = walkin.elements.checkout_date.value;
    const days = checkin && checkout ? Math.round((asUTC(checkout) - asUTC(checkin)) / 86400000) : 0;
    if (!checkin || checkin < today() || (walkin.elements.package.value === 'overnight' && (days < 1 || days > 60))) { walkinStatus.textContent = 'Please select valid check-in and check-out dates for your stay.'; return; }
    const ageFields = [...childAges.querySelectorAll('select')];
    if (ageFields.some(field => !field.value)) { walkinStatus.textContent = 'Please select an age for each child.'; return; }
    const children = ageFields.map(field => String(Math.floor(Number(field.value) / 12)));
    const button = walkin.querySelector('[type="submit"]'); button.disabled = true;
    try {
      const body = new FormData(walkin); body.set('action', 'walkin'); body.set('csrf', paymentSection.dataset.csrf); children.forEach(age => body.append('ages[]', age));
      const response = await fetch('../../../backend/api/bookings.php', { method: 'POST', body }); const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not create reservation.');
      walkin.reset(); renderChildAges(); updateWalkinFields(); await Promise.all([load(), loadWalkinOptions()]); walkinStatus.textContent = `Reservation created: ${result.booking.p_booking_reference}.`;
    } catch (error) { walkinStatus.textContent = error.message || 'Could not create reservation.'; }
    finally { button.disabled = !walkinOptionsReady; }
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
  function reservationDialog(message, initialValue = null) {
    return new Promise(resolve => {
      const isInput = initialValue !== null;
      const dialog = document.createElement('dialog'); dialog.className = 'rb-prompt-dialog';
      const title = document.createElement('h2'); title.textContent = isInput ? 'Enter details' : 'Please confirm';
      const form = document.createElement('form');
      const description = document.createElement(isInput ? 'label' : 'p'); description.textContent = message;
      let input;
      if (isInput) { input = document.createElement('input'); input.type = 'text'; input.value = initialValue; description.append(input); }
      const actions = document.createElement('div'); actions.className = 'rb-prompt-actions';
      const back = document.createElement('button'); back.type = 'button'; back.textContent = 'Cancel';
      const submit = document.createElement('button'); submit.type = 'submit'; submit.className = 'rb-prompt-primary'; submit.textContent = isInput ? 'Continue' : 'Confirm';
      actions.append(back, submit); form.append(description, actions); dialog.append(title, form);
      dialog.setAttribute('aria-label', isInput ? 'Enter details' : 'Please confirm');
      let finished = false;
      const finish = value => { if (finished) return; finished = true; if (dialog.open) dialog.close(); dialog.remove(); resolve(value); };
      back.addEventListener('click', () => finish(isInput ? null : false));
      form.addEventListener('submit', event => { event.preventDefault(); finish(isInput ? input.value : true); });
      dialog.addEventListener('cancel', event => { event.preventDefault(); finish(isInput ? null : false); });
      dialog.addEventListener('close', () => finish(isInput ? null : false));
      document.body.append(dialog); dialog.showModal(); (input || back).focus();
    });
  }
  const askConfirm = message => reservationDialog(message);
  const askInput = (message, value = '') => reservationDialog(message, value);
  function styleQueueActions(cell) {
    const group = document.createElement('div');
    group.className = 'rb-queue-actions';
    const tones = {
      'Confirm': 'positive', 'Check in': 'positive', 'Approve early checkout': 'positive',
      'Approve': 'positive', 'Restore booking': 'positive', 'Confirm funds received': 'positive', 'Record completed refund': 'positive',
      'Cancel': 'danger', 'Reject': 'danger', 'Decline early checkout': 'danger', 'Cancel refund authorization': 'danger',
      'Guests': 'info', 'Add hours': 'info', 'Extend nights': 'info', 'Authorize full refund': 'attention'
    };
    Array.from(cell.children).forEach(element => {
      const tone = tones[element.textContent.trim()];
      if (tone) element.classList.add(`rb-action-${tone}`);
      group.append(element);
    });
    cell.append(group);
  }
  async function showDetails(booking) {
    const response = await fetch(`../../../backend/api/bookings.php?action=detail&reservation_id=${encodeURIComponent(booking.reservation_id)}`);
    const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Could not load booking.');
    const details = result.booking, dialog = document.createElement('dialog'); dialog.className = 'rb-live-folio';
    dialog.setAttribute('aria-labelledby', 'live-folio-title');
    const header = document.createElement('header'); header.className = 'rb-live-folio-header';
    const eyebrow = document.createElement('p'); eyebrow.className = 'rb-live-folio-eyebrow'; eyebrow.textContent = 'RESERVATION DETAILS';
    const title = document.createElement('h2'); title.id = 'live-folio-title'; title.textContent = `Booking ${details.booking_reference}`;
    const summary = document.createElement('div'); summary.className = 'rb-live-folio-summary';
    [details.guest_name, `Room ${details.room_number}`, details.display_status].forEach(value => { const pill = document.createElement('span'); pill.textContent = value; summary.append(pill); });
    const closeTop = document.createElement('button'); closeTop.type = 'button'; closeTop.className = 'rb-live-folio-close'; closeTop.setAttribute('aria-label', 'Close booking details'); closeTop.textContent = '×'; closeTop.addEventListener('click', () => dialog.close());
    header.append(eyebrow, title, summary, closeTop); dialog.append(header);
    if (details.status === 'Cancelled' && details.cancellation_reason) {
      const notice = document.createElement('div'); notice.className = 'rb-cancellation-notice';
      const label = document.createElement('strong'); label.textContent = 'Cancellation reason';
      const reason = document.createElement('p'); reason.textContent = details.cancellation_reason;
      notice.append(label, reason); dialog.append(notice);
    }
    const dialogError = document.createElement('p'); dialogError.setAttribute('role', 'alert'); dialog.append(dialogError);
    const heading = document.createElement('h3'); heading.className = 'rb-live-folio-section-title'; heading.textContent = 'Folio items'; dialog.append(heading);
    const items = document.createElement('div'); items.className = 'rb-live-folio-items'; dialog.append(items);
    const canChange = ['Pending','Confirmed','Checked-In','To Be Reviewed'].includes(details.status);
    async function changeFolio(values) {
      const body = new URLSearchParams({ csrf: paymentSection.dataset.csrf, reservation_id: details.reservation_id, ...values });
      const response = await fetch('../../../backend/api/folio.php', { method: 'POST', body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not update the bill.');
      dialog.close(); await load(); status.textContent = result.message; await showDetails(booking);
    }
    details.items.filter(item => !item.is_void).forEach(item => {
      const line = document.createElement('div'); line.className = 'rb-live-folio-item';
      const description = document.createElement('span'); description.textContent = item.description;
      const quantity = document.createElement('small'); quantity.textContent = `Quantity: ${item.quantity}`; description.append(quantity);
      const amount = document.createElement('strong'); amount.textContent = money(item.line_total);
      line.append(description, amount);
      const hourlyExtension = item.type === 'extension' && item.description.startsWith('Hourly extension (');
      if (canChange && !hourlyExtension) line.append(actionButton('Void', async () => { const reason = await askInput('Reason for voiding this line:'); if (reason?.trim()) await changeFolio({ action: 'void', folio_item_id: item.folio_item_id, reason }); }, dialogError));
      items.append(line);
    });
    const bill = details.bill;
    if (bill) {
      const totals = document.createElement('div'); totals.className = 'rb-live-folio-totals';
      [['Subtotal', bill.subtotal], ['Discount', bill.discount], ['Receipt fee', bill.receipt_fee], ['Total', bill.total], ['Verified payments', details.paid], ['Balance due', details.balance]].forEach(([label, value]) => {
        const row = document.createElement('div'); if (label === 'Balance due') row.className = 'rb-live-folio-balance';
        const name = document.createElement('span'); name.textContent = label;
        const amount = document.createElement('strong'); amount.textContent = money(value); row.append(name, amount); totals.append(row);
      });
      dialog.append(totals);
    }
    if (Number(details.pending_amount) > 0) { const pending = document.createElement('p'); pending.className = 'rb-live-folio-notice'; pending.textContent = `Pending verification: ${money(details.pending_amount)}. Pending payments are not deducted from the balance.`; dialog.append(pending); }
    let catalog = null;
    if (canChange) {
      const catalogResponse = await fetch('../../../backend/api/folio.php'); catalog = await catalogResponse.json();
      if (!catalogResponse.ok) throw new Error(catalog.message || 'Could not load bill options.');
      const options = document.createElement('div'); options.className = 'rb-live-folio-options';
      const receipt = document.createElement('select'); receipt.setAttribute('aria-label', 'Receipt type');
      const physicalFee = catalog.physical_receipt_fee_percent;
      const physicalLabel = physicalFee === null ? 'Physical receipt (fee unavailable)' : `Physical receipt (+${Number(physicalFee)}%)`;
      [['digital','Digital receipt'],['physical',physicalLabel]].forEach(([value,label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; option.selected = details.bill?.receipt_type === value; if (value === 'physical' && physicalFee === null) option.disabled = true; receipt.append(option); });
      const receiptGroup = document.createElement('div'); receiptGroup.className = 'rb-live-folio-option';
      const receiptLabel = document.createElement('label'); receiptLabel.textContent = 'Receipt type'; receiptLabel.append(receipt);
      receiptGroup.append(receiptLabel, actionButton('Save receipt option', () => changeFolio({ action: 'receipt', receipt_type: receipt.value }), dialogError)); options.append(receiptGroup);
      if (Number(details.bill?.discount) === 0) {
        const discount = document.createElement('select'); discount.setAttribute('aria-label','Discount');
        catalog.discounts.filter(item => item.is_active).forEach(item => { const option = document.createElement('option'); option.value = item.discount_type_id; option.textContent = item.discount_name; discount.append(option); });
        if (discount.options.length) {
          const discountGroup = document.createElement('div'); discountGroup.className = 'rb-live-folio-option';
          const discountLabel = document.createElement('label'); discountLabel.textContent = 'Discount'; discountLabel.append(discount);
          discountGroup.append(discountLabel, actionButton('Apply verified discount', async () => { if (await askConfirm('Apply this verified discount? One discount is allowed per bill.')) return changeFolio({ action: 'discount', discount_id: discount.value }); }, dialogError)); options.append(discountGroup);
        }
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
      const form = document.createElement('form'); form.className = 'rb-live-folio-payment';
      const heading = document.createElement('h3'); heading.textContent = 'Record desk payment'; form.append(heading);
      const method = document.createElement('select'); method.setAttribute('aria-label','Payment method');
      const field = (label, control) => { const wrapper = document.createElement('label'); wrapper.textContent = label; wrapper.append(control); form.append(wrapper); return wrapper; };
      [['cash','Cash'],['card','Credit Card'],['debit','Debit Card']].forEach(([value,label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; method.append(option); }); field('Payment method', method);
      const amount = document.createElement('input'); amount.type = 'number'; amount.min = '0.01'; amount.max = String(details.balance); amount.step = '0.01'; amount.value = String(details.balance); amount.required = true; amount.setAttribute('aria-label','Payment amount'); field('Amount', amount);
      const tendered = document.createElement('input'); tendered.type = 'number'; tendered.min = '0.01'; tendered.step = '0.01'; tendered.placeholder = 'Enter cash received'; tendered.setAttribute('aria-label','Cash received'); tendered.required = true; const tenderedField = field('Cash received', tendered);
      const reference = document.createElement('input'); reference.type = 'text'; reference.maxLength = 100; reference.placeholder = 'Optional'; reference.setAttribute('aria-label','Payment reference'); field('Reference', reference);
      method.addEventListener('change', () => { tenderedField.hidden = method.value !== 'cash'; tendered.required = method.value === 'cash'; });
      const submit = document.createElement('button'); submit.type = 'submit'; submit.className = 'rb-button rb-live-folio-primary'; submit.textContent = 'Record payment'; form.append(submit);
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
        if (Number(details.balance) === 0) dialog.append(actionButton('Complete checkout', async () => { if (await askConfirm('Complete checkout and issue the receipt?')) { await changeBooking('checkout', booking); dialog.close(); } }, dialogError));
      }
    }
    if (details.status === 'Completed') {
      const response = await fetch(`../../../backend/api/bookings.php?action=receipt&reservation_id=${encodeURIComponent(details.reservation_id)}`);
      const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Could not load receipt.');
      const receipt = document.createElement('p'); receipt.textContent = `Receipt ${result.receipt.receipt_number} · Final total ${money(result.receipt.final_total)}`; dialog.append(receipt);
    }
    dialog.addEventListener('close', () => dialog.remove()); document.body.append(dialog); dialog.showModal();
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
            if (!await askConfirm(expiredProof ? 'Verify this payment and restore the booking if the original room and reserved add-ons are available?' : 'Confirm that you checked this payment?')) return;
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
            const reason = await askInput('Reason for rejecting this payment:'); if (!reason?.trim()) return;
            const body = new URLSearchParams({ action:'verify', decision:'reject', reason, csrf:paymentSection.dataset.csrf, payment_id:payment.payment_id, reservation_id:payment.reservation_id });
            const response = await fetch('../../../backend/api/payments.php',{method:'POST',body}); const result = await response.json();
            if (!response.ok) throw new Error(result.message || 'Could not reject payment.');
            await Promise.all([loadPayments(),load()]); paymentStatus.textContent = result.message;
          }, paymentStatus));
          if (expiredProof && !payment.late_reviewed_at) actions.append(actionButton('Confirm funds received', async () => {
            if (!await askConfirm('Have you confirmed that the hotel received this payment? This does not record a refund.')) return;
            const note = await askInput('How did you confirm the payment was received?'); if (!note?.trim()) return;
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
            const reason = await askInput('Why is the original room or reserved add-on unavailable?'); if (!reason?.trim()) return;
            if (!await askConfirm(`Authorize a full refund of ${money(payment.amount)}? The booking cannot be restored while this authorization is active. No refund is recorded yet.`)) return;
            await refundAction('authorize_refund', reason);
          }, paymentStatus));
          else {
            actions.append(actionButton('Record completed refund', async () => {
              const reference = await askInput('Completed refund transaction reference:'); if (!reference?.trim()) return;
              const reason = await askInput('Refund reason:'); if (!reason?.trim()) return;
              if (!await askConfirm(`Confirm that the full ${money(payment.amount)} has actually been returned to the guest?`)) return;
              await refundAction('record_refund', reason, reference);
            }, paymentStatus));
            actions.append(actionButton('Cancel refund authorization', async () => {
              if (!await askConfirm('Cancel authorization only if no refund has been sent. Continue?')) return;
              const reason = await askInput('Reason for cancelling the authorization:'); if (!reason?.trim()) return;
              await refundAction('cancel_refund_authorization', reason);
            }, paymentStatus));
          }
        }
        styleQueueActions(actions); row.append(actions); paymentRows.append(row);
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
      const statusCards = [['Pending', 'Pending'], ['Confirmed', 'Confirmed'], ['In-house', 'Checked-In'], ['Checkout review', 'To Be Reviewed']];
      const activeCount = data.reservations.filter(item => statusCards.some(([, state]) => item.status === state)).length;
      statusCards.forEach(([label, state]) => {
        const col = document.createElement('div'); col.className = 'col-6 col-xl-3';
        const card = document.createElement('article'); card.className = 'rb-kpi';
        const number = data.reservations.filter(item => item.status === state).length;
        const percentage = activeCount ? Math.round(number / activeCount * 100) : 0;
        const info = document.createElement('div'); info.className = 'rb-kpi-info';
        const heading = document.createElement('span'); heading.className = 'rb-kpi-label'; heading.textContent = label;
        const detail = document.createElement('small'); detail.textContent = `${percentage}% of active bookings`;
        info.append(heading, detail);
        const ring = document.createElement('div'); ring.className = 'rb-kpi-ring';
        ring.style.setProperty('--ring-progress', `${percentage}%`);
        const count = document.createElement('strong'); count.textContent = String(number);
        ring.append(count); card.append(info, ring); col.append(card); kpis.append(col);
      });
      data.reservations.forEach((booking) => {
        const row = document.createElement('tr');
        row.dataset.status = booking.status;
        row.dataset.startDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(booking.scheduled_start));
        row.dataset.search = `${booking.booking_reference} ${booking.guest_name} ${booking.room_number} ${booking.room_type}`.toLowerCase();
        [booking.booking_reference, booking.guest_name, `Room ${booking.room_number} · ${booking.room_type}`, `${date(booking.scheduled_start)} – ${date(booking.scheduled_end)}`, booking.payment_option === 'qrph' ? (Number(booking.pending_amount) > 0 ? 'QRPh awaiting verification' : 'QRPh') : 'Pay at hotel', `${money(booking.total)} / ${money(booking.balance)}`, booking.display_status].forEach((value, index) => {
          const cell = document.createElement('td');
          cell.dataset.label = ['Reference', 'Guest', 'Room', 'Stay', 'Payment', 'Total / Balance', 'Status'][index];
          if (index === 6) {
            const badge = document.createElement('span');
            badge.className = `rb-status rb-status-${booking.status.toLowerCase().replace(/[^a-z]+/g, '-')}`;
            badge.textContent = value;
            cell.append(badge);
          } else cell.textContent = value;
          row.append(cell);
        });
        const actions = document.createElement('td');
        actions.append(actionButton('Details', () => showDetails(booking)));
        if (booking.status === 'Pending') actions.append(actionButton('Confirm', async () => { if (await askConfirm('Confirm this fully paid reservation?')) await changeBooking('confirm', booking); }));
        if (booking.status === 'Confirmed') actions.append(actionButton('Check in', async () => { if (await askConfirm('Check in this guest?')) await changeBooking('check_in', booking); }));
        if (['Pending','Confirmed'].includes(booking.status)) actions.append(actionButton('Cancel', async () => {
          if (Number(booking.paid) > 0 && !await askConfirm('Verified payments are not automatically refunded. Continue?')) return;
          const reason = await askInput('Cancellation reason:'); if (reason?.trim()) await changeBooking('cancel', booking, { reason });
        }));
        if (['Pending','Confirmed','Checked-In','To Be Reviewed'].includes(booking.status)) actions.append(actionButton('Guests', async () => {
          const adults = await askInput('Number of adults:', String(booking.adults)); if (adults === null) return;
          const children = await askInput('Child ages in years, separated by commas (leave blank if none):', ''); if (children === null) return;
          const ages = children.trim() ? children.split(',').map(age => age.trim()) : [];
          if (!/^\d+$/.test(adults.trim()) || ages.some(age => !/^\d+$/.test(age))) throw new Error('Enter whole-number guest counts and ages.');
          await changeBooking('guests', booking, { adults: adults.trim(), ages });
        }));
        if (booking.status === 'Checked-In') actions.append(actionButton('Add hours', async () => {
          const response = await fetch('../../../backend/api/bookings.php?action=hourly_rate');
          const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Could not load the hourly rate.');
          const hours = await askInput(`Additional hours (1–24) at ${money(result.hourly_rate)} per hour:`, '1'); if (hours === null) return;
          if (!/^[1-9]\d*$/.test(hours.trim()) || Number(hours) > 24) throw new Error('Enter 1 to 24 whole hours.');
          const checkout = new Date(new Date(booking.scheduled_end).getTime() + Number(hours) * 3600000);
          const charge = Number(hours) * Number(result.hourly_rate);
          if (!await askConfirm(`Extend checkout to ${date(checkout)}?\nHourly charge: ${money(charge)} before any bill adjustments.`)) return;
          const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
          await changeBooking('extend_hours', booking, { hours: hours.trim(), expected_rate: String(result.hourly_rate), operation_key: key });
        }));
        if (['Confirmed','Checked-In','To Be Reviewed'].includes(booking.status) && booking.package_code === 'OVERNIGHT') actions.append(actionButton('Extend nights', async () => {
          const nights = await askInput('Additional nights:', '1'); if (nights === null) return;
          if (!/^[1-9]\d*$/.test(nights.trim())) throw new Error('Enter a valid number of nights.');
          await changeBooking('extend', booking, { nights: nights.trim() });
        }));
        if (booking.status === 'To Be Reviewed' && booking.early_checkout_status === 'requested') {
          actions.append(actionButton('Approve early checkout', async () => { if (await askConfirm('Approve this early checkout request?')) await changeBooking('review_early', booking, { approve: 'true', reason: '' }); }));
          actions.append(actionButton('Decline early checkout', async () => { const reason = await askInput('Reason for declining:'); if (reason?.trim()) await changeBooking('review_early', booking, { approve: 'false', reason }); }));
        }
        styleQueueActions(actions);
        const actionGroup = actions.firstElementChild;
        const actionMenu = document.createElement('details'); actionMenu.className = 'rb-booking-actions-menu';
        const actionHeading = document.createElement('summary'); actionHeading.textContent = 'Actions';
        actionMenu.append(actionHeading, actionGroup); actions.append(actionMenu);
        actions.className = 'rb-booking-actions-cell'; row.append(actions);
        rows.append(row);
      });
      filterRows();
      status.textContent = data.reservations.length ? `${data.reservations.length} reservations` : 'No reservations yet.';
    } catch (error) { status.textContent = error.message || 'Could not load reservations.'; }
  }
  document.getElementById('live-reservations-refresh').addEventListener('click', load);
  document.getElementById('qr-payments-refresh').addEventListener('click', () => { targetPayment = null; loadPayments(); });
  paymentMore.addEventListener('click', () => loadPayments(true));
  load();
  loadPayments();
  if (targetReservation && !targetPayment) showDetails({ reservation_id:targetReservation }).catch(error => { status.textContent = error.message; });
  updateWalkinFields();
})();
