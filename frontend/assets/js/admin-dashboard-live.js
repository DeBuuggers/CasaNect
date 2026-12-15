(() => {
  const root = document.querySelector('[data-dashboard-live]');
  if (!root) return;
  const get = id => document.getElementById(id);
  const money = value => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(value) || 0);
  const dateKey = value => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value));
  const date = value => value ? new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium' }).format(new Date(value)) : '—';
  const element = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; };
  let data, period = 'daily', calendarView = 'monthly', anchor, selected;
  const availabilityCache = new Map();
  const shift = (key, days) => { const d = new Date(`${key}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
  const active = item => ['Pending', 'Confirmed', 'Checked-In', 'To Be Reviewed'].includes(item.status);
  const statusClass = item => ({ 'Pending': 'pending', 'Confirmed': 'confirmed', 'Checked-In': 'checked-in', 'To Be Reviewed': 'review', 'Completed': 'completed' })[item.status] || 'other';
  function renderBookings() {
    const view = get('dash-booking-view').value, today = data.revenue.business_date;
    const activeRooms = new Set(data.rooms.filter(room => room.is_active).map(room => String(room.room_number)));
    const items = data.reservations.filter(item => activeRooms.has(String(item.room_number)) && (view === 'all' || (view === 'active' ? active(item) : active(item) && dateKey(item.scheduled_start) === today)));
    const rows = get('dash-booking-rows'); rows.replaceChildren();
    items.slice(0, 8).forEach(item => {
      const row = element('tr');
      const reference = element('td'); reference.append(element('span', 'dash-reference-pill', item.booking_reference)); row.append(reference);
      [item.guest_name, `Room ${item.room_number}`, date(item.scheduled_start), date(item.scheduled_end), item.display_status].forEach(value => row.append(element('td', '', value)));
      const cell = element('td'), link = element('a', 'dash-quiet-link', 'Manage'); link.href = 'reservations-billing.php'; cell.append(link); row.append(cell); rows.append(row);
    });
    if (!items.length) { const row = element('tr'), cell = element('td', '', 'No bookings found.'); cell.colSpan = 7; row.append(cell); rows.append(row); }
    get('dash-booking-count').textContent = `Showing ${Math.min(items.length, 8)} of ${items.length} bookings`;
  }
  function renderSummary() {
    const today = data.revenue.business_date, recent = data.reservations;
    const arrivals = recent.filter(item => active(item) && dateKey(item.scheduled_start) === today).length;
    const departures = recent.filter(item => ['Checked-In', 'To Be Reviewed'].includes(item.status) && dateKey(item.scheduled_end) === today).length;
    get('dash-arrival-count').textContent = String(arrivals);
    get('dash-departure-count').textContent = String(departures);
    get('dash-date').textContent = new Intl.DateTimeFormat('en-PH', { dateStyle: 'full', timeZone: 'Asia/Manila' }).format(new Date(`${today}T12:00:00+08:00`));
    const target = get('dash-kpis'); target.replaceChildren();
    [['Active Bookings', recent.filter(active).length, 'All Bookings'], ['Room Occupancy', `${Number(data.occupancy.occupancy_percent).toFixed(1)}%`, `${data.occupancy.occupied_rooms} of ${data.occupancy.sellable_rooms} rooms`], ['Confirmed Payments', money(data.revenue.total), 'Payments confirmed today']].forEach(([label, value, note]) => {
      const card = element('article', 'dash-summary-item'); card.append(element('h2', '', label), element('small', '', note), element('strong', '', String(value))); target.append(card);
    });
    const analytics = get('dash-booking-analytics'); analytics.replaceChildren();
    const statuses = [['Pending', 'pending', '#ad7b25'], ['Confirmed', 'confirmed', '#2e6947'], ['Checked-In', 'checked-in', '#315d91'], ['To Be Reviewed', 'review', '#a65f37'], ['Completed', 'completed', '#718378'], ['Cancelled', 'cancelled', '#ad6660']];
    const known = new Set(statuses.map(([status]) => status));
    const groups = statuses.map(([status, style, color]) => ({ status, style, color, count: recent.filter(item => item.status === status).length }));
    const other = recent.filter(item => !known.has(item.status)).length;
    if (other) groups.push({ status: 'Other', style: 'other', color: '#949d96', count: other });
    let offset = 0;
    const stops = groups.filter(group => group.count).map(group => { const start = offset; offset += group.count / recent.length * 100; return `${group.color} ${start}% ${offset}%`; });
    const chart = element('div', 'dash-analytics-chart'); chart.style.background = stops.length ? `conic-gradient(${stops.join(',')})` : '#e9f0e9'; chart.setAttribute('role', 'img'); chart.setAttribute('aria-label', recent.length ? `Bookings by status: ${groups.map(group => `${group.status}: ${group.count}`).join(', ')}` : 'No bookings');
    const center = element('div', 'dash-analytics-center'); center.append(element('strong', '', String(recent.length)), element('small', '', 'Bookings')); chart.append(center);
    const cards = element('div', 'dash-analytics-grid');
    groups.forEach(({status, style, count}) => {
      const card = element('article', 'dash-analytics-item'); card.dataset.status = style;
      card.append(element('span', 'dash-analytics-label', status), element('strong', '', String(count)), element('small', '', `${recent.length ? Math.round(count / recent.length * 100) : 0}% of all bookings`));
      cards.append(card);
    });
    analytics.append(chart, cards);
    renderRoomStatus();
    const categories = new Map(Object.entries(data.room_type_counts || {}));
    get('dash-category-period').textContent = 'All bookings';
    const categoryList = get('dash-categories'); categoryList.replaceChildren();
    if (!categories.size) categoryList.append(element('p', '', 'No bookings yet.'));
    const categoryTotal = [...categories.values()].reduce((sum, count) => sum + count, 0);
    [...categories].sort((a, b) => b[1] - a[1]).forEach(([name, count]) => {
      const item = element('div', 'dash-category-item');
      const heading = element('div', 'dash-category-heading');
      const label = element('span', 'dash-category-label');
      const icon = element('span', 'dash-category-icon'); icon.setAttribute('aria-hidden', 'true');
      label.append(icon, element('span', 'dash-category-name', name));
      heading.append(label, element('strong', 'dash-category-count', `${count} ${count === 1 ? 'booking' : 'bookings'}`));
      const track = element('div', 'dash-category-track'); track.setAttribute('aria-hidden', 'true');
      const fill = element('span', 'dash-category-fill'); fill.style.width = `${categoryTotal ? count / categoryTotal * 100 : 0}%`; track.append(fill);
      item.append(heading, track); categoryList.append(item);
    });
  }
  function renderRoomStatus() {
    const rooms = data.rooms.filter(room => room.is_active && String(room.room_number) !== '405'), available = rooms.filter(room => room.status === 'Available').length;
    get('dash-readiness').textContent = `${available} available`;
    const list = get('dash-rooms'); list.replaceChildren();
    const roomStatusClass = { 'Available': 'available', 'Occupied': 'occupied', 'For Cleaning': 'cleaning', 'Out of Service': 'out-of-service' };
    rooms.forEach(room => {
      const row = element('article', 'dash-room-row');
      const icon = element('span', 'dash-room-icon'); icon.setAttribute('aria-hidden', 'true');
      const details = element('div', 'dash-room-details'); details.append(element('strong', '', `Room ${room.room_number}`), element('span', '', room.type_name));
      const badge = element('span', 'dash-room-status', room.status); badge.dataset.status = roomStatusClass[room.status] || 'other';
      row.append(icon, details, badge); list.append(row);
    });
    if (!rooms.length) list.append(element('p', 'dash-room-empty', 'No active rooms available.'));
    const timestamp = new Date();
    const day = new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', month: 'long', day: 'numeric', year: 'numeric' }).format(timestamp);
    const time = new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit', hour12: true }).format(timestamp);
    get('dash-room-updated').textContent = `${day} at ${time}`;
  }
  function renderRevenue() {
    const days = period === 'daily' ? 1 : period === 'weekly' ? 7 : 30, records = data.revenue_history.slice(-days), chart = get('dash-chart'); chart.replaceChildren();
    const total = records.reduce((sum, record) => sum + (Number(record.total) || 0), 0);
    const summary = element('div', 'dash-revenue-summary'); summary.append(element('span', '', 'TOTAL VERIFIED'), element('strong', 'dash-revenue-total', money(total))); chart.append(summary);
    const paymentMethods = [['Cash', 'cash', '#2E6947'], ['Credit card', 'card', '#6187A5'], ['Debit card', 'debit', '#A78754'], ['QR Code Payment', 'qrph', '#7E6DA5']];
    const points = period === 'daily'
      ? paymentMethods.map(([label, key, color]) => ({ label: ({cash:'Cash', card:'Credit', debit:'Debit', qrph:'QR Code'})[key], value: Number(records[0]?.[key]) || 0, segments: [{ label, color, value: Number(records[0]?.[key]) || 0 }] }))
      : records.map(record => ({ label: new Intl.DateTimeFormat('en-PH', { month:'short', day:'numeric', timeZone:'UTC' }).format(new Date(`${record.business_date}T12:00:00Z`)), value:Number(record.total) || 0, segments: paymentMethods.map(([label, key, color]) => ({ label, color, value: Number(record[key]) || 0 })) }));
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 600 260'); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `${period === 'daily' ? 'Verified payments by method' : 'Verified payments by date'}. ${points.map(point => `${point.label}: ${money(point.value)}`).join('; ')}`);
    const addSvg = (tag, attrs, text) => { const node = document.createElementNS(svg.namespaceURI, tag); Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value))); if (text !== undefined) node.textContent = text; svg.append(node); return node; };
    const max = Math.max(0, ...points.map(point => Math.max(point.value, point.segments.reduce((sum, segment) => sum + Math.max(0, segment.value), 0)))), rawStep = max > 0 ? max / 4 : 1, magnitude = 10 ** Math.floor(Math.log10(rawStep)), step = Math.ceil(rawStep / magnitude) * magnitude, ceiling = step * 4;
    const compact = new Intl.NumberFormat('en-PH', { notation:'compact', maximumFractionDigits:1 });
    for (let i = 0; i <= 4; i++) {
      const y = 205 - i * 44;
      addSvg('text', { x:60, y:y + 4, 'text-anchor':'end', class:'dash-chart-axis' }, `₱${compact.format(i * step)}`);
    }
    const slot = 475 / Math.max(points.length, 1);
    const labelCount = Math.min(points.length, 4);
    const labelIndexes = new Set(Array.from({ length: labelCount }, (_, i) => labelCount === 1 ? 0 : Math.round(i * (points.length - 1) / (labelCount - 1))));
    points.forEach((point, index) => {
      const width = Math.min(period === 'daily' ? 58 : 30, Math.max(3, slot * .55)), x = 80 + index * slot + (slot - width) / 2;
      let bottom = 205;
      point.segments.forEach(segment => { const height = Math.max(0, segment.value) / ceiling * 176; if (!height) return; bottom -= height; const description = `${point.label} · ${segment.label}: ${money(segment.value)}`; const bar = addSvg('rect', { x, y:bottom, width, height, rx:Math.min(8, width / 2, height / 2), fill:segment.color, class:'dash-chart-bar', tabindex:0, 'aria-label':description }); const title = document.createElementNS(svg.namespaceURI, 'title'); title.textContent = description; bar.append(title); });
      if (labelIndexes.has(index)) addSvg('text', { x:x + width / 2, y:233, 'text-anchor':'middle', class:'dash-chart-axis' }, point.label);
    });
    const meta = element('div', 'dash-chart-meta');
    const refund = element('p', 'dash-refund'); refund.append(element('span', 'dash-refund-label', 'Complete Refund:'), element('strong', '', money(records.reduce((sum, record) => sum + (Number(record.refunds) || 0), 0)))); meta.append(refund);
    chart.append(svg, meta);
    if (max === 0) chart.append(element('p', 'dash-chart-empty', 'No verified payments for this period.'));
    const breakdown = get('dash-breakdown'); breakdown.replaceChildren();
    const methods = [['Cash', 'cash'], ['Credit Card', 'card'], ['Debit Card', 'debit'], ['QR Code Payment', 'qrph']].map(([label, key]) => ({ label, key, value: records.reduce((sum, record) => sum + (Number(record[key]) || 0), 0) }));
    const methodTotal = methods.reduce((sum, method) => sum + method.value, 0);
    methods.forEach(method => {
      const row = element('div', 'dash-method'); row.dataset.method = method.key;
      const heading = element('div', 'dash-method-heading');
      const name = element('span', 'dash-method-name', method.label); name.prepend(element('i', 'dash-method-dot'));
      heading.append(name, element('strong', '', money(method.value)));
      const track = element('div', 'dash-method-track'), fill = element('span', 'dash-method-fill');
      fill.style.width = `${methodTotal > 0 ? Math.min(100, Math.max(0, method.value / methodTotal * 100)) : 0}%`;
      track.setAttribute('aria-hidden', 'true'); track.append(fill); row.append(heading, track); breakdown.append(row);
    });
    root.querySelectorAll('[data-dash-period]').forEach(button => { const selectedPeriod = button.dataset.dashPeriod === period; button.classList.toggle('is-active', selectedPeriod); button.setAttribute('aria-pressed', String(selectedPeriod)); });
  }
  function calendarMonthData(month, room, packageValue, nights) {
    const key = `${room}:${packageValue}:${nights}:${month}`;
    let entry = availabilityCache.get(key);
    if (entry && entry.finishedAt && Date.now() - entry.finishedAt > 30000) {
      availabilityCache.delete(key);
      entry = null;
    }
    if (!entry) {
      entry = { state: 'loading', days: new Map(), finishedAt: 0 };
      availabilityCache.set(key, entry);
      const params = new URLSearchParams({ action: 'calendar', room_id: room, package: packageValue, nights: String(nights), month });
      fetch(`../../../backend/api/bookings.php?${params}`).then(async response => {
        const result = await response.json();
        if (!response.ok || !Array.isArray(result.days)) throw new Error('Availability unavailable');
        entry.days = new Map(result.days.map(day => [day.date, day]));
        entry.state = 'ready';
      }).catch(() => { entry.state = 'error'; }).finally(() => {
        entry.finishedAt = Date.now();
        if (data) renderCalendar();
      });
    }
    return entry;
  }

  function openCalendarDay(key, roomNumber) {
    const dialog = element('dialog', 'dash-day-dialog');
    dialog.setAttribute('aria-labelledby', 'dash-day-dialog-title');
    const shell = element('div', 'dash-day-dialog-shell'), header = element('header', 'dash-day-dialog-header');
    const heading = element('div'), eyebrow = element('p', 'dash-day-dialog-eyebrow', 'BOOKING CALENDAR');
    const title = element('h2', '', date(`${key}T12:00:00+08:00`)); title.id = 'dash-day-dialog-title';
    const subtitle = element('p', 'dash-day-dialog-subtitle', roomNumber ? `Reservations for Room ${roomNumber}` : 'Reservations scheduled for this day');
    heading.append(eyebrow, title, subtitle);
    const close = element('button', 'dash-day-dialog-close', '×'); close.type = 'button'; close.setAttribute('aria-label', 'Close day details'); close.addEventListener('click', () => dialog.close());
    header.append(heading, close);
    const content = element('div', 'dash-day-dialog-content'), count = element('p', 'dash-day-dialog-count', 'Loading reservations…'), list = element('div', 'dash-day-dialog-list');
    content.append(count, list); shell.append(header, content); dialog.append(shell); document.body.append(dialog);
    dialog.addEventListener('close', () => { dialog.remove(); get('dash-calendar').querySelector('.is-selected .dash-day-number')?.focus({ preventScroll: true }); }, { once: true });
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.showModal();
    fetch('../../../backend/api/dashboard.php', { cache: 'no-store' }).then(async response => {
      const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Could not load reservations.'); return result;
    }).then(result => {
      if (!dialog.isConnected) return;
      const activeRooms = new Set(result.rooms.filter(room => room.is_active).map(room => String(room.room_number)));
      const matches = result.reservations.filter(item => item.status !== 'Cancelled' && activeRooms.has(String(item.room_number)) && (!roomNumber || String(item.room_number) === String(roomNumber)) && dateKey(item.scheduled_start) <= key && dateKey(item.scheduled_end) >= key).sort((a, b) => new Date(a.scheduled_start) - new Date(b.scheduled_start));
      count.textContent = `${matches.length} ${matches.length === 1 ? 'reservation' : 'reservations'}`;
      if (!matches.length) { list.append(element('p', 'dash-day-dialog-empty', 'No reservations for this date.')); return; }
      const time = value => new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
      matches.forEach(item => {
        const card = element('article', 'dash-day-dialog-item');
        const top = element('div', 'dash-day-dialog-item-top'), identity = element('div');
        identity.append(element('h3', '', `Room ${item.room_number}`), element('p', '', item.booking_reference));
        const badge = element('span', 'dash-day-dialog-status', item.display_status || item.status); badge.dataset.status = statusClass(item);
        top.append(identity, badge);
        const guest = element('p', 'dash-day-dialog-guest', item.guest_name || 'Guest');
        const times = element('div', 'dash-day-dialog-times');
        [['Check-In', item.scheduled_start], ['Check-Out', item.scheduled_end]].forEach(([label, value]) => { const detail = element('div'); detail.append(element('span', '', label), element('strong', '', time(value))); times.append(detail); });
        const link = element('a', 'dash-day-dialog-link', 'View Booking'); link.href = `reservations-billing.php?reservation_id=${encodeURIComponent(item.reservation_id)}`;
        card.append(top, guest, times, link); list.append(card);
      });
    }).catch(error => { if (dialog.isConnected) { count.textContent = 'Unable to load reservations'; list.append(element('p', 'dash-day-dialog-empty', error.message || 'Please try again.')); } });
  }

  function renderCalendar() {
    const calendar = get('dash-calendar'), reference = new Date(`${anchor}T12:00:00Z`), weekday = reference.getUTCDay();
    const first = calendarView === 'monthly' ? `${anchor.slice(0, 7)}-01` : anchor;
    const start = shift(first, -new Date(`${first}T12:00:00Z`).getUTCDay());
    const length = calendarView === 'weekly' ? 7 : 42;
    const room = get('dash-calendar-room').value, packageValue = get('dash-calendar-package').value;
    const nightsField = get('dash-calendar-nights');
    nightsField.disabled = packageValue !== 'overnight';
    const nights = packageValue === 'overnight' ? Number(nightsField.value) : 1;
    const validNights = Number.isInteger(nights) && nights >= 1 && nights <= 60;
    const months = [...new Set(Array.from({ length }, (_, i) => shift(start, i).slice(0, 7)))];
    const availability = new Map();
    if (room && validNights) months.forEach(month => availability.set(month, calendarMonthData(month, room, packageValue, nights)));
    const states = [...availability.values()].map(entry => entry.state);
    get('dash-calendar-availability').textContent = !room ? 'Select a room to see booked dates.'
      : !validNights ? 'Enter between 1 and 60 nights.'
      : states.includes('error') ? 'Some availability could not be loaded. Refresh the calendar to try again.'
      : states.includes('loading') ? 'Checking room availability…'
      : 'Red dates overlap a submitted booking for the selected room and package. The full stay is checked before booking.';
    const selectedRoom = room ? data.rooms.find(item => String(item.room_id) === room) : null;
    const activeRooms = new Set(data.rooms.filter(item => item.is_active).map(item => String(item.room_number)));
    const visibleReservations = data.reservations.filter(item => activeRooms.has(String(item.room_number)) && (!room || String(item.room_number) === String(selectedRoom?.room_number)));
    calendar.classList.toggle('is-weekly', calendarView === 'weekly'); calendar.replaceChildren();
    ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(day => calendar.append(element('div', 'dash-weekday', day)));
    get('dash-calendar-range').textContent = calendarView === 'weekly' ? `${start} – ${shift(start, 6)}` : new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(reference);
    for (let i = 0; i < length; i++) {
      const key = shift(start, i), day = element('div', 'dash-calendar-day');
      day.classList.toggle('is-selected', key === selected); day.classList.toggle('is-today', key === data.revenue.business_date); day.classList.toggle('is-other-month', calendarView === 'monthly' && key.slice(0, 7) !== anchor.slice(0, 7));
      const dayAvailability = availability.get(key.slice(0, 7))?.days.get(key);
      const unavailable = Boolean(dayAvailability && dayAvailability.is_future && dayAvailability.is_booked);
      const button = element('button', 'dash-day-number', String(Number(key.slice(-2)))); button.type = 'button'; button.classList.toggle('is-unavailable', unavailable); button.setAttribute('aria-label', `View reservations for ${key}${unavailable ? ', unavailable for arrival' : ''}`); day.append(button);
      const events = element('div', 'dash-day-events');
      const dayItems = visibleReservations.filter(item => item.status !== 'Cancelled' && dateKey(item.scheduled_start) <= key && dateKey(item.scheduled_end) >= key);
      dayItems.slice(0, 2).forEach(item => { const label = item.status === 'Completed' ? 'Completed' : item.display_status; const text = `Room ${item.room_number} · ${label}`; const pill = element('span', 'dash-calendar-pill', text); pill.title = text; pill.dataset.status = statusClass(item); events.append(pill); });
      if (dayItems.length > 2) events.append(element('span', 'dash-more', `+${dayItems.length - 2} more`));
      day.addEventListener('click', () => { selected = key; renderCalendar(); openCalendarDay(key, selectedRoom?.room_number || ''); });
      day.append(events); calendar.append(day);
    }
    root.querySelectorAll('[data-calendar-view]').forEach(button => { const isActive = button.dataset.calendarView === calendarView; button.classList.toggle('is-active', isActive); button.setAttribute('aria-pressed', String(isActive)); });
    const details = get('dash-calendar-details'); if (!details) return; details.replaceChildren();
    const matches = visibleReservations.filter(item => item.status !== 'Cancelled' && dateKey(item.scheduled_start) <= selected && dateKey(item.scheduled_end) >= selected);
    const heading = element('div', 'dash-agenda-heading');
    const selectedDate = element('div'); selectedDate.append(element('span', 'dash-agenda-label', 'SELECTED DATE'), element('h3', '', date(`${selected}T12:00:00+08:00`)));
    heading.append(selectedDate, element('span', 'dash-agenda-count', `${matches.length} ${matches.length === 1 ? 'stay' : 'stays'}`)); details.append(heading);
    if (!matches.length) details.append(element('p', 'dash-agenda-empty', 'No stays found for this date.'));
    matches.forEach(item => {
      const row = element('article', 'dash-agenda-item'); row.dataset.status = statusClass(item);
      const body = element('div', 'dash-agenda-item-copy'); body.append(element('strong', '', item.guest_name), element('p', '', `Room ${item.room_number} · ${item.booking_reference}`));
      const badge = element('span', 'dash-agenda-status', item.display_status); badge.dataset.status = statusClass(item);
      const link = element('a', 'dash-agenda-link', 'View booking'); link.href = `reservations-billing.php?reservation_id=${encodeURIComponent(item.reservation_id)}`;
      row.append(body, badge, link); details.append(row);
    });
  }
  get('dash-booking-view').addEventListener('change', renderBookings);
  root.querySelectorAll('[data-booking-view]').forEach(option => option.addEventListener('click', () => {
    const select = get('dash-booking-view'), trigger = get('dash-booking-filter-button');
    select.value = option.dataset.bookingView;
    trigger.querySelector('span').textContent = option.textContent;
    trigger.setAttribute('aria-label', `Booking view: ${option.textContent}`);
    root.querySelectorAll('[data-booking-view]').forEach(item => { const selected = item === option; item.classList.toggle('active', selected); if (selected) item.setAttribute('aria-current', 'true'); else item.removeAttribute('aria-current'); });
    if (data) select.dispatchEvent(new Event('change', { bubbles: true }));
  }));
  ['dash-calendar-room', 'dash-calendar-package', 'dash-calendar-nights'].forEach(id => get(id).addEventListener('input', () => { if (data) renderCalendar(); }));
  root.querySelectorAll('[data-dash-period]').forEach(button => button.addEventListener('click', () => { period = button.dataset.dashPeriod; renderRevenue(); }));
  root.querySelectorAll('[data-calendar-view]').forEach(button => button.addEventListener('click', () => { calendarView = button.dataset.calendarView; renderCalendar(); }));
  root.querySelectorAll('[data-calendar-nav]').forEach(button => button.addEventListener('click', () => {
    const direction = button.dataset.calendarNav;
    if (direction === 'today') anchor = selected = data.revenue.business_date;
    else if (calendarView === 'weekly') anchor = shift(anchor, direction === 'next' ? 7 : -7);
    else { const d = new Date(`${anchor.slice(0, 7)}-01T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + (direction === 'next' ? 1 : -1)); anchor = d.toISOString().slice(0, 10); }
    renderCalendar();
  }));
  function populateCalendarDropdown(name) {
    const select = get(`dash-calendar-${name}`), menu = get(`dash-calendar-${name}-menu`), display = get(`dash-calendar-${name}-value`);
    menu.replaceChildren();
    [...select.options].forEach(option => {
      const button = element('button', 'dropdown-item', option.textContent);
      button.type = 'button';
      button.classList.toggle('active', option.value === select.value);
      if (option.value === select.value) button.setAttribute('aria-current', 'true');
      button.addEventListener('click', () => {
        select.value = option.value;
        display.textContent = option.textContent;
        menu.querySelectorAll('.dropdown-item').forEach(item => { item.classList.toggle('active', item === button); if (item === button) item.setAttribute('aria-current', 'true'); else item.removeAttribute('aria-current'); });
        select.dispatchEvent(new Event('input', { bubbles: true }));
      });
      menu.append(button);
    });
  }
  function syncCalendarRooms() {
    const select = get('dash-calendar-room'), current = select.value;
    const rooms = data.rooms.filter(room => room.is_active);
    const oldOptions = [...select.options].slice(1).map(option => `${option.value}:${option.textContent}`);
    const newOptions = rooms.map(room => `${room.room_id}:Room ${room.room_number}`);
    if (JSON.stringify(oldOptions) === JSON.stringify(newOptions)) return false;
    select.replaceChildren(new Option('All rooms', ''));
    rooms.forEach(room => { const option = element('option', '', `Room ${room.room_number}`); option.value = String(room.room_id); select.append(option); });
    select.value = rooms.some(room => String(room.room_id) === current) ? current : '';
    get('dash-calendar-room-value').textContent = select.selectedOptions[0].textContent;
    populateCalendarDropdown('room');
    return true;
  }
  fetch('../../../backend/api/dashboard.php').then(async response => { const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Could not load dashboard.'); return result; }).then(result => { data = result; anchor = selected = data.revenue.business_date; syncCalendarRooms(); populateCalendarDropdown('room'); populateCalendarDropdown('package'); renderSummary(); renderBookings(); renderRevenue(); renderCalendar(); }).catch(error => { get('dash-notice').textContent = error.message || 'Could not load dashboard.'; });
  let refreshingRooms = false;
  async function refreshRooms() {
    if (!data || document.hidden || refreshingRooms) return;
    refreshingRooms = true;
    try {
      const response = await fetch('../../../backend/api/dashboard.php?action=rooms', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not refresh room status.');
      data.rooms = result.rooms;
      renderRoomStatus();
      if (syncCalendarRooms()) { availabilityCache.clear(); renderBookings(); renderCalendar(); }
    } catch {
      get('dash-room-updated').textContent = 'Unable to refresh room status';
    } finally {
      refreshingRooms = false;
    }
  }
  setInterval(refreshRooms, 15000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshRooms(); });
  setInterval(() => { if (data && !document.hidden && get('dash-calendar-room').value) { availabilityCache.clear(); renderCalendar(); } }, 30000);
})();
