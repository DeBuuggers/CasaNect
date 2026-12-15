(() => {
  const rows = document.getElementById('live-reservations-rows');
  const status = document.getElementById('live-reservations-status');
  const money = value => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(value));
  const paymentReference = payment => {
    const reference = String(payment.reference_number || '').trim();
    return reference || (['cash', 'card', 'debit'].includes(payment.method) ? 'Not Provided' : '');
  };
  const date = value => new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  const paymentSection = document.querySelector('[data-qr-payments]');
  const paymentRows = document.getElementById('qr-payments-rows');
  const paymentStatus = document.getElementById('qr-payments-status');
  const paymentMore = document.getElementById('qr-payments-more');
  let currentPaymentDialog = null;
  let paymentCursor = null;
  const initialParams = new URLSearchParams(location.search);
  let targetPayment = /^\d+$/.test(initialParams.get('payment_id') || '') ? initialParams.get('payment_id') : null;
  const targetReservation = /^\d+$/.test(initialParams.get('reservation_id') || '') ? initialParams.get('reservation_id') : null;
  let pendingTargetReservation = targetReservation;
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
  function updateGuestCapacity(changed = '') {
    const adults = walkin.elements.adults, children = walkin.elements.children_count;
    const capacity = Number(walkin.elements.room_id.selectedOptions[0]?.dataset.capacity);
    const validCapacity = Number.isInteger(capacity) && capacity > 0;
    adults.disabled = children.disabled = !validCapacity;
    document.getElementById('walkin-capacity').textContent = validCapacity
      ? `Maximum ${capacity} ${capacity === 1 ? 'guest' : 'guests'}, including adults and children.`
      : walkin.elements.room_id.value ? 'Room capacity is unavailable. Please reload the room list.' : 'Select a room to see its guest capacity.';
    if (!validCapacity) return;
    let adultCount = Math.max(1, Math.min(capacity, Number.parseInt(adults.value, 10) || 1));
    let childCount = Math.max(0, Number.parseInt(children.value, 10) || 0);
    if (changed === 'adults') adultCount = Math.min(adultCount, Math.max(1, capacity - childCount));
    else childCount = Math.min(childCount, capacity - adultCount);
    if (adults.value !== '' || changed !== 'adults') adults.value = String(adultCount);
    if (children.value !== '' || changed !== 'children') children.value = String(childCount);
    adults.max = String(capacity - childCount);
    children.max = String(capacity - adultCount);
    renderChildAges();
  }
  walkin.elements.room_id.addEventListener('change', () => updateGuestCapacity());
  walkin.elements.adults.addEventListener('input', () => updateGuestCapacity('adults'));
  walkin.elements.children_count.addEventListener('input', () => updateGuestCapacity('children'));
  [walkin.elements.adults, walkin.elements.children_count].forEach(input => input.addEventListener('blur', () => updateGuestCapacity()));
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
  const reservationFilterDropdowns = [];
  filters.querySelectorAll('select').forEach(select => {
    const wrapper = document.createElement('div'); wrapper.className = 'rb-filter-dropdown';
    const trigger = document.createElement('button'); trigger.type = 'button'; trigger.className = 'rb-filter-trigger';
    trigger.setAttribute('aria-label', select.closest('label').querySelector('span').textContent);
    trigger.setAttribute('aria-haspopup', 'listbox'); trigger.setAttribute('aria-expanded', 'false');
    const value = document.createElement('span'), arrow = document.createElement('span'); arrow.className = 'rb-filter-chevron'; arrow.setAttribute('aria-hidden', 'true');
    trigger.append(value, arrow);
    const menu = document.createElement('div'); menu.className = 'rb-filter-menu'; menu.setAttribute('role', 'listbox'); menu.hidden = true;
    wrapper.append(trigger, menu); select.after(wrapper); select.hidden = true;
    const close = () => { menu.hidden = true; trigger.setAttribute('aria-expanded', 'false'); };
    const render = () => {
      value.textContent = select.selectedOptions[0]?.textContent || '';
      menu.replaceChildren();
      [...select.options].forEach(option => {
        const item = document.createElement('button'); item.type = 'button'; item.setAttribute('role', 'option'); item.setAttribute('aria-selected', String(option.selected)); item.textContent = option.textContent;
        item.addEventListener('click', () => { select.value = option.value; select.dispatchEvent(new Event('change', { bubbles: true })); close(); trigger.focus(); });
        menu.append(item);
      });
    };
    trigger.addEventListener('click', () => {
      const opening = menu.hidden; reservationFilterDropdowns.forEach(dropdown => dropdown.close());
      if (opening) { render(); menu.hidden = false; trigger.setAttribute('aria-expanded', 'true'); }
    });
    wrapper.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !menu.hidden) { event.preventDefault(); close(); trigger.focus(); }
      if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
        event.preventDefault();
        if (menu.hidden) { render(); menu.hidden = false; trigger.setAttribute('aria-expanded', 'true'); }
        const items = [...menu.querySelectorAll('button')], current = items.indexOf(document.activeElement);
        if (items.length) items[(current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
      }
    });
    select.addEventListener('change', render);
    reservationFilterDropdowns.push({ close, render }); render();
  });
  document.addEventListener('click', event => { if (!event.target.closest('.rb-filter-dropdown')) reservationFilterDropdowns.forEach(dropdown => dropdown.close()); });
  let reservationPage = 1;
  const pagePrevious = document.getElementById('reservation-page-prev');
  const pageNext = document.getElementById('reservation-page-next');
  function filterRows() {
    const search = filters.elements.search.value.trim().toLowerCase(), selected = filters.elements.status.value, view = filters.elements.view.value;
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const allRows = [...rows.querySelectorAll('tr')];
    const matching = allRows.filter(row => {
      const outsideView = view === 'arrivals' ? row.dataset.startDate !== today || !['Pending', 'Confirmed'].includes(row.dataset.status) : view === 'inhouse' ? !['Checked-In', 'To Be Reviewed'].includes(row.dataset.status) : false;
      return !(outsideView || (selected && row.dataset.status !== selected) || (search && !row.dataset.search.includes(search)));
    });
    const size = 10, pages = Math.max(1, Math.ceil(matching.length / size));
    reservationPage = Math.min(reservationPage, pages);
    const start = (reservationPage - 1) * size;
    const visible = new Set(matching.slice(start, start + size));
    allRows.forEach(row => { row.hidden = !visible.has(row); });
    document.querySelector('.rb-booking-list').hidden = matching.length === 0;
    document.getElementById('reservation-empty').hidden = matching.length !== 0;
    document.getElementById('reservation-pagination').hidden = matching.length === 0;
    document.getElementById('reservation-page-info').textContent = matching.length ? `Showing ${start + 1}–${Math.min(start + size, matching.length)} of ${matching.length}` : 'No matching reservations';
    document.getElementById('reservation-page-number').textContent = `${reservationPage} / ${pages}`;
    pagePrevious.disabled = reservationPage <= 1; pageNext.disabled = reservationPage >= pages;
  }
  const resetReservationPage = () => { reservationPage = 1; filterRows(); };
  const clearReservationSearch = document.getElementById('reservation-search-clear');
  const updateReservationSearchClear = () => { clearReservationSearch.hidden = !filters.elements.search.value; };
  filters.elements.search.addEventListener('input', updateReservationSearchClear);
  clearReservationSearch.addEventListener('click', () => {
    filters.elements.search.value = '';
    filters.elements.search.dispatchEvent(new Event('input', { bubbles: true }));
    filters.elements.search.focus();
  });
  updateReservationSearchClear();
  filters.addEventListener('input', resetReservationPage);
  filters.addEventListener('change', resetReservationPage);
  filters.addEventListener('submit', event => event.preventDefault());
  filters.addEventListener('reset', () => setTimeout(() => { reservationFilterDropdowns.forEach(dropdown => { dropdown.close(); dropdown.render(); }); updateReservationSearchClear(); resetReservationPage(); }));
  pagePrevious.addEventListener('click', () => { reservationPage--; filterRows(); });
  pageNext.addEventListener('click', () => { reservationPage++; filterRows(); });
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
      roomData.rooms.filter(room => room.is_active && room.status !== 'Out of Service').forEach(room => { const option = document.createElement('option'); const type = roomData.types.find(item => String(item.room_type_id) === String(room.room_type_id)); option.value = room.room_id; option.textContent = `Room ${room.room_number} · ${room.type_name}`; if (type) option.dataset.capacity = type.max_occupancy; roomSelect.append(option); });
      guestSelect.querySelectorAll('option:not(:first-child)').forEach(option => option.remove());
      walkinGuests = guests.filter(guest => !guest.is_archived);
      walkinGuests.forEach(guest => { const option = document.createElement('option'); option.value = guest.guest_id; option.textContent = `${guest.first_name} ${guest.last_name} · ${guest.phone}`; guestSelect.append(option); });
      roomSelect.value = [...roomSelect.options].some(option => option.value === selectedRoom) ? selectedRoom : '';
      guestSelect.value = [...guestSelect.options].some(option => option.value === selectedGuest) ? selectedGuest : '';
      if (selectedGuest && !guestSelect.value) ['first_name','last_name','phone','email'].forEach(name => { walkin.elements[name].value = ''; });
      walkinDropdowns.forEach(dropdown => dropdown.render());
      updateWalkinFields();
      updateGuestCapacity();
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
    if (walkin.elements.adults.disabled) { walkinStatus.textContent = 'Room capacity is unavailable. Please reload the room list.'; return; }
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
      walkin.reset(); renderChildAges(); updateWalkinFields(); updateGuestCapacity(); await Promise.all([load(), loadWalkinOptions()]); walkinStatus.textContent = `Reservation created: ${result.booking.p_booking_reference}.`;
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
  async function showReservationGuests(booking) {
    const response = await fetch(`../../../backend/api/bookings.php?action=detail&reservation_id=${encodeURIComponent(booking.reservation_id)}`, { cache: 'no-store' });
    const result = await response.json();
    if (!response.ok || !result.booking) throw new Error(result.message || 'Could not load guests.');
    const details = result.booking;
    const adults = Number(details.adults) || 0;
    const ages = Array.isArray(details.child_ages) ? details.child_ages : [];
    const dialog = document.createElement('dialog'); dialog.className = 'rb-guests-dialog'; dialog.setAttribute('aria-labelledby', 'rb-guests-title');
    const shell = document.createElement('div'); shell.className = 'rb-guests-dialog-scroll';
    const header = document.createElement('header'); header.className = 'rb-guests-header';
    const heading = document.createElement('div'), eyebrow = document.createElement('p'), title = document.createElement('h2'), caption = document.createElement('p');
    eyebrow.className = 'rb-guests-eyebrow'; eyebrow.textContent = 'RESERVATION DETAILS';
    title.id = 'rb-guests-title'; title.append('Reservation ', Object.assign(document.createElement('em'), { textContent: 'Guests' }));
    caption.textContent = `${details.booking_reference} · Room ${details.room_number}`;
    heading.append(eyebrow, title, caption);
    const close = document.createElement('button'); close.type = 'button'; close.className = 'rb-guests-close'; close.setAttribute('aria-label', 'Close guest list'); close.textContent = '×'; close.addEventListener('click', () => dialog.close());
    header.append(heading, close); shell.append(header);
    const counts = document.createElement('div'); counts.className = 'rb-guests-counts';
    [[adults, adults === 1 ? 'Adult' : 'Adults'], [ages.length, ages.length === 1 ? 'Child' : 'Children']].forEach(([count, label]) => { const item = document.createElement('div'), number = document.createElement('strong'), text = document.createElement('span'); number.textContent = count; text.textContent = label; item.append(number, text); counts.append(item); });
    shell.append(counts);
    const list = document.createElement('div'); list.className = 'rb-guests-list';
    const addRow = (initial, label, value) => { const row = document.createElement('div'), icon = document.createElement('span'), copy = document.createElement('div'), name = document.createElement('strong'), note = document.createElement('small'); row.className = 'rb-guests-row'; icon.className = 'rb-guests-icon'; icon.setAttribute('aria-hidden', 'true'); icon.textContent = initial; name.textContent = label; note.textContent = value; copy.append(name, note); row.append(icon, copy); list.append(row); };
    addRow('G', details.guest_name || 'Not Provided', 'Primary Guest');
    if (adults > 1) addRow('A', `${adults - 1} Additional ${adults - 1 === 1 ? 'Adult' : 'Adults'}`, 'Names are not collected during booking');
    ages.forEach((age, index) => { const years = Number(age); const label = Number.isInteger(years) && years >= 0 ? (years === 0 ? 'Under 1 year old' : `${years} ${years === 1 ? 'year' : 'years'} old`) : 'Age Not Provided'; addRow('C', `Child ${index + 1}`, label); });
    shell.append(list); dialog.append(shell); document.body.append(dialog);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.showModal();
  }
  function reservationDialog(message, initialValue = null) {
    return new Promise(resolve => {
      const isInput = initialValue !== null;
      const dialog = document.createElement('dialog'); dialog.className = 'rb-prompt-dialog';
      const title = document.createElement('h2');
      const emphasis = document.createElement('em'); emphasis.textContent = isInput ? 'Details' : 'Confirm';
      title.append(document.createTextNode(isInput ? 'Enter ' : 'Please '), emphasis);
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
  function showReservationError(message) {
    const dialog = document.createElement('dialog'); dialog.className = 'rb-prompt-dialog'; dialog.setAttribute('aria-labelledby', 'rb-extension-error-title');
    const title = document.createElement('h2'); title.id = 'rb-extension-error-title'; title.append('Unable to ', Object.assign(document.createElement('em'), { textContent: 'Extend' }));
    const description = document.createElement('p'); description.textContent = message; description.setAttribute('role', 'alert');
    const actions = document.createElement('div'); actions.className = 'rb-prompt-actions';
    const close = document.createElement('button'); close.type = 'button'; close.className = 'rb-prompt-primary'; close.textContent = 'Okay'; close.addEventListener('click', () => dialog.close());
    actions.append(close); dialog.append(title, description, actions); document.body.append(dialog);
    dialog.addEventListener('close', () => dialog.remove(), { once: true }); dialog.showModal(); close.focus();
  }
  function styleQueueActions(cell) {
    const group = document.createElement('div');
    group.className = 'rb-queue-actions';
    const tones = {
      'Confirm': 'positive', 'Check in': 'positive', 'Approve early checkout': 'positive',
      'Approve': 'positive', 'Restore Booking': 'positive', 'Confirm Funds Received': 'positive', 'Record Completed Refund': 'positive',
      'Cancel': 'danger', 'Reject': 'danger', 'Decline early checkout': 'danger', 'Cancel Refund Authorization': 'danger',
      'Guests': 'info', 'Add hours': 'info', 'Extend nights': 'info', 'Authorize Full Refund': 'attention'
    };
    Array.from(cell.children).forEach(element => {
      const tone = tones[element.textContent.trim()];
      if (tone) element.classList.add(`rb-action-${tone}`);
      group.append(element);
    });
    cell.append(group);
  }
  function setupFolioAddonDropdown(select, dialog) {
    const wrapper = document.createElement('div'); wrapper.className = 'rb-folio-dropdown';
    const trigger = document.createElement('button'); trigger.type = 'button'; trigger.className = 'rb-folio-dropdown-trigger'; trigger.disabled = select.disabled; trigger.setAttribute('aria-label', select.getAttribute('aria-label') || 'Choose Add-On'); trigger.setAttribute('aria-haspopup', 'listbox'); trigger.setAttribute('aria-expanded', 'false');
    const value = document.createElement('span'), arrow = document.createElement('span'); arrow.className = 'rb-folio-dropdown-arrow'; arrow.setAttribute('aria-hidden', 'true'); trigger.append(value, arrow); wrapper.append(trigger); select.after(wrapper); select.hidden = true;
    const menu = document.createElement('div'); menu.className = 'rb-folio-dropdown-menu'; menu.setAttribute('role', 'listbox'); menu.hidden = true; dialog.append(menu);
    const close = () => { menu.hidden = true; trigger.setAttribute('aria-expanded', 'false'); };
    const render = () => { value.textContent = select.selectedOptions[0]?.textContent || 'Select an Add-On'; menu.replaceChildren(); [...select.options].forEach(option => { const item = document.createElement('button'); item.type = 'button'; item.textContent = option.textContent; item.disabled = option.disabled; item.setAttribute('role', 'option'); item.setAttribute('aria-selected', String(option.selected)); item.addEventListener('click', () => { select.value = option.value; select.dispatchEvent(new Event('change', { bubbles: true })); close(); trigger.focus(); }); menu.append(item); }); };
    const show = () => { render(); menu.hidden = false; trigger.setAttribute('aria-expanded', 'true'); const rect = trigger.getBoundingClientRect(), bounds = dialog.getBoundingClientRect(), width = Math.min(Math.max(rect.width, 240), bounds.width - 24); menu.style.width = `${width}px`; menu.style.left = `${Math.max(bounds.left + 12, Math.min(rect.left, bounds.right - width - 12))}px`; const below = bounds.bottom - rect.bottom, above = rect.top - bounds.top, up = below < Math.min(menu.scrollHeight, 240) + 8 && above > below; menu.style.maxHeight = `${Math.max(70, Math.min(240, (up ? above : below) - 12))}px`; menu.style.top = up ? 'auto' : `${rect.bottom + 6}px`; menu.style.bottom = up ? `${window.innerHeight - rect.top + 6}px` : 'auto'; };
    trigger.addEventListener('click', () => menu.hidden ? show() : close());
    const keyboard = event => { if (event.key === 'Escape' && !menu.hidden) { event.preventDefault(); event.stopPropagation(); close(); trigger.focus(); } else if (['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); if (menu.hidden) show(); const options = [...menu.querySelectorAll('button:not(:disabled)')], index = options.indexOf(document.activeElement); if (options.length) options[index < 0 ? (event.key === 'ArrowDown' ? 0 : options.length - 1) : (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length].focus(); } else if (event.key === 'Tab') close(); };
    wrapper.addEventListener('keydown', keyboard); menu.addEventListener('keydown', keyboard); select.addEventListener('change', render);
    dialog.addEventListener('click', event => { if (!wrapper.contains(event.target) && !menu.contains(event.target)) close(); }); dialog.addEventListener('scroll', event => { if (!menu.contains(event.target)) close(); }, true); render();
  }
  async function showDetails(booking, extraActions = null) {
    const response = await fetch(`../../../backend/api/bookings.php?action=detail&reservation_id=${encodeURIComponent(booking.reservation_id)}`);
    const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Could not load booking.');
    const details = result.booking, dialog = document.createElement('dialog'); dialog.className = 'rb-live-folio';
    dialog.setAttribute('aria-labelledby', 'live-folio-title');
    const header = document.createElement('header'); header.className = 'rb-live-folio-header';
    const eyebrow = document.createElement('p'); eyebrow.className = 'rb-live-folio-eyebrow'; eyebrow.textContent = 'RESERVATION DETAILS';
    const title = document.createElement('h2'); title.id = 'live-folio-title'; title.textContent = `Booking ${details.booking_reference}`;
    const summary = document.createElement('div'); summary.className = 'rb-live-folio-summary';
    [['Name:', details.guest_name || 'Not Provided'], ['Room:', details.room_number ? `Room ${details.room_number}` : 'Not Provided'], ['Status:', details.display_status || details.status || 'Not Provided']].forEach(([label, value]) => { const row = document.createElement('div'), pill = document.createElement('span'), text = document.createElement('strong'); row.className = 'rb-live-folio-summary-row'; pill.textContent = label; text.textContent = value; row.append(pill, text); summary.append(row); });
    const closeTop = document.createElement('button'); closeTop.type = 'button'; closeTop.className = 'rb-live-folio-close'; closeTop.setAttribute('aria-label', 'Close booking details'); closeTop.textContent = '×'; closeTop.addEventListener('click', () => dialog.close());
    header.append(eyebrow, title, summary, closeTop); dialog.append(header);
    if (details.scheduled_start || details.scheduled_end) {
      const stay = document.createElement('section'); stay.className = 'rb-live-folio-stay';
      [['Check-In', details.scheduled_start], ['Check-Out', details.scheduled_end]].forEach(([label, value]) => {
        const block = document.createElement('div'), caption = document.createElement('span'), date = document.createElement('strong');
        caption.textContent = label; const parsed = value ? new Date(value) : null;
        date.textContent = parsed && !Number.isNaN(parsed.getTime()) ? parsed.toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' }) : 'Not Provided';
        block.append(caption, date); stay.append(block);
      });
      dialog.append(stay);
    }
    if (extraActions?.children.length) {
      const actionsSection = document.createElement('section'); actionsSection.className = 'rb-live-reservation-actions';
      const actionsTitle = document.createElement('h3'); actionsTitle.textContent = 'Reservation Actions';
      extraActions.onclick = event => { if (event.target.closest('button')) dialog.close(); };
      actionsSection.append(actionsTitle, extraActions); dialog.append(actionsSection);
    }
    if (details.status === 'Cancelled' && details.cancellation_reason) {
      const notice = document.createElement('div'); notice.className = 'rb-cancellation-notice';
      const label = document.createElement('strong'); label.textContent = 'Cancellation Reason';
      const reason = document.createElement('p'); reason.textContent = details.cancellation_reason;
      notice.append(label, reason); dialog.append(notice);
    }
    const dialogError = document.createElement('p'); dialogError.setAttribute('role', 'alert'); dialog.append(dialogError);
    if (['Pending', 'Confirmed'].includes(details.status) && details.scheduled_end && new Date(details.scheduled_end) > new Date() && details.payments?.some(payment => ['verified', 'refunded'].includes(payment.status))) {
      const roomResponse = await fetch('../../../backend/api/rooms.php');
      if (roomResponse.ok) {
        const roomData = await roomResponse.json();
        const room = roomData.rooms.find(item => String(item.room_number) === String(details.room_number));
        const resolvingRoomIssue = initialParams.get('room_issue') === '1' && String(details.reservation_id) === targetReservation;
        if (roomData.can_manage && room && (resolvingRoomIssue || ![true, 1, '1', 't', 'true'].includes(room.is_active) || room.status === 'Out of Service')) {
          const section = document.createElement('section'); section.className = 'rb-live-reservation-actions';
          const label = document.createElement('h3'); label.textContent = 'Room Unavailable · Payments'; section.append(label);
          details.payments.filter(payment => ['verified', 'refunded'].includes(payment.status)).forEach(payment => {
            const row = document.createElement('div'); row.className = 'rb-live-folio-item';
            const description = document.createElement('span'); description.textContent = `${({ cash: 'Cash', card: 'Credit Card', debit: 'Debit Card', qrph: 'QR Code Payment' })[payment.method] || payment.method} · ${money(payment.amount)}`;
            const control = actionButton(payment.status === 'refunded' ? 'Refunded' : 'Refund', async () => {
              if (!await askConfirm('Has this payment already been returned to the guest? This records the completed refund; it does not transfer money or cancel the reservation.')) return;
              const body = new URLSearchParams({ action: 'refund_unavailable_room', csrf: paymentSection.dataset.csrf, reservation_id: details.reservation_id, payment_id: payment.payment_id, room_issue: String(resolvingRoomIssue) });
              const response = await fetch('../../../backend/api/payments.php', { method: 'POST', body });
              const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Could not record the refund.');
              dialog.close(); await Promise.all([load(), loadPayments()]); status.textContent = result.message; await showDetails(booking);
            }, dialogError);
            control.disabled = payment.status === 'refunded'; row.append(description, control); section.append(row);
          });
          dialog.append(section);
        }
      }
    }
    const heading = document.createElement('h3'); heading.className = 'rb-live-folio-section-title'; heading.textContent = 'Folio Items'; dialog.append(heading);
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
      const description = document.createElement('span'); description.className = 'rb-folio-description';
      const itemTitle = document.createElement('span'); itemTitle.textContent = item.description; description.append(itemTitle);
      const quantity = document.createElement('small'); quantity.textContent = `Quantity: ${item.quantity}`; description.append(quantity);
      const amount = document.createElement('strong'); amount.textContent = money(item.line_total);
      line.append(description, amount);
      const hourlyExtension = item.type === 'extension' && item.description.startsWith('Hourly extension (');
      if (canChange && !hourlyExtension) line.append(actionButton('Void', async () => { const reason = await askInput('Reason for voiding this line:'); if (reason?.trim()) await changeFolio({ action: 'void', folio_item_id: item.folio_item_id, reason }); }, dialogError));
      items.append(line);
    });
    if (!items.children.length) { const empty = document.createElement('p'); empty.className = 'rb-live-folio-empty'; empty.textContent = 'No active bill items.'; items.append(empty); }
    const bill = details.bill;
    let totals = null;
    if (bill) {
      totals = document.createElement('div'); totals.className = 'rb-live-folio-totals';
      [['Subtotal', bill.subtotal], ['Discount', bill.discount], ['Receipt Fee', bill.receipt_fee], ['Total', bill.total], ['Verified Payments', details.paid], ['Balance Due', details.balance]].forEach(([label, value]) => {
        const row = document.createElement('div'); if (label === 'Balance Due') row.className = 'rb-live-folio-balance';
        const name = document.createElement('span'); name.textContent = label;
        const amount = document.createElement('strong'); amount.textContent = money(value); row.append(name, amount); totals.append(row);
      });
    }
    if (Number(details.pending_amount) > 0) { const pending = document.createElement('p'); pending.className = 'rb-live-folio-notice'; pending.textContent = `Pending verification: ${money(details.pending_amount)}. Approve the payment in the Payments section to apply it to the balance.`; dialog.append(pending); }
    const savedDiscount = details.bill?.discount_type_id != null || Number(details.bill?.discount || 0) > 0;
    const discountNames = { SENIOR_20: 'Senior Citizen — 20%', PWD_20: 'PWD — 20%', SC_PWD_20: 'PWD / Senior Citizen — 20%' };
    const savedDiscountName = discountNames[details.bill?.discount_code] || details.bill?.discount_name || 'Previously Applied Discount';
    let catalog = null;
    if (canChange) {
      const catalogResponse = await fetch('../../../backend/api/folio.php'); catalog = await catalogResponse.json();
      if (!catalogResponse.ok) throw new Error(catalog.message || 'Could not load bill options.');
      const optionsHeading = document.createElement('h3'); optionsHeading.className = 'rb-live-folio-section-title'; optionsHeading.textContent = 'Bill Options'; dialog.append(optionsHeading);
      const options = document.createElement('div'); options.className = 'rb-live-folio-options';
      const receipt = document.createElement('select'); receipt.setAttribute('aria-label', 'Receipt type');
      const physicalFee = catalog.physical_receipt_fee_percent;
      const physicalLabel = physicalFee === null ? 'Physical Receipt (Fee Unavailable)' : `Physical Receipt (+${Number(physicalFee)}%)`;
      [['digital','None'],['physical',physicalLabel]].forEach(([value,label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; option.selected = details.bill?.receipt_type === value; if (value === 'physical' && physicalFee === null) option.disabled = true; receipt.append(option); });
      const receiptGroup = document.createElement('div'); receiptGroup.className = 'rb-live-folio-option';
      const receiptLabel = document.createElement('label'); receiptLabel.textContent = 'Receipt Type'; receiptLabel.append(receipt);
      receiptGroup.append(receiptLabel, actionButton('Save Receipt Option', () => changeFolio({ action: 'receipt', receipt_type: receipt.value }), dialogError)); options.append(receiptGroup);
      if (!savedDiscount) {
        const discount = document.createElement('select'); discount.setAttribute('aria-label','Discount');
        const none = document.createElement('option'); none.value = ''; none.textContent = 'None'; discount.append(none);
        catalog.discounts.filter(item => item.is_active).forEach(item => { const option = document.createElement('option'); option.value = item.discount_type_id; option.textContent = discountNames[item.discount_code] || 'PWD / Senior Citizen — 20%'; discount.append(option); });
        const discountGroup = document.createElement('div'); discountGroup.className = 'rb-live-folio-option';
        const discountLabel = document.createElement('label'); discountLabel.textContent = 'Verified Discount'; discountLabel.append(discount);
        const applyDiscount = actionButton('Apply Discount', async () => { if (discount.value && await askConfirm('Apply the verified 20% PWD or Senior Citizen discount? One discount is allowed per bill.')) return changeFolio({ action: 'discount', discount_id: discount.value }); }, dialogError);
        applyDiscount.disabled = true; discount.addEventListener('change', () => { applyDiscount.disabled = !discount.value; });
        discountGroup.append(discountLabel, applyDiscount); options.append(discountGroup);
      } else {
        const discountGroup = document.createElement('div'); discountGroup.className = 'rb-live-folio-option';
        const discountLabel = document.createElement('label'); discountLabel.textContent = 'Verified Discount';
        const saved = document.createElement('select'); saved.setAttribute('aria-label', 'Saved verified discount'); saved.disabled = true;
        const option = document.createElement('option'); option.value = String(details.bill?.discount_type_id || ''); option.textContent = savedDiscountName; saved.append(option); discountLabel.append(saved);
        const applied = document.createElement('span'); applied.className = 'rb-live-folio-saved'; applied.textContent = 'Applied'; discountGroup.append(discountLabel, applied); options.append(discountGroup);
      }
      dialog.append(options);
    } else if (details.bill) {
      const optionsHeading = document.createElement('h3'); optionsHeading.className = 'rb-live-folio-section-title'; optionsHeading.textContent = 'Bill Options'; dialog.append(optionsHeading);
      const options = document.createElement('div'); options.className = 'rb-live-folio-options';
      [['Receipt Type', details.bill.receipt_type === 'physical' ? 'Physical Receipt' : details.bill.receipt_type === 'digital' ? 'None' : 'Not Provided'], ['Verified Discount', savedDiscount ? savedDiscountName : 'None']].forEach(([label, value]) => { const group = document.createElement('div'); group.className = 'rb-live-folio-option rb-live-folio-readonly'; const caption = document.createElement('span'); caption.textContent = label; const text = document.createElement('strong'); text.textContent = value; group.append(caption, text); options.append(group); });
      dialog.append(options);
    }
    if (canChange) {
      const pendingBooking = details.status === 'Pending';
      const pendingPayment = details.payments?.some(payment => payment.status === 'pending') || false;
      const addOnBlocked = pendingBooking || pendingPayment;
      const form = document.createElement('form'), label = document.createElement('label'), select = document.createElement('select'); form.className = 'rb-live-folio-addons';
      const formTitle = document.createElement('h3'); formTitle.textContent = 'Add-On Charges'; form.append(formTitle);
      label.textContent = 'Add-On'; select.name = 'add_on_id'; select.disabled = addOnBlocked;
      const placeholder = document.createElement('option'); placeholder.value = ''; placeholder.textContent = 'Select an Add-On'; select.append(placeholder);
      catalog.add_ons.forEach(item => { const option = document.createElement('option'); option.value = item.add_on_id; const units = Math.max(1, Number(item.inventory_qty_per_unit) || 1), available = item.linked_inventory_item_id ? (item.current_stock == null ? 0 : Math.floor(Number(item.current_stock) / units)) : null; option.textContent = `${item.add_on_name} · ${money(item.amount)}${available === null ? '' : available > 0 ? ` · ${available} available` : ' · Out of Stock'}`; if (available !== null && available < 1) option.disabled = true; select.append(option); });
      label.append(select); form.append(label);
      const quantity = document.createElement('input'); quantity.type = 'number'; quantity.min = '1'; quantity.max = '100'; quantity.value = '1'; quantity.required = true; quantity.disabled = true; quantity.setAttribute('aria-label', 'Quantity'); const quantityLabel = document.createElement('label'); quantityLabel.textContent = 'Quantity'; quantityLabel.append(quantity); form.append(quantityLabel);
      const submit = document.createElement('button'); submit.type = 'submit'; submit.className = 'rb-button rb-live-folio-primary'; submit.textContent = 'Add to Bill'; submit.disabled = true; form.append(submit);
      const info = document.createElement('p'); info.className = 'rb-folio-addon-info'; info.setAttribute('aria-live', 'polite'); info.textContent = pendingBooking ? 'Add-ons can be added after this reservation is confirmed.' : pendingPayment ? 'Resolve the pending payment before adding an add-on.' : 'Select an add-on to see its price and availability.'; form.append(info);
      const error = document.createElement('p'); error.setAttribute('role','alert'); form.append(error);
      select.addEventListener('change', () => { const item = catalog.add_ons.find(entry => String(entry.add_on_id) === select.value); quantity.disabled = !item; submit.disabled = !item; error.textContent = ''; if (!item) { info.textContent = 'Select an add-on to see its price and availability.'; return; } const available = item.linked_inventory_item_id ? Math.floor(Number(item.current_stock) / Math.max(1, Number(item.inventory_qty_per_unit) || 1)) : null; quantity.max = String(available === null ? 100 : Math.min(100, available)); if (Number(quantity.value) > Number(quantity.max)) quantity.value = quantity.max; info.textContent = `${money(item.amount)} each${available === null ? '' : ` · ${available} available`}`; });
      const operationKey = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
      form.addEventListener('submit', async event => { event.preventDefault(); if (!select.value || !quantity.reportValidity()) return; submit.disabled = true; try { await changeFolio({ action: 'add', add_on_id: select.value, quantity: quantity.value, operation_key: operationKey }); } catch (problem) { error.textContent = problem.message; } finally { submit.disabled = !select.value; } });
      dialog.append(form); setupFolioAddonDropdown(select, dialog);
    } else {
      const section = document.createElement('section'); section.className = 'rb-live-folio-addons';
      const title = document.createElement('h3'); title.textContent = 'Add-On Charges';
      const notice = document.createElement('p'); notice.className = 'rb-folio-addon-info'; notice.textContent = 'Add-ons cannot be added to this reservation because its bill can no longer be changed.';
      section.append(title, notice); dialog.append(section);
    }
    let chargeSection = null;
    if (canChange) {
      const section = document.createElement('section'); section.className = 'rb-stay-charges'; chargeSection = section;
      const title = document.createElement('h3'); title.textContent = 'Stay Charges & Check-Out'; section.append(title);
      const rates = details.charge_rates || {};
      const note = document.createElement('p'); note.className = 'rb-stay-charges-intro'; note.textContent = 'Manage extensions and complete the room inspection. At least one hour must remain for cleaning before the next check-in.'; section.append(note);
      const prices = document.createElement('div'); prices.className = 'rb-stay-charge-rates';
      [['Extra Hour', rates.ADD_EXTENSION, ' / hour'], ['Lost Key', rates.LOST_KEY, '']].forEach(([name, price, unit]) => { const item = document.createElement('div'), label = document.createElement('span'), amount = document.createElement('strong'); label.textContent = name; amount.textContent = price != null ? money(price) + unit : 'Rate Unavailable'; item.append(label, amount); prices.append(item); });
      section.append(prices);
      if (details.status === 'Checked-In') {
        const extendError = document.createElement('p'); extendError.className = 'rb-stay-charge-error'; extendError.setAttribute('role', 'alert');
        const extend = actionButton('Extend Stay', async () => {
          const response = await fetch('../../../backend/api/bookings.php?action=hourly_rate');
          const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Could not load the hourly rate.');
          const hours = await askInput(`Additional hours (1–24) at ${money(result.hourly_rate)} per hour:`, '1'); if (hours === null) return;
          if (!/^[1-9]\d*$/.test(hours.trim()) || Number(hours) > 24) throw new Error('Enter 1 to 24 whole hours.');
          const checkout = new Date(new Date(details.scheduled_end).getTime() + Number(hours) * 3600000);
          if (!await askConfirm(`Extend check-out to ${date(checkout)}?\nHourly charge: ${money(Number(hours) * Number(result.hourly_rate))} before any bill adjustments.`)) return;
          const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
          await changeBooking('extend_hours', booking, { hours: hours.trim(), expected_rate: String(result.hourly_rate), operation_key: key });
          dialog.close(); await showDetails(booking);
        }, extendError);
        section.append(extend, extendError);
      }
      dialog.append(section);
    }
    if (canChange && Number(details.balance) > 0 && Number(details.pending_amount) === 0) {
      const form = document.createElement('form'); form.className = 'rb-live-folio-payment';
      const heading = document.createElement('h3'); heading.textContent = 'Record Desk Payment'; form.append(heading);
      const method = document.createElement('select'); method.setAttribute('aria-label','Payment method');
      const field = (label, control) => { const wrapper = document.createElement('label'); wrapper.textContent = label; wrapper.append(control); form.append(wrapper); return wrapper; };
      [['cash','Cash'],['card','Credit Card'],['debit','Debit Card']].forEach(([value,label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; method.append(option); }); field('Payment Method', method);
      const amount = document.createElement('input'); amount.type = 'number'; amount.min = '0.01'; amount.max = String(details.balance); amount.step = '0.01'; amount.value = String(details.balance); amount.required = true; amount.setAttribute('aria-label','Payment amount'); field('Amount', amount);
      const tendered = document.createElement('input'); tendered.type = 'number'; tendered.min = '0.01'; tendered.step = '0.01'; tendered.placeholder = 'Enter cash received'; tendered.setAttribute('aria-label','Cash received'); tendered.required = true; const tenderedField = field('Cash Received', tendered);
      const reference = document.createElement('input'); reference.type = 'text'; reference.maxLength = 100; reference.placeholder = 'Optional'; reference.setAttribute('aria-label','Payment reference'); field('Reference', reference);
      const change = document.createElement('p'); change.className = 'rb-live-folio-notice'; change.setAttribute('aria-live', 'polite'); form.append(change);
      const updatePaymentPreview = () => {
        tenderedField.hidden = method.value !== 'cash'; tendered.required = method.value === 'cash';
        if (method.value !== 'cash') { change.textContent = 'Payment will be applied after verification.'; return; }
        if (!amount.value || !tendered.value) { change.textContent = 'Enter the cash received to see the change.'; return; }
        const dueCents = Math.round(Number(amount.value) * 100), receivedCents = Math.round(Number(tendered.value) * 100);
        if (!Number.isFinite(dueCents) || !Number.isFinite(receivedCents) || dueCents <= 0 || receivedCents <= 0) { change.textContent = 'Enter valid payment and cash amounts.'; return; }
        change.textContent = receivedCents < dueCents ? `Cash is short by ${money((dueCents - receivedCents) / 100)}.` : `Change to return: ${money((receivedCents - dueCents) / 100)}. Payment is applied after verification.`;
      };
      method.addEventListener('change', updatePaymentPreview); amount.addEventListener('input', updatePaymentPreview); tendered.addEventListener('input', updatePaymentPreview); updatePaymentPreview();
      const submit = document.createElement('button'); submit.type = 'submit'; submit.className = 'rb-button rb-live-folio-primary'; submit.textContent = 'Record Payment'; form.append(submit);
      const error = document.createElement('p'); error.setAttribute('role','alert'); form.append(error);
      form.addEventListener('submit', async event => {
        event.preventDefault(); submit.disabled = true;
        try {
          if (method.value === 'cash' && Math.round(Number(tendered.value) * 100) < Math.round(Number(amount.value) * 100)) throw new Error('Cash received must cover the payment amount.');
          const body = new URLSearchParams({ action:'record', csrf:paymentSection.dataset.csrf, reservation_id:details.reservation_id, method:method.value, amount:amount.value, amount_tendered:tendered.value, reference_number:reference.value });
          const response = await fetch('../../../backend/api/payments.php',{method:'POST',body}); const result = await response.json();
          if (!response.ok) throw new Error(result.message || 'Could not record payment.');
          targetPayment = String(result.payment_id); dialog.close(); await Promise.all([load(),loadPayments()]); paymentStatus.textContent = 'Payment recorded. Open its details below and approve it to apply it to the booking.'; paymentSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } catch (problem) { error.textContent = problem.message; } finally { submit.disabled = false; }
      });
      dialog.append(form);
    }
    if (['Checked-In','To Be Reviewed'].includes(details.status)) {
      const needsReview = details.status === 'To Be Reviewed' && details.early_checkout_status !== 'approved';
      if (needsReview) {
        const notice = document.createElement('p');
        notice.textContent = 'Approve the early checkout request before inspection or checkout.';
        (chargeSection || dialog).append(notice);
      } else if (!details.inspection) {
        const form = document.createElement('form'); form.className = 'rb-stay-inspection';
        const title = document.createElement('h3'); title.textContent = 'Check-Out Inspection'; form.append(title);
        const key = document.createElement('select'); key.setAttribute('aria-label','Key returned');
        [['','Select an Option'],['true','Yes, Returned'],['false',`No — Lost Key (${details.charge_rates?.LOST_KEY != null ? money(details.charge_rates.LOST_KEY) : 'fee applies'})`]].forEach(([value,label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; key.append(option); }); const keyLabel = document.createElement('label'); keyLabel.append('Key Returned', key); form.append(keyLabel);
        const condition = document.createElement('select'); condition.setAttribute('aria-label','Room condition');
        [['good','Good'],['needs_attention','Needs Attention'],['damaged','Damaged']].forEach(([value,label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; condition.append(option); }); const conditionLabel = document.createElement('label'); conditionLabel.append('Room Condition', condition); form.append(conditionLabel);
        const notes = document.createElement('textarea'); notes.maxLength = 1000; notes.rows = 2; notes.placeholder = 'Add any inspection notes'; notes.setAttribute('aria-label','Inspection notes'); const notesLabel = document.createElement('label'); notesLabel.className = 'rb-stay-inspection-notes'; notesLabel.append('Notes (Optional)', notes); form.append(notesLabel);
        const submit = document.createElement('button'); submit.type = 'submit'; submit.className = 'rb-button rb-live-folio-primary'; submit.textContent = 'Save Inspection'; form.append(submit);
        const error = document.createElement('p'); error.setAttribute('role','alert'); form.append(error);
        form.addEventListener('submit', async event => { event.preventDefault(); if (!key.value) { error.textContent = 'Please select whether the key was returned.'; return; } error.textContent = ''; submit.disabled = true; try { await changeBooking('inspect', booking, { key_returned:key.value, room_condition:condition.value, notes:notes.value }); dialog.close(); await showDetails(booking); } catch (problem) { error.textContent = problem.message; } finally { submit.disabled = false; } });
        (chargeSection || dialog).append(form); setupFolioAddonDropdown(key, dialog); setupFolioAddonDropdown(condition, dialog);
      } else {
        const inspection = document.createElement('p'); inspection.className = 'rb-stay-inspection-complete'; inspection.textContent = `Inspection completed · Key ${details.inspection.key_returned ? 'returned' : 'not returned'} · ${details.inspection.room_condition.replaceAll('_',' ')}`; (chargeSection || dialog).append(inspection);
        if (Number(details.balance) === 0) (chargeSection || dialog).append(actionButton('Complete Check-Out', async () => { if (await askConfirm('Complete checkout and issue the receipt?')) { await changeBooking('checkout', booking); dialog.close(); } }, dialogError));
      }
    }
    if (details.status === 'Completed') {
      const response = await fetch(`../../../backend/api/bookings.php?action=receipt&reservation_id=${encodeURIComponent(details.reservation_id)}`);
      const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Could not load receipt.');
      const receipt = document.createElement('p'); receipt.textContent = `Receipt ${result.receipt.receipt_number} · Final total ${money(result.receipt.final_total)}`; dialog.append(receipt);
    }
    if (totals) dialog.append(totals);
    const scroll = document.createElement('div'); scroll.className = 'rb-live-folio-scroll';
    const dropdownMenus = [...dialog.querySelectorAll(':scope > .rb-folio-dropdown-menu')]; dropdownMenus.forEach(menu => menu.remove());
    scroll.append(...dialog.childNodes); dialog.append(scroll, ...dropdownMenus);
    dialog.addEventListener('close', () => dialog.remove()); document.body.append(dialog); dialog.showModal();
  }
  function showPaymentActions(payment, method, state, actionGroup) {
    currentPaymentDialog?.close();
    const dialog = document.createElement('dialog'); dialog.className = 'rb-payment-dialog';
    dialog.setAttribute('aria-labelledby', 'rb-payment-dialog-title');
    const header = document.createElement('header'); header.className = 'rb-payment-dialog-header';
    const heading = document.createElement('div');
    const kicker = document.createElement('p'); kicker.className = 'rb-payment-dialog-kicker'; kicker.textContent = 'PAYMENT VERIFICATION';
    const title = document.createElement('h2'); title.id = 'rb-payment-dialog-title'; title.textContent = 'Payment Details';
    heading.append(kicker, title);
    const close = document.createElement('button'); close.type = 'button'; close.className = 'rb-payment-dialog-close'; close.setAttribute('aria-label', 'Close'); close.textContent = '×'; close.addEventListener('click', () => dialog.close());
    header.append(heading, close); dialog.append(header);
    const summary = document.createElement('div'); summary.className = 'rb-payment-dialog-summary';
    [['Booking', payment.booking_reference], ['Guest', payment.guest_name], ['Payment Method', method], ['Amount', money(payment.amount)], ['Transaction Reference', paymentReference(payment) || '—'], ['Status', state]].forEach(([label, value]) => {
      const row = document.createElement('div'), caption = document.createElement('span'), text = document.createElement('strong');
      caption.textContent = label; text.textContent = value; row.append(caption, text); summary.append(row);
    });
    dialog.append(summary);
    const proof = document.createElement('section'); proof.className = 'rb-payment-dialog-proof';
    const proofTitle = document.createElement('h3'); proofTitle.textContent = 'Payment Screenshot'; proof.append(proofTitle);
    if (payment.method === 'qrph' && payment.has_proof) {
      const url = `../../../backend/api/payments.php?action=proof&reservation_id=${encodeURIComponent(payment.reservation_id)}&payment_id=${encodeURIComponent(payment.payment_id)}`;
      const link = document.createElement('a'); link.href = url; link.target = '_blank'; link.rel = 'noopener'; link.setAttribute('aria-label', 'Open payment screenshot in a new tab');
      const image = document.createElement('img'); image.src = url; image.alt = 'Payment screenshot';
      image.addEventListener('error', () => { link.hidden = true; const error = document.createElement('p'); error.className = 'rb-payment-dialog-proof-note'; error.textContent = 'Unable to load the payment screenshot. Please try again.'; proof.append(error); });
      link.append(image); proof.append(link);
    } else {
      const note = document.createElement('p'); note.className = 'rb-payment-dialog-proof-note';
      note.textContent = payment.method === 'qrph' ? 'No screenshot is available for this payment.' : 'No screenshot is required for this payment method.';
      proof.append(note);
    }
    dialog.append(proof);
    const notice = document.createElement('p'); notice.className = 'rb-payment-dialog-notice'; notice.setAttribute('role', 'status'); dialog.append(notice);
    if (['verified', 'rejected'].includes(payment.status)) {
      actionGroup.replaceChildren();
      const result = document.createElement('button'); result.type = 'button'; result.disabled = true;
      result.setAttribute('aria-disabled', 'true');
      result.className = `rb-payment-result rb-payment-result-${payment.status}`;
      result.textContent = payment.status === 'verified' ? 'Approved' : 'Rejected';
      actionGroup.append(result);
    }
    if (actionGroup.children.length) {
      actionGroup.classList.add('rb-payment-dialog-actions'); dialog.append(actionGroup);
    }
    const observer = new MutationObserver(() => { notice.textContent = paymentStatus.textContent; });
    observer.observe(paymentStatus, { childList: true, characterData: true, subtree: true });
    dialog.addEventListener('close', () => { observer.disconnect(); if (currentPaymentDialog === dialog) currentPaymentDialog = null; dialog.remove(); });
    currentPaymentDialog = dialog; document.getElementById('reservations-app').append(dialog); dialog.showModal();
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
      if (!append && currentPaymentDialog?.open) currentPaymentDialog.close();
      const payments = result.payments;
      if (!append) paymentRows.replaceChildren();
      paymentCursor = result.next_before_id; paymentMore.hidden = !paymentCursor;
      payments.forEach(payment => {
        const row = document.createElement('tr');
        row.dataset.paymentId = payment.payment_id;
        row.tabIndex = -1;
        const expiredProof = payment.method === 'qrph' && payment.status === 'cancelled' && payment.status_reason === 'Payment hold expired' && payment.reservation_status === 'Cancelled' && payment.has_proof;
        const state = payment.status === 'refunded' && payment.refund_reference ? `Refunded · Reference ${payment.refund_reference}` : expiredProof && payment.refund_authorized_at ? 'Refund Authorized; Not Yet Recorded' : expiredProof && payment.late_reviewed_at ? 'Funds Confirmed; Booking Cancelled' : String(payment.status || '').replace(/\b[a-z]/g, letter => letter.toUpperCase());
        const method = ({ qrph: 'QR Code Payment', cash: 'Cash', card: 'Credit Card', debit: 'Debit Card' })[payment.method] || payment.method;
        [payment.booking_reference, payment.guest_name, method, money(payment.amount), paymentReference(payment), state].forEach((value, index) => {
          const cell = document.createElement('td');
          if ([0, 2, 3, 5].includes(index) || (index === 4 && value)) {
            const pill = document.createElement('span');
            const type = index === 0 ? 'reference' : index === 2 ? `method method-${payment.method}` : index === 3 ? 'amount' : index === 4 ? (value.toLowerCase() === 'not provided' ? 'transaction-missing' : 'transaction') : `status status-${payment.status}`;
            pill.className = `rb-payment-pill ${type.split(' ').map(part => `rb-payment-${part}`).join(' ')}`;
            pill.textContent = index === 4 && value.toLowerCase() === 'not provided' ? 'Not Provided' : (value || '—'); cell.append(pill);
          } else cell.textContent = value || '—';
          row.append(cell);
        });
        const actions = document.createElement('td');
        if (payment.status === 'pending' && payment.reservation_status !== 'Cancelled') {
          const verify = document.createElement('button');
          verify.type = 'button'; verify.className = 'rb-button secondary'; verify.textContent = 'Approve';
          verify.addEventListener('click', async () => {
            if (!await askConfirm('Verify this payment? Once approved, it will be marked as verified and applied to the booking balance.')) return;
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
        }
        if (expiredProof && !payment.late_reviewed_at) actions.append(actionButton('Confirm Funds Received', async () => {
            if (!await askConfirm('Have you confirmed that the hotel received this payment? This does not record a refund.')) return;
            const note = await askInput('How did you confirm the payment was received?'); if (!note?.trim()) return;
            const body = new URLSearchParams({ action:'review_expired_qrph', csrf:paymentSection.dataset.csrf, payment_id:payment.payment_id, note });
            const response = await fetch('../../../backend/api/payments.php',{method:'POST',body}); const result = await response.json();
            if (!response.ok) throw new Error(result.message || 'Could not save the review.');
            await loadPayments(); paymentStatus.textContent = result.message;
          }, paymentStatus));
        if (expiredProof && payment.late_reviewed_at && !payment.refund_authorized_at) actions.append(actionButton('Restore Booking', async () => {
          if (!await askConfirm('Verify this payment and restore the booking if the original room is still available?')) return;
          const body = new URLSearchParams({ action:'verify', csrf:paymentSection.dataset.csrf, payment_id:payment.payment_id, reservation_id:payment.reservation_id });
          const response = await fetch('../../../backend/api/payments.php',{method:'POST',body}); const reply = await response.json();
          if (!response.ok) throw new Error(reply.message || 'Could not restore the booking.');
          await Promise.all([loadPayments(),load()]); paymentStatus.textContent = 'Payment verified and booking restored.';
        }, paymentStatus));
        if (expiredProof && payment.late_reviewed_at && result.can_manage_refunds) {
          const refundAction = async (action, reason, refundReference = '') => {
            const body = new URLSearchParams({ action, csrf:paymentSection.dataset.csrf, payment_id:payment.payment_id, reason, refund_reference:refundReference });
            const response = await fetch('../../../backend/api/payments.php',{method:'POST',body}); const reply = await response.json();
            if (!response.ok) throw new Error(reply.message || 'Could not update the refund.');
            await Promise.all([loadPayments(),load()]); paymentStatus.textContent = reply.message;
          };
          if (!payment.refund_authorized_at) actions.append(actionButton('Authorize Full Refund', async () => {
            const reason = await askInput('Why is the original room or reserved add-on unavailable?'); if (!reason?.trim()) return;
            if (!await askConfirm(`Authorize a full refund of ${money(payment.amount)}? The booking cannot be restored while this authorization is active. No refund is recorded yet.`)) return;
            await refundAction('authorize_refund', reason);
          }, paymentStatus));
          else {
            actions.append(actionButton('Record Completed Refund', async () => {
              const reference = await askInput('Completed refund transaction reference:'); if (!reference?.trim()) return;
              const reason = await askInput('Refund reason:'); if (!reason?.trim()) return;
              if (!await askConfirm(`Confirm that the full ${money(payment.amount)} has actually been returned to the guest?`)) return;
              await refundAction('record_refund', reason, reference);
            }, paymentStatus));
            actions.append(actionButton('Cancel Refund Authorization', async () => {
              if (!await askConfirm('Cancel authorization only if no refund has been sent. Continue?')) return;
              const reason = await askInput('Reason for cancelling the authorization:'); if (!reason?.trim()) return;
              await refundAction('cancel_refund_authorization', reason);
            }, paymentStatus));
          }
        }
        styleQueueActions(actions);
        const actionGroup = actions.firstElementChild;
        const view = document.createElement('button'); view.type = 'button'; view.className = 'rb-payment-view'; view.textContent = 'View Actions';
        view.addEventListener('click', () => showPaymentActions(payment, method, state, actionGroup));
        actions.replaceChildren(view);
        row.append(actions); paymentRows.append(row);
      });
      document.getElementById('qr-payments-table').hidden = paymentRows.children.length === 0;
      document.getElementById('qr-payments-empty').hidden = paymentRows.children.length !== 0;
      paymentStatus.textContent = '';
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
      [...data.reservations].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).forEach((booking) => {
        const row = document.createElement('tr');
        row.dataset.status = booking.status;
        row.dataset.startDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(booking.scheduled_start));
        row.dataset.search = `${booking.booking_reference} ${booking.guest_name} ${booking.room_number} ${booking.room_type}`.toLowerCase();
        const paymentLabel = ({ cash: 'Cash', card_debit: 'Debit/Credit Card', qrph: 'QR Code Payment' })[booking.payment_option] || 'Pay at Hotel';
        const titleCase = value => String(value || '').replace(/qrph/gi, 'QR Code Payment').replace(/\b[a-z]/g, letter => letter.toUpperCase());
        const fields = [
          ['Reference ID', booking.booking_reference, 'reference'],
          ['Guest', booking.guest_name, ''],
          ['Room', `Room ${booking.room_number} (${titleCase(booking.room_type)})`, 'room'],
          ['Check-In', date(booking.scheduled_start), ''],
          ['Check-Out', date(booking.scheduled_end), ''],
          ['Payment', paymentLabel, `payment payment-${booking.payment_option}`],
          ['Total', money(booking.total), 'amount total'],
          ['Balance', money(booking.balance), Number(booking.balance) > 0 ? 'amount balance-due' : 'amount balance-paid'],
          ['Status', titleCase(String(booking.display_status || '').replace(/pay at hotel/gi, paymentLabel)), 'status']
        ];
        fields.forEach(([label, value, kind]) => {
          const cell = document.createElement('td');
          cell.dataset.label = label;
          if (kind) {
            const badge = document.createElement('span');
            badge.className = kind === 'status' ? `rb-status rb-status-${booking.status.toLowerCase().replace(/[^a-z]+/g, '-')}` : `rb-booking-pill ${kind.split(' ').map(part => `rb-booking-${part}`).join(' ')}`;
            badge.textContent = value;
            cell.append(badge);
          } else cell.textContent = value;
          row.append(cell);
        });
        const actions = document.createElement('td');
        if (booking.status === 'Pending') actions.append(actionButton('Confirm', async () => { if (await askConfirm('Confirm this fully paid reservation?')) await changeBooking('confirm', booking); }));
        if (booking.status === 'Confirmed') actions.append(actionButton('Check in', async () => { if (await askConfirm('Check in this guest?')) await changeBooking('check_in', booking); }));
        if (['Pending','Confirmed'].includes(booking.status)) actions.append(actionButton('Cancel', async () => {
          if (Number(booking.paid) > 0 && !await askConfirm('Verified payments are not automatically refunded. Continue?')) return;
          const reason = await askInput('Cancellation reason:'); if (reason?.trim()) await changeBooking('cancel', booking, { reason });
        }));
        if (['Pending','Confirmed','Checked-In','To Be Reviewed'].includes(booking.status)) actions.append(actionButton('Guests', () => showReservationGuests(booking)));
        if (['Confirmed','Checked-In','To Be Reviewed'].includes(booking.status) && booking.package_code === 'OVERNIGHT') actions.append(actionButton('Extend Nights', async () => {
          const nights = await askInput('Additional nights:', '1'); if (nights === null) return;
          try {
            if (!/^[1-9]\d*$/.test(nights.trim())) throw new Error('Enter a valid number of nights.');
            await changeBooking('extend', booking, { nights: nights.trim() });
          } catch (error) { showReservationError(error.message || 'Could not extend this stay.'); }
        }));
        if (booking.status === 'To Be Reviewed' && booking.early_checkout_status === 'requested') {
          actions.append(actionButton('Approve early checkout', async () => { if (await askConfirm('Approve this early checkout request?')) await changeBooking('review_early', booking, { approve: 'true', reason: '' }); }));
          actions.append(actionButton('Decline early checkout', async () => { const reason = await askInput('Reason for declining:'); if (reason?.trim()) await changeBooking('review_early', booking, { approve: 'false', reason }); }));
        }
        styleQueueActions(actions);
        const actionGroup = actions.firstElementChild;
        const actionHeading = document.createElement('button'); actionHeading.type = 'button'; actionHeading.className = 'rb-booking-details'; actionHeading.textContent = 'Details'; actionHeading.setAttribute('aria-label', `View details for ${booking.booking_reference}`);
        actionHeading.addEventListener('click', () => showDetails(booking, actionGroup).catch(error => { status.textContent = error.message || 'Could not load details.'; }));
        if (pendingTargetReservation === String(booking.reservation_id) && !targetPayment) { pendingTargetReservation = null; queueMicrotask(() => actionHeading.click()); }
        actions.replaceChildren(actionHeading);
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
  let autoRefreshing = false;
  async function refreshReservationsWhenIdle() {
    if (document.hidden || autoRefreshing || document.querySelector('dialog[open]')) return;
    autoRefreshing = true;
    try { await load(); } finally { autoRefreshing = false; }
  }
  window.addEventListener('focus', refreshReservationsWhenIdle);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshReservationsWhenIdle(); });
  setInterval(refreshReservationsWhenIdle, 30000);
  load();
  loadPayments();
  updateWalkinFields();
})();
