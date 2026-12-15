(() => {
  const booking = document.querySelector('#booking');
  const maxGuests = Number(booking.dataset.max);
  const baseRate = Number(booking.dataset.rate);
  const longRate = Number(booking.dataset.longRate);
  const promoRate = Number(booking.dataset.promoRate);
  const checkoutField = document.querySelector('#checkout-date');
  const dateField = document.querySelector('#stay-date');
  const adultsField = document.querySelector('#adults');
  const childrenField = document.querySelector('#children');
  const agesContainer = document.querySelector('#child-ages');
  const agesPanel = document.querySelector('#child-ages-panel');
  const error = document.querySelector('#booking-error');
  const calendarError = document.querySelector('#calendar-error') || error;
  const nextButton = document.querySelector('#next-step');
  const backButton = document.querySelector('#back-step');
  const loggedIn = booking.dataset.loggedIn === 'true';
  function loginForBooking() {
    const login = new URL('login.php', window.location.href);
    login.searchParams.set('booking_room', booking.dataset.number);
    window.location.assign(login.href);
  }
  let step = 1;
  let currentQuote = null;
  let selectedNights = 1;
  let dateFeedbackState = 'idle';
  let dateRequestId = 0;
  let chargeRequestId = 0;
  let chargeTimer;
  const calendarCache = new Map();
  const quoteIsOpen = quote => quote?.booking_open === true;
  function manilaToday() {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const part = type => parts.find(item => item.type === type).value;
    return `${part('year')}-${part('month')}-${part('day')}`;
  }

  function bookingParameters() {
    const parameters = new URLSearchParams({
      room_id: booking.dataset.roomId,
      package: document.querySelector('input[name="package"]:checked')?.value || '',
      date: dateField.value,
      nights: document.querySelector('input[name="package"]:checked')?.value === 'overnight' ? String(nightCount()) : '1',
      adults: adultsField.value,
      receipt_type: document.querySelector('#physical-receipt').checked ? 'physical' : 'digital'
    });
    agesContainer.querySelectorAll('select').forEach((field) => parameters.append('ages[]', String(Math.floor(Number(field.value) / 12))));
    document.querySelectorAll('[data-booking-addon]:checked').forEach((field) => {
      const quantity = document.querySelector(`[data-addon-quantity="${field.dataset.bookingAddon}"]`);
      parameters.set(`addons[${field.dataset.bookingAddon}]`, quantity ? quantity.value : '1');
    });
    return parameters;
  }

  async function getQuote() {
    const parameters = bookingParameters();
    const response = await fetch(`../../../backend/api/bookings.php?action=quote&${parameters}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Could not check availability.');
    if (!data.quote.is_available || !quoteIsOpen(data.quote)) {
      const problem = new Error(data.quote.unavailable_reason || 'The selected stay has already ended.');
      problem.dateUnavailable = true;
      throw problem;
    }
    if (!data.quote.fits_occupancy) throw new Error('This room does not accommodate the selected guests.');
    currentQuote = data.quote;
  }

  document.querySelectorAll('input[name="package"]').forEach((input) => input.addEventListener('change', updatePackage));
  nextButton.addEventListener('click', async () => {
    if (step === 1 && !loggedIn) { loginForBooking(); return; }
    if (!validateStep()) return;
    nextButton.disabled = true;
    if (step === 2) dateRequestId++;
    try {
      if (step === 2 || step === 3) await getQuote();
      step++;
      showStep();
    } catch (problem) {
      if (step === 2 && problem.dateUnavailable) {
        clearUnavailableSelection();
      } else {
        error.textContent = problem.message || 'Could not check availability.';
        error.classList.remove('d-none');
      }
    } finally { nextButton.disabled = false; }
  });
  backButton.addEventListener('click', () => { step--; showStep(); });
  document.querySelector('#booking-form').addEventListener('submit', (event) => event.preventDefault());

  dateField.min = manilaToday();
  const calendarGrid = document.querySelector('#calendar-grid');
  const calendarMonth = document.querySelector('#calendar-month');
  const previousMonth = document.querySelector('#previous-month');
  let now = new Date(`${dateField.min}T12:00:00`);
  let displayedMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function calendarAvailability(month, redraw) {
    const packageValue = document.querySelector('input[name="package"]:checked')?.value;
    if (!packageValue) return null;
    const monthKey = dateKey(month).slice(0, 7);
    const nights = packageValue === 'overnight' ? selectedNights : 1;
    const key = `${packageValue}:${nights}:${monthKey}`;
    let entry = calendarCache.get(key);
    if (entry && entry.finishedAt && Date.now() - entry.finishedAt > 30000) {
      calendarCache.delete(key);
      entry = null;
    }
    if (!entry) {
      entry = { state: 'loading', days: new Map(), listeners: new Set(), finishedAt: 0 };
      calendarCache.set(key, entry);
      const params = new URLSearchParams({ action: 'calendar', room_id: booking.dataset.roomId, package: packageValue, month: monthKey, nights: String(nights) });
      fetch(`../../../backend/api/bookings.php?${params}`).then(async response => {
        const result = await response.json();
        if (!response.ok || !Array.isArray(result.days)) throw new Error('Calendar unavailable');
        entry.days = new Map(result.days.map(day => [day.date, day]));
        entry.state = 'ready';
      }).catch(() => { entry.state = 'error'; }).finally(() => {
        entry.finishedAt = Date.now();
        entry.listeners.forEach(listener => listener());
        entry.listeners.clear();
      });
    }
    if (entry.state === 'loading') entry.listeners.add(redraw);
    return entry;
  }

  function validateDate() {
    dateField.setCustomValidity('');
  }

  function setDateFeedback(state, message) {
    dateFeedbackState = state;
    const pill = document.querySelector('#calendar-availability-status');
    pill.dataset.state = state;
    document.querySelector('#calendar-status-icon').textContent = state === 'success' ? '✓' : state === 'unavailable' || state === 'error' ? '!' : 'i';
    const text = document.querySelector('#calendar-status-text');
    if (text.textContent !== message) text.textContent = message;
  }

  function clearUnavailableSelection() {
    dateRequestId++;
    currentQuote = null;
    dateField.value = '';
    checkoutField.value = '';
    selectedNights = 1;
    updateCheckout(true);
    validateDate();
    error.classList.add('d-none');
    calendarError.classList.add('d-none');
    setDateFeedback('unavailable', 'Your chosen dates or times are unavailable. Please choose your dates again.');
    calendarCache.clear();
    updateCalendarInstruction();
    renderCalendar();
  }

  async function checkSelectedDates() {
    const requestId = ++dateRequestId;
    currentQuote = null;
    const packageValue = document.querySelector('input[name="package"]:checked')?.value;
    if (!packageValue || !dateField.value || (packageValue === 'overnight' && !checkoutField.value)) {
      setDateFeedback('idle', packageValue === 'overnight' && dateField.value ? 'Choose your checkout date to check your complete stay.' : 'Choose your dates to check availability.');
      return;
    }
    const nights = packageValue === 'overnight' ? nightCount() : 1;
    if (!dateField.checkValidity() || (packageValue === 'overnight' && (!checkoutField.checkValidity() || !Number.isInteger(nights) || nights < 1 || nights > 60))) {
      setDateFeedback('error', 'Please choose a valid arrival and checkout date.');
      return;
    }
    setDateFeedback('loading', 'Checking availability for your chosen dates…');
    const params = new URLSearchParams({ action: 'quote', room_id: booking.dataset.roomId, package: packageValue, date: dateField.value, nights: String(nights), adults: '1' });
    try {
      const response = await fetch(`../../../backend/api/bookings.php?${params}`);
      const result = await response.json();
      if (requestId !== dateRequestId) return;
      if (!response.ok || !result.quote) throw new Error('Availability could not be checked.');
      if (!result.quote.is_available || !quoteIsOpen(result.quote)) {
        clearUnavailableSelection();
        return;
      }
      setDateFeedback('success', packageValue === 'overnight'
        ? 'Your chosen dates are available! Continue to add your guest details and complete your booking.'
        : 'Your chosen date and time are available! Continue to add your guest details and complete your booking.');
    } catch (problem) {
      if (requestId !== dateRequestId) return;
      setDateFeedback('error', 'Availability could not be checked. Please try choosing your dates again.');
    }
  }

  function renderCalendar() {
    const availability = calendarAvailability(displayedMonth, renderCalendar);
    const selectingCheckout = document.querySelector('input[name="package"]:checked')?.value === 'overnight' && Boolean(dateField.value) && !checkoutField.value;
    if (dateFeedbackState === 'idle') {
      const hasHeldDates = availability?.state === 'ready' && [...availability.days.values()].some(day => day.is_future && day.is_unavailable && !day.is_booked);
      setDateFeedback('idle', selectingCheckout ? 'Choose your checkout date to check your complete stay.' : availability?.state === 'error' ? 'Calendar availability could not be loaded. Your selected dates will still be checked.' : hasHeldDates ? 'Choose your dates. Some dates are temporarily held while another guest completes payment.' : 'Choose your dates to check availability.');
    }
    [dateField, checkoutField].forEach((input) => {
      const display = input.parentElement.querySelector('span');
      const parts = input.value.split('-');
      display.textContent = parts.length === 3 ? `${parts[1]}/${parts[2]}/${parts[0]}` : 'MM/DD/YYYY';
    });
    calendarMonth.textContent = displayedMonth.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
    previousMonth.disabled = displayedMonth.getFullYear() === now.getFullYear() && displayedMonth.getMonth() === now.getMonth();
    calendarGrid.replaceChildren();
    for (let i = 0; i < displayedMonth.getDay(); i++) {
      calendarGrid.append(document.createElement('span'));
    }
    const days = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + 1, 0).getDate();
    for (let day = 1; day <= days; day++) {
      const date = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth(), day, 12);
      const key = dateKey(date);
      const past = key < dateField.min;
      const dayAvailability = availability?.days.get(key);
      const isCheckoutDate = Boolean(checkoutField.value && key === checkoutField.value);
      const unavailableForArrival = !selectingCheckout && Boolean(dayAvailability && dayAvailability.is_future && dayAvailability.is_booked);
      const unavailable = unavailableForArrival && !isCheckoutDate;
      const held = !selectingCheckout && !isCheckoutDate && Boolean(dayAvailability && dayAvailability.is_future && dayAvailability.is_unavailable && !dayAvailability.is_booked);
      const expired = !selectingCheckout && Boolean(dayAvailability && !dayAvailability.is_future);
      const outsideCheckoutRange = selectingCheckout && (key < checkoutField.min || key > checkoutField.max);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'calendar-day';
      button.textContent = day;
      button.disabled = past || expired || outsideCheckoutRange || held || unavailable;
      button.classList.toggle('is-booked', unavailable);
      button.classList.toggle('is-selected', !unavailable && (key === dateField.value || key === checkoutField.value));
      button.classList.toggle('in-range', !unavailable && Boolean(dateField.value && checkoutField.value && key > dateField.value && key < checkoutField.value));
      button.setAttribute('aria-label', `${date.toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })}${isCheckoutDate ? ', selected checkout date' : past ? ', past date' : expired ? ', booking window ended' : held ? ', temporarily held while payment is being completed' : unavailable ? ', unavailable for this stay' : ''}`);
      if (held) button.title = 'Temporarily held while payment is being completed';
      else if (unavailable) button.title = 'This date is unavailable for check-in';
      if (!unavailable && (key === dateField.value || key === checkoutField.value)) button.setAttribute('aria-pressed', 'true');
      button.addEventListener('click', () => {
        if (selectingCheckout) {
          checkoutField.value = key;
          checkoutField.dispatchEvent(new Event('input', { bubbles: true }));
          return;
        }
        dateField.value = key;
        updateCheckout(true);
        validateDate();
        error.classList.add('d-none');
        calendarError.classList.add('d-none');
        updateCalendarInstruction();
        renderCalendar();
        checkSelectedDates();
      });
      calendarGrid.append(button);
    }
  }

  previousMonth.addEventListener('click', () => {
    displayedMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() - 1, 1);
    renderCalendar();
  });
  document.querySelector('#next-month').addEventListener('click', () => {
    displayedMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + 1, 1);
    renderCalendar();
  });
  dateField.addEventListener('input', () => {
    updateCheckout(true);
    validateDate();
    calendarError.classList.add('d-none');
    if (dateField.value) {
      const date = new Date(`${dateField.value}T12:00:00`);
      displayedMonth = new Date(date.getFullYear(), date.getMonth(), 1);
    }
    updateCalendarInstruction();
    renderCalendar();
    checkSelectedDates();
  });
  function updateCheckout(reset = false) {
    if (reset) selectedNights = 1;
    if (!dateField.value || document.querySelector('input[name="package"]:checked')?.value !== 'overnight') {
      checkoutField.value = '';
      checkoutField.removeAttribute('min');
      checkoutField.removeAttribute('max');
      updateNightCount();
      return;
    }
    const next = new Date(`${dateField.value}T12:00:00`);
    next.setDate(next.getDate() + 1);
    checkoutField.min = dateKey(next);
    const last = new Date(`${dateField.value}T12:00:00`);
    last.setDate(last.getDate() + 60);
    checkoutField.max = dateKey(last);
    if (reset || (checkoutField.value && (checkoutField.value < checkoutField.min || checkoutField.value > checkoutField.max))) {
      checkoutField.value = '';
      selectedNights = 1;
    }
    updateNightCount();
  }

  function nightCount() {
    return Math.round((Date.parse(`${checkoutField.value}T00:00:00Z`) - Date.parse(`${dateField.value}T00:00:00Z`)) / 86400000);
  }

  function updateNightCount() {
    const nights = nightCount();
    const rate = nights >= 3 ? longRate : baseRate;
    document.querySelector('#night-count').textContent = Number.isFinite(nights) && nights > 0
      ? `${nights} night${nights === 1 ? '' : 's'} at ${money(rate)} per night${nights >= 3 ? ' (3+ nights rate)' : ''}`
      : 'Choose a checkout date after your arrival';
  }

  function updateCalendarInstruction() {
    const overnight = document.querySelector('input[name="package"]:checked')?.value === 'overnight';
    document.querySelector('#change-arrival-date').hidden = !overnight || !dateField.value;
    document.querySelector('#calendar-instruction').textContent = !dateField.value
      ? 'Choose your check-in date on the calendar to start planning your stay.'
      : overnight && !checkoutField.value
        ? 'Now choose your checkout date to complete your stay.'
        : overnight ? 'Your stay dates are selected. Choose a new arrival date to start again.' : 'Your check-in date is selected. Choose another date if you wish to change it.';
  }

  function updatePackage() {
    const selected = document.querySelector('input[name="package"]:checked');
    dateRequestId++;
    nextButton.setAttribute('aria-disabled', String(loggedIn && !selected && step === 1));
    document.querySelectorAll('input[name="package"]').forEach((input) => {
      document.getElementById(input.getAttribute('aria-describedby')).hidden = !input.checked;
    });
    if (!selected) return;
    error.classList.add('d-none');
    calendarError.classList.add('d-none');
    const overnight = selected.value === 'overnight';
    document.querySelector('#overnight-dates').hidden = !overnight;
    checkoutField.required = overnight;
    checkoutField.setCustomValidity('');
    if (overnight) updateCheckout();
    else checkoutField.value = '';
    updateCalendarInstruction();
    renderCalendar();
    checkSelectedDates();
  }

  checkoutField.addEventListener('input', () => {
    checkoutField.setCustomValidity('');
    const nights = nightCount();
    if (Number.isInteger(nights) && nights >= 1 && nights <= 60) selectedNights = nights;
    calendarError.classList.add('d-none');
    updateNightCount();
    updateCalendarInstruction();
    renderCalendar();
    checkSelectedDates();
  });
  document.querySelector('#change-arrival-date').addEventListener('click', () => {
    dateField.value = '';
    updateCheckout(true);
    validateDate();
    error.classList.add('d-none');
    calendarError.classList.add('d-none');
    updateCalendarInstruction();
    renderCalendar();
    checkSelectedDates();
  });
  function money(amount) {
    return `₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function updateAges() {
    const oldValues = [...agesContainer.querySelectorAll('select')].map((input) => input.value);
    const count = Math.min(maxGuests, Math.max(0, Number(childrenField.value) || 0));
    agesContainer.replaceChildren();
    for (let i = 0; i < count; i++) {
      const column = document.createElement('div');
      column.className = 'child-age-item';
      const field = document.createElement('div');
      field.className = 'guest-field';
      const label = document.createElement('label');
      label.className = 'form-label';
      label.id = `child-age-label-${i}`;
      label.textContent = `Child ${i + 1} Age`;
      const input = document.createElement('select');
      input.className = 'form-control';
      input.id = `child-age-${i}`;
      input.required = true;
      input.hidden = true;
      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = 'Select age';
      input.append(placeholder);
      const newborn = document.createElement('option');
      newborn.value = '0';
      newborn.textContent = 'Under 1 month';
      input.append(newborn);
      for (let age = 1; age <= 11; age++) {
        const option = document.createElement('option');
        option.value = String(age);
        option.textContent = `${age} month${age === 1 ? '' : 's'}`;
        input.append(option);
      }
      for (let age = 1; age <= 17; age++) {
        const option = document.createElement('option');
        option.value = String(age * 12);
        option.textContent = `${age} year${age === 1 ? '' : 's'}`;
        input.append(option);
      }
      input.value = oldValues[i] ?? '';
      const dropdown = document.createElement('div');
      dropdown.className = 'child-age-dropdown';
      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'child-age-trigger';
      trigger.setAttribute('aria-labelledby', `${label.id} child-age-value-${i}`);
      trigger.setAttribute('aria-haspopup', 'listbox');
      trigger.setAttribute('aria-expanded', 'false');
      const value = document.createElement('span');
      value.id = `child-age-value-${i}`;
      value.textContent = input.selectedOptions[0].textContent;
      const arrow = document.createElement('span');
      arrow.className = 'child-age-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      trigger.append(value, arrow);
      const menu = document.createElement('div');
      menu.className = 'child-age-menu';
      menu.setAttribute('role', 'listbox');
      menu.setAttribute('aria-labelledby', label.id);
      menu.hidden = true;
      [...input.options].slice(1).forEach((option) => {
        const choice = document.createElement('button');
        choice.type = 'button';
        choice.setAttribute('role', 'option');
        choice.setAttribute('aria-selected', String(option.value === input.value));
        choice.textContent = option.textContent;
        choice.addEventListener('click', () => {
          input.value = option.value;
          value.textContent = option.textContent;
          menu.querySelectorAll('[role="option"]').forEach((item) => item.setAttribute('aria-selected', String(item === choice)));
          menu.hidden = true;
          trigger.setAttribute('aria-expanded', 'false');
          error.classList.add('d-none');
          input.dispatchEvent(new Event('change', { bubbles: true }));
          trigger.focus();
        });
        menu.append(choice);
      });
      trigger.addEventListener('click', () => {
        const opening = menu.hidden;
        agesContainer.querySelectorAll('.child-age-menu').forEach((other) => { other.hidden = true; });
        agesContainer.querySelectorAll('.child-age-trigger').forEach((other) => other.setAttribute('aria-expanded', 'false'));
        menu.hidden = !opening;
        trigger.setAttribute('aria-expanded', String(opening));
        if (opening) menu.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
      });
      dropdown.append(trigger, menu);
      field.append(label, input, dropdown);
      column.append(field);
      agesContainer.append(column);
    }
    agesPanel.hidden = count === 0;
    updateCharge();
  }

  function updateGuestCounts(changed) {
    const other = changed === adultsField ? childrenField : adultsField;
    const minimum = Number(changed.min);
    const otherCount = other === adultsField ? Math.max(1, Number(other.value) || 1) : (Number(other.value) || 0);
    const limit = maxGuests - otherCount;
    if (changed.value !== '') {
      const value = Math.trunc(Number(changed.value));
      changed.value = Math.max(minimum, Math.min(limit, Number.isFinite(value) ? value : minimum));
    }
    adultsField.max = Math.max(1, maxGuests - (Number(childrenField.value) || 0));
    childrenField.max = Math.max(0, maxGuests - Math.max(1, Number(adultsField.value) || 1));
    document.querySelectorAll('[data-counter]').forEach((button) => {
      const input = button.dataset.counter === 'adults' ? adultsField : childrenField;
      const value = Number(input.value);
      button.disabled = button.dataset.change === '-1' ? value <= Number(input.min) : value >= Number(input.max);
    });
    updateAges();
  }

  function guestDetails() {
    const adults = Number(adultsField.value);
    const ages = [...agesContainer.querySelectorAll('select')].map((input) => Number(input.value));
    return { adults, ages };
  }

  function selectedExtras() {
    return [...document.querySelectorAll('[data-booking-addon]:checked')].map(field => {
      const quantity = document.querySelector(`[data-addon-quantity="${field.dataset.bookingAddon}"]`);
      return { code: field.dataset.bookingAddon, name: field.dataset.addonName, quantity: quantity ? quantity.value : '1' };
    });
  }

  function renderCharge(guestAmount, items, total, reminder = false) {
    const summary = document.querySelector('#guest-charge');
    summary.replaceChildren();
    const rows = [{ name: 'Additional Guests', value: guestAmount, reminder }, ...items];
    rows.forEach(item => {
      const row = document.createElement('div');
      row.className = 'guest-charge-row';
      const title = document.createElement('span');
      const amount = document.createElement('strong');
      if (item.reminder) amount.className = 'guest-charge-reminder';
      title.textContent = item.code === 'ADD_EXTRA_BED' ? 'Extra Bed' : item.name;
      if (item.code && item.code !== 'ADD_EXTRA_BED' && item.quantity) {
        const badge = document.createElement('span');
        badge.className = 'guest-charge-quantity';
        badge.textContent = `× ${item.quantity}`;
        title.append(' ', badge);
      }
      amount.textContent = item.value;
      row.append(title, amount);
      summary.append(row);
    });
    const totalRow = document.createElement('div'); totalRow.className = 'guest-charge-total';
    const totalPill = document.createElement('span'); totalPill.className = 'guest-charge-total-pill';
    const totalLabel = document.createElement('span'); totalLabel.textContent = 'Additional Charge Total:';
    const totalAmount = document.createElement('strong'); totalAmount.textContent = total;
    totalPill.append(totalLabel, totalAmount); totalRow.append(totalPill); summary.append(totalRow);
  }

  function updateCharge() {
    const requestId = ++chargeRequestId;
    clearTimeout(chargeTimer);
    const incomplete = [...agesContainer.querySelectorAll('select')].some(input => input.value === '' || !input.checkValidity());
    const invalidQuantity = [...document.querySelectorAll('[data-addon-quantity]:not(:disabled)')].some(input => !input.checkValidity());
    const items = selectedExtras().map(item => ({ ...item, value: '—' }));
    if (incomplete || invalidQuantity || !adultsField.checkValidity() || !childrenField.checkValidity()) {
      renderCharge(incomplete ? 'Enter all child ages' : invalidQuantity ? 'Enter a valid quantity' : 'Check guest counts', items, '—', true);
      return;
    }
    renderCharge('Calculating…', items, '—', true);
    if (step !== 3) return;
    chargeTimer = setTimeout(async () => {
      try {
        const response = await fetch(`../../../backend/api/bookings.php?action=quote&${bookingParameters()}`);
        const result = await response.json();
        if (requestId !== chargeRequestId || step !== 3) return;
        if (!response.ok || !result.quote) throw new Error(result.message || 'Could not calculate charges.');
        const quote = result.quote;
        if (!quote.is_available || !quote.fits_occupancy || !quoteIsOpen(quote)) throw new Error('Check the dates and guest count.');
        if (!Array.isArray(quote.addon_items) || !Number.isFinite(Number(quote.extra_guest_charge)) || !Number.isFinite(Number(quote.additional_charge_total))) throw new Error('Could not calculate charges.');
        quote.addon_items.forEach(item => {
          const field = [...document.querySelectorAll('[data-booking-addon]')].find(input => input.dataset.bookingAddon === item.add_on_code);
          const price = Number(item.amount);
          if (!field || !Number.isFinite(price)) return;
          field.dataset.addonPrice = String(price);
          const label = field.closest('.booking-extra')?.querySelector('strong b');
          if (label) label.textContent = `${money(price)} each`;
        });
        const quoteItems = quote.addon_items.map(item => ({ code: item.add_on_code, name: item.add_on_name, quantity: String(item.quantity), value: money(Number(item.line_total)) }));
        renderCharge(money(Number(quote.extra_guest_charge)), quoteItems, money(Number(quote.additional_charge_total)));
      } catch (problem) {
        if (requestId !== chargeRequestId || step !== 3) return;
        renderCharge(problem.message || 'Could not calculate charges.', items, '—', true);
      }
    }, 180);
  }

  function showStep() {
    document.querySelectorAll('.booking-step').forEach((item) => { item.hidden = Number(item.dataset.step) !== step; });
    document.querySelector('#booking-amenities').hidden = step !== 1;
    document.querySelectorAll('[data-progress]').forEach((item) => {
      const number = Number(item.dataset.progress);
      item.classList.toggle('active', number === step);
      item.classList.toggle('complete', number < step);
      if (number === step) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
    backButton.hidden = step === 1;
    nextButton.hidden = step === 5;
    nextButton.firstChild.nodeValue = step === 1 && !loggedIn ? 'Log In ' : 'Continue ';
    document.querySelector('#preview-confirm').hidden = step !== 5;
    nextButton.setAttribute('aria-disabled', String((step === 1 && loggedIn && !document.querySelector('input[name="package"]:checked')) || (step === 4 && !document.querySelector('input[name="payment"]:checked'))));
    error.classList.add('d-none');
    calendarError.classList.add('d-none');
    if (step === 2) { calendarCache.clear(); renderCalendar(); }
    if (step === 3) updateCharge();
    if (step === 5) { updateConfirmButton(); updateSummary(); }
  }

  function updateConfirmButton() {
    const selected = document.querySelector('input[name="payment"]:checked');
    const label = document.querySelector('#preview-confirm').firstChild;
    label.nodeValue = selected?.value === 'Maya & GCash' ? 'Proceed to Online Payment ' : 'Confirm Booking ';
  }

  function updatePayment() {
    const selected = document.querySelector('input[name="payment"]:checked');
    if (step === 4) nextButton.setAttribute('aria-disabled', String(!selected));
    document.querySelectorAll('input[name="payment"]').forEach((input) => {
      document.getElementById(input.getAttribute('aria-describedby')).hidden = !input.checked;
    });
    updateConfirmButton();
    error.classList.add('d-none');
  }
  document.querySelectorAll('input[name="payment"]').forEach((input) => input.addEventListener('change', updatePayment));

  function validateStep() {
    if (step === 1 && !document.querySelector('input[name="package"]:checked')) {
      error.textContent = 'Please select a stay package first.';
      error.classList.remove('d-none');
      return false;
    }
    if (step === 2) {
      validateDate();
      if (!dateField.reportValidity()) return false;
    }
    if (step === 2 && document.querySelector('input[name="package"]:checked').value === 'overnight') {
      checkoutField.setCustomValidity('');
      if (!checkoutField.reportValidity()) return false;
    }
    if (step === 2 && dateFeedbackState !== 'success') {
      if (dateFeedbackState !== 'loading') checkSelectedDates();
      return false;
    }
    if (step === 3) {
      if (!adultsField.reportValidity() || !childrenField.reportValidity()) return false;
      for (const age of agesContainer.querySelectorAll('select')) {
        if (!age.value) {
          error.textContent = 'Please select each child’s age.';
          error.classList.remove('d-none');
          age.parentElement.querySelector('.child-age-trigger').focus();
          return false;
        }
      }
      for (const quantity of document.querySelectorAll('[data-addon-quantity]:not(:disabled)')) if (!quantity.reportValidity()) return false;
      if (Number(adultsField.value) + Number(childrenField.value) > maxGuests) {
        error.textContent = `This room accommodates up to ${maxGuests} guests. Reduce the guest count or choose another room.`;
        error.classList.remove('d-none');
        return false;
      }
    }
    if (step === 4 && !document.querySelector('input[name="payment"]:checked')) {
      error.textContent = 'Please select a payment method.';
      error.classList.remove('d-none');
      return false;
    }
    return true;
  }

  function updateSummary() {
    const guests = guestDetails();
    const packageValue = document.querySelector('input[name="package"]:checked').value;
    const packages = { overnight: ['Overnight', '2:00 PM', '12:00 NN', true], day: ['10-Hour Day Promo', '7:00 AM', '5:00 PM', false], night: ['10-Hour Night Promo', '7:00 PM', '5:00 AM', true] };
    const selected = packages[packageValue];
    const date = new Date(`${dateField.value}T12:00:00`);
    const checkout = packageValue === 'overnight' ? new Date(`${checkoutField.value}T12:00:00`) : new Date(date);
    if (packageValue !== 'overnight' && selected[3]) checkout.setDate(checkout.getDate() + 1);
    const formatDate = (value) => value.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
    const payment = document.querySelector('input[name="payment"]:checked').value;
    const rows = [
      ['Room', `Room ${booking.dataset.number} (${booking.dataset.type})`],
      ['Check-in', `${formatDate(date)} · ${selected[1]}`], ['Check-Out', `${formatDate(checkout)} · ${selected[2]}`],
      ['Package', selected[0]], ['Guests', `${guests.adults} ${guests.adults <= 1 ? 'adult' : 'adults'}, ${guests.ages.length} ${guests.ages.length <= 1 ? 'child' : 'children'}${guests.ages.length ? ` (ages: ${guests.ages.map((age) => age === 0 ? 'under 1 month' : age < 12 ? `${age} month${age === 1 ? '' : 's'}` : `${age / 12} year${age === 12 ? '' : 's'}`).join(', ')})` : ''}`],
      ['Payment', payment], ['Payment status', payment === 'Maya & GCash' ? 'Awaiting QR Code Payment' : 'Pay at hotel'], ['Room charge', money(Number(currentQuote.room_charge))], ['Additional guests', money(Number(currentQuote.extra_guest_charge))],
      ...currentQuote.addon_items.map(item => [`${item.add_on_name} × ${item.quantity}`, money(Number(item.line_total))]),
      ...(document.querySelector('#physical-receipt').checked ? [['Physical receipt fee', money(Number(currentQuote.receipt_fee))]] : []),
      ['Discount', 'For verification at check-in']
    ];
    const summary = document.querySelector('#booking-summary');
    summary.replaceChildren();
    rows.forEach(([label, value]) => {
      const row = document.createElement('div');
      const title = document.createElement('span');
      const text = document.createElement('strong');
      if (label === 'Payment status' || label === 'Discount') text.className = 'review-status';
      title.textContent = label;
      text.textContent = value;
      row.append(title, text);
      summary.append(row);
    });
    document.querySelector('#booking-total').textContent = `Total: ${money(Number(currentQuote.total))}`;
  }

  childrenField.addEventListener('input', () => updateGuestCounts(childrenField));
  adultsField.addEventListener('input', () => updateGuestCounts(adultsField));
  document.querySelectorAll('[data-counter]').forEach((button) => {
    button.addEventListener('click', () => {
      const input = button.dataset.counter === 'adults' ? adultsField : childrenField;
      input.value = (Number(input.value) || 0) + Number(button.dataset.change);
      updateGuestCounts(input);
    });
  });
  document.querySelectorAll('[data-booking-addon]').forEach((checkbox) => {
    const quantity = document.querySelector(`[data-addon-quantity="${checkbox.dataset.bookingAddon}"]`);
    checkbox.addEventListener('change', () => { if (quantity) quantity.disabled = !checkbox.checked; updateCharge(); });
    quantity?.addEventListener('input', updateCharge);
  });
  agesContainer.addEventListener('change', updateCharge);
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.child-age-dropdown')) {
      agesContainer.querySelectorAll('.child-age-menu').forEach((menu) => { menu.hidden = true; });
      agesContainer.querySelectorAll('.child-age-trigger').forEach((trigger) => trigger.setAttribute('aria-expanded', 'false'));
    }
  });
  agesContainer.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const dropdown = event.target.closest('.child-age-dropdown');
    if (!dropdown) return;
    dropdown.querySelector('.child-age-menu').hidden = true;
    const trigger = dropdown.querySelector('.child-age-trigger');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.focus();
  });
  document.querySelector('#physical-receipt').addEventListener('change', async event => {
    const receipt = event.currentTarget;
    const confirmButton = document.querySelector('#preview-confirm');
    receipt.disabled = true;
    confirmButton.disabled = true;
    backButton.disabled = true;
    error.classList.add('d-none');
    try {
      await getQuote();
      updateSummary();
    } catch (problem) {
      receipt.checked = !receipt.checked;
      error.textContent = problem.message || 'Could not update the receipt fee.';
      error.classList.remove('d-none');
    } finally {
      receipt.disabled = false;
      confirmButton.disabled = false;
      backButton.disabled = false;
    }
  });
  document.querySelector('#preview-confirm').addEventListener('click', async () => {
    const button = document.querySelector('#preview-confirm');
    button.disabled = true;
    let result;
    try {
      const parameters = bookingParameters();
      parameters.set('action', 'create');
      parameters.set('csrf', booking.dataset.csrf);
      const payment = document.querySelector('input[name="payment"]:checked').value;
      parameters.set('payment', payment === 'Cash' ? 'cash' : payment === 'Card' ? 'card_debit' : 'qrph');
      const response = await fetch('../../../backend/api/bookings.php', { method: 'POST', body: parameters });
      result = await response.json();
      if (response.status === 401) { loginForBooking(); return; }
      if (!response.ok) throw new Error(result.message || 'Could not create the booking.');
    } catch (problem) {
      error.textContent = problem.message || 'Could not create the booking.';
      error.classList.remove('d-none');
      button.disabled = false;
      return;
    }
    currentQuote.receipt_fee = result.booking.details.bill.receipt_fee;
    currentQuote.total = result.booking.details.bill.total;
    updateSummary();
    const confirmation = document.querySelector('#booking-confirmation');
    const summary = document.querySelector('#confirmation-summary');
    const wanted = ['Room', 'Check-in', 'Check-Out', 'Payment'];
    summary.replaceChildren(...[...document.querySelector('#booking-summary').children].filter((row) => wanted.includes(row.firstElementChild.textContent)).map((row) => row.cloneNode(true)));
    const totalRow = document.createElement('div');
    totalRow.className = 'confirmation-total-row';
    const total = document.createElement('strong');
    total.className = 'confirmation-total';
    total.textContent = document.querySelector('#booking-total').textContent;
    totalRow.append(total);
    summary.append(totalRow);
    const qr = result.booking.details.payment_option === 'qrph';
    const title = document.querySelector('#confirmation-title');
    const confirmed = result.booking.details.status === 'Confirmed';
    title.replaceChildren(document.createTextNode('Booking '), Object.assign(document.createElement('em'), { textContent: confirmed ? 'Confirmed!' : 'Received' }));
    document.querySelector('#confirmation-reference').textContent = result.booking.p_booking_reference;
    const notice = document.querySelector('#confirmation-notice');
    notice.textContent = confirmed ? 'Your reservation is confirmed.' : qr ? 'Your reservation is pending. Complete payment and upload your proof before the hold expires.' : 'Your reservation is pending. Please pay at the hotel before check-in.';
    const payButton = document.querySelector('#confirmation-pay-qr');
    payButton.hidden = !qr;
    if (qr) payButton.onclick = () => {
      if (window.QrPayment?.open) window.QrPayment.open(result.booking.details);
      else notice.textContent = 'Online payment is temporarily unavailable. Open My Bookings to try again.';
    };
    confirmation.showModal();
    if (qr) payButton.click();
  });

  document.querySelectorAll('.booking-date-field').forEach((field) => {
    const input = field.querySelector('input[type="date"]');
    const toggle = field.querySelector('.date-picker-toggle');
    const picker = field.querySelector('.date-picker');
    let month = new Date(now.getFullYear(), now.getMonth(), 1);

    function closePicker() {
      picker.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
    }

    function redrawPickerAvailability() {
      if (!picker.hidden) drawPicker();
    }

    function drawPicker() {
      picker.replaceChildren();
      const availability = input === dateField ? calendarAvailability(month, redrawPickerAvailability) : null;
      const header = document.createElement('div');
      header.className = 'date-picker-header';
      const previous = document.createElement('button');
      previous.type = 'button';
      previous.textContent = '‹';
      previous.setAttribute('aria-label', 'Previous month');
      previous.disabled = month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth();
      previous.addEventListener('click', () => { month = new Date(month.getFullYear(), month.getMonth() - 1, 1); drawPicker(); });
      const title = document.createElement('span');
      title.textContent = month.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
      const next = document.createElement('button');
      next.type = 'button';
      next.textContent = '›';
      next.setAttribute('aria-label', 'Next month');
      next.addEventListener('click', () => { month = new Date(month.getFullYear(), month.getMonth() + 1, 1); drawPicker(); });
      header.append(previous, title, next);
      const grid = document.createElement('div');
      grid.className = 'date-picker-grid';
      ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach((day) => {
        const label = document.createElement('span');
        label.textContent = day;
        grid.append(label);
      });
      for (let i = 0; i < month.getDay(); i++) grid.append(document.createElement('span'));
      const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
      for (let day = 1; day <= days; day++) {
        const date = new Date(month.getFullYear(), month.getMonth(), day, 12);
        const key = dateKey(date);
        const dayAvailability = availability?.days.get(key);
        const unavailable = Boolean(dayAvailability && dayAvailability.is_future && dayAvailability.is_booked);
        const held = Boolean(dayAvailability && dayAvailability.is_future && dayAvailability.is_unavailable && !dayAvailability.is_booked);
        const expired = Boolean(dayAvailability && !dayAvailability.is_future);
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = day;
        button.disabled = key < dateField.min || expired || held || unavailable || (input === checkoutField && (!dateField.value || key < checkoutField.min || key > checkoutField.max));
        button.classList.toggle('is-booked', unavailable);
        button.classList.toggle('is-selected', !unavailable && key === input.value);
        button.setAttribute('aria-label', `${date.toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })}${held ? ', temporarily held while payment is being completed' : unavailable ? ', unavailable for this stay' : ''}`);
        if (held) button.title = 'Temporarily held while payment is being completed';
        else if (unavailable) button.title = 'This date is unavailable for check-in';
        button.addEventListener('click', () => {
          input.value = key;
          input.dispatchEvent(new Event('input', { bubbles: true }));
          if (input.value === key) { closePicker(); toggle.focus(); }
        });
        grid.append(button);
      }
      picker.append(header, grid);
    }

    toggle.addEventListener('click', () => {
      if (!picker.hidden) { closePicker(); return; }
      document.querySelectorAll('.date-picker').forEach((other) => { other.hidden = true; });
      document.querySelectorAll('.date-picker-toggle').forEach((other) => other.setAttribute('aria-expanded', 'false'));
      const value = input.value || (input === checkoutField ? dateField.value : '');
      const selectedDate = value ? new Date(`${value}T12:00:00`) : now;
      month = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
      drawPicker();
      picker.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
    });
    document.addEventListener('click', (event) => { if (!event.composedPath().includes(field)) closePicker(); });
    document.addEventListener('booking-availability-refresh', redrawPickerAvailability);
    field.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !picker.hidden) { closePicker(); toggle.focus(); } });
  });

  function refreshCalendarAvailability() {
    if (step !== 2 || document.hidden) return;
    dateField.min = manilaToday();
    now = new Date(`${dateField.min}T12:00:00`);
    const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    if (displayedMonth < currentMonth) displayedMonth = currentMonth;
    calendarCache.clear();
    renderCalendar();
    if (!nextButton.disabled && dateField.value) checkSelectedDates();
    document.dispatchEvent(new Event('booking-availability-refresh'));
  }
  setInterval(refreshCalendarAvailability, 30000);
  document.addEventListener('visibilitychange', refreshCalendarAvailability);

  updateGuestCounts(adultsField);
  updatePackage();
  updatePayment();
  showStep();
  renderCalendar();
})();
