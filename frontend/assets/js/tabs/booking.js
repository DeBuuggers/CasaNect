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
const qrTimer = document.querySelector('#qr-timer');
const qrReminder = document.querySelector('#qr-reminder');
const paymentExpired = document.querySelector('#payment-expired');
const qrProof = document.querySelector('#qr-proof');
let qrDeadline = null;
let qrInterval = null;
let step = 1;

document.querySelectorAll('input[name="package"]').forEach((input) => input.addEventListener('change', updatePackage));
nextButton.addEventListener('click', () => { if (validateStep()) { step++; showStep(); } });
backButton.addEventListener('click', () => { step--; showStep(); });
document.querySelector('#booking-form').addEventListener('submit', (event) => event.preventDefault());

const localDate = new Date();
localDate.setMinutes(localDate.getMinutes() - localDate.getTimezoneOffset());
dateField.min = localDate.toISOString().slice(0, 10);
const calendarGrid = document.querySelector('#calendar-grid');
const calendarMonth = document.querySelector('#calendar-month');
const previousMonth = document.querySelector('#previous-month');
const now = new Date();
let displayedMonth = new Date(now.getFullYear(), now.getMonth(), 1);

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isSampleBooked(date) {
  return (date.getDate() + Number(booking.dataset.number) + date.getMonth()) % 7 === 0;
}

function hasBookedNight(checkIn, checkout) {
  if (!checkIn || !checkout || checkout <= checkIn) return false;
  const date = new Date(`${checkIn}T12:00:00`);
  while (dateKey(date) < checkout) {
    if (isSampleBooked(date)) return true;
    date.setDate(date.getDate() + 1);
  }
  return false;
}

function showCalendarError() {
  calendarError.textContent = 'Your selected stay includes a booked date. Please choose a different checkout date.';
  calendarError.classList.remove('d-none');
}

function validateDate() {
  const value = dateField.value;
  const date = value ? new Date(`${value}T12:00:00`) : null;
  dateField.setCustomValidity(date && isSampleBooked(date) ? 'This sample date is booked. Please choose another date.' : '');
}

function renderCalendar() {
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
    const booked = isSampleBooked(date);
    const past = key < dateField.min;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'calendar-day';
    button.textContent = day;
    const choosingCheckout = document.querySelector('input[name="package"]:checked')?.value === 'overnight' && dateField.value && !checkoutField.value;
    button.disabled = past || (booked && !(choosingCheckout && key > dateField.value));
    button.classList.toggle('is-booked', booked && !past);
    button.classList.toggle('is-selected', key === dateField.value || key === checkoutField.value);
    button.classList.toggle('in-range', Boolean(!booked && dateField.value && checkoutField.value && key > dateField.value && key < checkoutField.value));
    button.setAttribute('aria-label', `${date.toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })}, ${past ? 'past date' : booked ? 'sample booked' : 'sample available'}`);
    if (key === dateField.value || key === checkoutField.value) button.setAttribute('aria-pressed', 'true');
    button.addEventListener('click', () => {
      if (choosingCheckout && key > dateField.value) {
        if (hasBookedNight(dateField.value, key)) {
          showCalendarError();
          return;
        }
        checkoutField.value = key;
        updateNightCount();
      } else {
        if (booked) return;
        dateField.value = key;
        checkoutField.value = '';
        updateCheckout();
        validateDate();
      }
      error.classList.add('d-none');
      calendarError.classList.add('d-none');
      updateCalendarInstruction();
      renderCalendar();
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
  updateCheckout();
  validateDate();
  calendarError.classList.add('d-none');
  if (hasBookedNight(dateField.value, checkoutField.value)) {
    checkoutField.value = '';
    updateNightCount();
    showCalendarError();
  }
  if (dateField.value) {
    const date = new Date(`${dateField.value}T12:00:00`);
    displayedMonth = new Date(date.getFullYear(), date.getMonth(), 1);
  }
  updateCalendarInstruction();
  renderCalendar();
});
function updateCheckout() {
  if (!dateField.value) return;
  const next = new Date(`${dateField.value}T12:00:00`);
  next.setDate(next.getDate() + 1);
  checkoutField.min = dateKey(next);
  if (checkoutField.value && checkoutField.value < checkoutField.min) checkoutField.value = '';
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
  document.querySelector('#calendar-instruction').textContent = !dateField.value
    ? 'Choose your check-in date on the calendar to start planning your stay.'
    : overnight && !checkoutField.value
      ? 'Now choose your checkout date to complete your stay.'
      : overnight ? 'Your dates are selected. Choose another date to start over, or adjust the fields below.' : 'Your check-in date is selected. Choose another date if you wish to change it.';
}

function updatePackage() {
  const selected = document.querySelector('input[name="package"]:checked');
  nextButton.setAttribute('aria-disabled', String(!selected && step === 1));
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
}

checkoutField.addEventListener('input', () => {
  checkoutField.setCustomValidity('');
  calendarError.classList.add('d-none');
  if (hasBookedNight(dateField.value, checkoutField.value)) {
    checkoutField.value = '';
    showCalendarError();
  }
  updateNightCount();
  updateCalendarInstruction();
  renderCalendar();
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
  const guests = adults + ages.length;
  const extras = Math.max(0, guests - 2);
  const youngChildren = ages.filter((age) => age > 0 && age < 72).length;
  const freeChild = extras > 0 && youngChildren > 0 ? 1 : 0;
  return { adults, ages, guests, charge: (extras - freeChild) * 350 };
}

function selectedExtras() {
  const extras = [];
  if (document.querySelector('#extra-bed').checked) extras.push(['Extra Bed', 350]);
  for (const [id, name] of [['toiletries', 'Toothbrush and Toothpaste'], ['slippers', 'Slippers']]) {
    const checkbox = document.querySelector(`#${id}`);
    const quantity = document.querySelector(`#${id}-quantity`);
    if (checkbox.checked && quantity.checkValidity()) extras.push([`${name} × ${quantity.value}`, 20 * Number(quantity.value)]);
  }
  return extras;
}

function updateCharge() {
  const incomplete = [...agesContainer.querySelectorAll('select')].some((input) => input.value === '' || !input.checkValidity());
  const invalidQuantity = ['toiletries', 'slippers'].some((id) => document.querySelector(`#${id}`).checked && !document.querySelector(`#${id}-quantity`).checkValidity());
  const summary = document.querySelector('#guest-charge');
  summary.replaceChildren();
  const rows = [[ 'Additional Guests', incomplete ? 'Enter all child ages' : money(guestDetails().charge) ], ...selectedExtras().map(([name, amount]) => [name, money(amount)])];
  if (!incomplete && !invalidQuantity) rows.push(['Total Additional Charges', money(guestDetails().charge + selectedExtras().reduce((total, [, amount]) => total + amount, 0))]);
  if (invalidQuantity) rows.push(['Add-ons', 'Enter a valid quantity']);
  rows.forEach(([label, value]) => {
    const row = document.createElement('div');
    const title = document.createElement('span');
    const amount = document.createElement('strong');
    if (label === 'Additional Guests' && incomplete) amount.className = 'guest-charge-reminder';
    const [name, quantity] = label.split(' × ');
    title.textContent = name;
    if (quantity) {
      const badge = document.createElement('span');
      badge.className = 'guest-charge-quantity';
      badge.textContent = `× ${quantity}`;
      title.append(' ', badge);
    }
    amount.textContent = value;
    row.append(title, amount);
    summary.append(row);
  });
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
  document.querySelector('#preview-confirm').hidden = step !== 5;
  nextButton.setAttribute('aria-disabled', String((step === 1 && !document.querySelector('input[name="package"]:checked')) || (step === 4 && !document.querySelector('input[name="payment"]:checked'))));
  error.classList.add('d-none');
  calendarError.classList.add('d-none');
  if (step === 5) updateSummary();
}

function updatePayment() {
  const selected = document.querySelector('input[name="payment"]:checked');
  if (step === 4) nextButton.setAttribute('aria-disabled', String(!selected));
  document.querySelectorAll('input[name="payment"]').forEach((input) => {
    document.getElementById(input.getAttribute('aria-describedby')).hidden = !input.checked;
  });
  document.querySelector('#qr-payment').hidden = selected?.value !== 'Maya & GCash';
  if (selected) paymentExpired.hidden = true;
  if (selected?.value === 'Maya & GCash') {
    if (qrDeadline === null) {
      qrDeadline = Date.now() + 15 * 60 * 1000;
      qrInterval = setInterval(updateQrTimer, 1000);
    }
    updateQrTimer();
  }
  error.classList.add('d-none');
}

function updateQrTimer() {
  if (qrDeadline === null) return false;
  const remaining = Math.max(0, Math.ceil((qrDeadline - Date.now()) / 1000));
  qrTimer.textContent = `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`;
  qrTimer.classList.toggle('is-low', remaining <= 300);
  qrReminder.hidden = remaining > 300 || remaining === 0;
  qrReminder.textContent = remaining <= 300 ? 'Five minutes or less remain to complete your payment' : '';
  if (remaining === 0) {
    clearInterval(qrInterval);
    qrInterval = null;
    const wasSelected = document.querySelector('input[name="payment"]:checked')?.value === 'Maya & GCash';
    qrDeadline = null;
    qrProof.value = '';
    document.querySelectorAll('input[name="wallet"]').forEach((input) => { input.checked = false; });
    document.querySelector('#wallet-placeholder-text').textContent = 'Select Maya or GCash to view payment details.';
    if (wasSelected) {
      document.querySelectorAll('input[name="payment"]').forEach((input) => { input.checked = false; });
      step = 4;
      showStep();
      updatePayment();
      paymentExpired.hidden = false;
    }
    return true;
  }
  return false;
}

document.querySelectorAll('input[name="wallet"]').forEach((input) => {
  input.addEventListener('change', () => {
    document.querySelector('#wallet-placeholder-text').textContent = `${input.value} payment image is not yet available. Please do not send payment.`;
    error.classList.add('d-none');
  });
});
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
    if (hasBookedNight(dateField.value, checkoutField.value)) {
      showCalendarError();
      return false;
    }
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
    for (const id of ['toiletries', 'slippers']) {
      const quantity = document.querySelector(`#${id}-quantity`);
      if (document.querySelector(`#${id}`).checked && !quantity.reportValidity()) return false;
    }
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
  if (step === 4 && document.querySelector('input[name="payment"]:checked').value === 'Maya & GCash') {
    if (updateQrTimer()) return false;
    if (qrDeadline === null) {
      error.textContent = 'Please select Maya & GCash again to start the payment window.';
      error.classList.remove('d-none');
      return false;
    }
    if (!document.querySelector('input[name="wallet"]:checked')) {
      error.textContent = 'Please select Maya or GCash.';
      error.classList.remove('d-none');
      return false;
    }
    if (!qrProof.files.length || !qrProof.files[0].type.startsWith('image/')) {
      error.textContent = 'Please choose an image for the payment screenshot.';
      error.classList.remove('d-none');
      qrProof.focus();
      return false;
    }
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
  const nights = packageValue === 'overnight' ? nightCount() : 0;
  const rate = packageValue === 'overnight' ? (nights >= 3 ? longRate : baseRate) : promoRate;
  const roomCharge = packageValue === 'overnight' ? rate * nights : rate;
  const formatDate = (value) => value.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
  const extras = selectedExtras();
  const subtotal = roomCharge + guests.charge + extras.reduce((sum, item) => sum + item[1], 0);
  const fee = document.querySelector('#physical-receipt').checked ? subtotal * 0.035 : 0;
  const payment = document.querySelector('input[name="payment"]:checked').value;
  const wallet = document.querySelector('input[name="wallet"]:checked')?.value;
  const rows = [
    ['Room', `Room ${booking.dataset.number} (${booking.dataset.type})`],
    ['Check-in', `${formatDate(date)} · ${selected[1]}`], ['Check-Out', `${formatDate(checkout)} · ${selected[2]}`],
    ['Package', selected[0]], ['Guests', `${guests.adults} ${guests.adults <= 1 ? 'adult' : 'adults'}, ${guests.ages.length} ${guests.ages.length <= 1 ? 'child' : 'children'}${guests.ages.length ? ` (ages: ${guests.ages.map((age) => age < 12 ? `${age} month${age === 1 ? '' : 's'}` : `${age / 12} year${age === 12 ? '' : 's'}`).join(', ')})` : ''}`],
    ['Payment', payment === 'Maya & GCash' ? wallet : payment], ...(payment === 'Maya & GCash' ? [['Payment status', 'Pending Confirmation']] : []), [packageValue === 'overnight' ? `Room rate (${nights} night${nights === 1 ? '' : 's'} x ${money(rate)})` : '10-hour promo rate', money(roomCharge)], ['Additional guests', money(guests.charge)],
    ...extras.map(([name, price]) => [name, money(price)]), ['Discount', 'For verification at check-in'], ['Subtotal', money(subtotal)], ['Physical receipt fee', money(fee)]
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
  document.querySelector('#booking-total').textContent = `Estimated total: ${money(subtotal + fee)}`;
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
['toiletries', 'slippers'].forEach((id) => {
  const checkbox = document.querySelector(`#${id}`);
  const quantity = document.querySelector(`#${id}-quantity`);
  checkbox.addEventListener('change', () => { quantity.disabled = !checkbox.checked; updateCharge(); });
  quantity.addEventListener('input', updateCharge);
});
document.querySelector('#extra-bed').addEventListener('change', updateCharge);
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
document.querySelector('#physical-receipt').addEventListener('change', updateSummary);
document.querySelector('#preview-confirm').addEventListener('click', () => {
  if (document.querySelector('input[name="payment"]:checked').value === 'Maya & GCash' && (qrDeadline === null || Date.now() >= qrDeadline)) {
    updateQrTimer();
    return;
  }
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
  confirmation.showModal();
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

  function drawPicker() {
    picker.replaceChildren();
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
      const booked = isSampleBooked(date);
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = day;
      button.disabled = key < dateField.min || (input === dateField && booked) || (input === checkoutField && (!dateField.value || key <= dateField.value));
      button.classList.toggle('is-booked', booked && key >= dateField.min);
      button.classList.toggle('is-selected', key === input.value);
      button.setAttribute('aria-label', date.toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' }) + (booked ? ', sample booked' : ''));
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
  field.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !picker.hidden) { closePicker(); toggle.focus(); } });
});

updateGuestCounts(adultsField);
updatePackage();
updatePayment();
showStep();
renderCalendar();
})();
