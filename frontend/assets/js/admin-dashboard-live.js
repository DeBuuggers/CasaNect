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
  function renderBookings() {
    const view = get('dash-booking-view').value, today = data.revenue.business_date;
    const items = data.reservations.filter(item => view === 'all' || (view === 'active' ? active(item) : active(item) && dateKey(item.scheduled_start) === today));
    const rows = get('dash-booking-rows'); rows.replaceChildren();
    items.slice(0, 8).forEach(item => {
      const row = element('tr');
      [item.booking_reference, item.guest_name, `Room ${item.room_number}`, date(item.scheduled_start), date(item.scheduled_end), item.display_status].forEach(value => row.append(element('td', '', value)));
      const cell = element('td'), link = element('a', 'dash-quiet-link', 'Manage'); link.href = 'reservations-billing.php'; cell.append(link); row.append(cell); rows.append(row);
    });
    if (!items.length) { const row = element('tr'), cell = element('td', '', 'No bookings found.'); cell.colSpan = 7; row.append(cell); rows.append(row); }
    get('dash-booking-count').textContent = `Showing ${Math.min(items.length, 8)} of ${items.length} recent bookings`;
  }
  function renderSummary() {
    const today = data.revenue.business_date, recent = data.reservations;
    const arrivals = recent.filter(item => active(item) && dateKey(item.scheduled_start) === today).length;
    const departures = recent.filter(item => ['Checked-In', 'To Be Reviewed'].includes(item.status) && dateKey(item.scheduled_end) === today).length;
    get('dash-arrival-count').textContent = `${arrivals} arrivals today`;
    get('dash-departure-count').textContent = `${departures} departures today`;
    get('dash-date').textContent = new Intl.DateTimeFormat('en-PH', { dateStyle: 'full', timeZone: 'Asia/Manila' }).format(new Date(`${today}T12:00:00+08:00`));
    const target = get('dash-kpis'); target.replaceChildren();
    [['Active bookings', recent.filter(active).length, 'Among the latest 200 bookings'], ['Room occupancy', `${Number(data.occupancy.occupancy_percent).toFixed(1)}%`, `${data.occupancy.occupied_rooms} of ${data.occupancy.sellable_rooms} rooms`], ['Confirmed payments', money(data.revenue.total), 'Payments confirmed today']].forEach(([label, value, note]) => {
      const card = element('article', 'dash-summary-item'); card.append(element('h2', '', label), element('small', '', note), element('strong', '', String(value))); target.append(card);
    });
    const rooms = data.rooms.filter(room => room.is_active), available = rooms.filter(room => room.status === 'Available').length;
    get('dash-readiness').textContent = `${available} available`;
    get('dash-availability').textContent = `${available} of ${rooms.length} active rooms available`;
    const list = get('dash-rooms'); list.replaceChildren(); rooms.forEach(room => list.append(element('p', 'dash-room-row', `Room ${room.room_number} · ${room.type_name} · ${room.status}`)));
    const categories = new Map(); recent.filter(item => item.status !== 'Cancelled').forEach(item => { const room = rooms.find(r => String(r.room_number) === String(item.room_number)); const name = room?.type_name || 'Other'; categories.set(name, (categories.get(name) || 0) + 1); });
    get('dash-category-period').textContent = 'Latest 200 bookings';
    const categoryList = get('dash-categories'); categoryList.replaceChildren();
    if (!categories.size) categoryList.append(element('p', '', 'No bookings yet.'));
    [...categories].sort((a, b) => b[1] - a[1]).forEach(([name, count]) => { const bubble = element('div', 'dash-category-bubble'); bubble.append(element('strong', '', String(count)), element('span', '', name)); categoryList.append(bubble); });
  }
  function renderRevenue() {
    const days = period === 'daily' ? 1 : period === 'weekly' ? 7 : 30, records = data.revenue_history.slice(-days), chart = get('dash-chart'); chart.replaceChildren();
    const total = records.reduce((sum, record) => sum + Number(record.total), 0);
    chart.append(element('strong', 'dash-revenue-total', money(total)));
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 600 220'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Verified payments by business date');
    const max = Math.max(1, ...records.map(record => Number(record.total)));
    records.forEach((record, index) => { const bar = document.createElementNS(svg.namespaceURI, 'rect'), slot = 540 / Math.max(records.length, 1), width = Math.min(28, Math.max(2, slot - 3)); const height = Number(record.total) / max * 170; bar.setAttribute('x', 30 + index * slot + (slot - width) / 2); bar.setAttribute('y', 190 - height); bar.setAttribute('width', width); bar.setAttribute('height', height); bar.setAttribute('fill', '#5C836B'); const title = document.createElementNS(svg.namespaceURI, 'title'); title.textContent = `${record.business_date}: ${money(record.total)}`; bar.append(title); svg.append(bar); });
    chart.append(svg, element('p', 'dash-chart-caption', `Verified payments · ${records[0]?.business_date || '—'}${records.length > 1 ? ` to ${records.at(-1).business_date}` : ''}`));
    chart.append(element('p', 'dash-chart-caption', `Completed refunds: ${money(records.reduce((sum, record) => sum + Number(record.refunds), 0))}`));
    const breakdown = get('dash-breakdown'); breakdown.replaceChildren();
    [['Cash', 'cash'], ['Credit card', 'card'], ['Debit card', 'debit'], ['QRPh', 'qrph']].forEach(([label, key]) => breakdown.append(element('p', '', `${label}: ${money(records.reduce((sum, record) => sum + Number(record[key]), 0))}`)));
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
    const visibleReservations = room ? data.reservations.filter(item => String(item.room_number) === String(selectedRoom?.room_number)) : data.reservations;
    calendar.classList.toggle('is-weekly', calendarView === 'weekly'); calendar.replaceChildren();
    ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(day => calendar.append(element('div', 'dash-weekday', day)));
    get('dash-calendar-range').textContent = calendarView === 'weekly' ? `${start} – ${shift(start, 6)}` : new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(reference);
    for (let i = 0; i < length; i++) {
      const key = shift(start, i), day = element('div', 'dash-calendar-day');
      day.classList.toggle('is-selected', key === selected); day.classList.toggle('is-today', key === data.revenue.business_date); day.classList.toggle('is-other-month', calendarView === 'monthly' && key.slice(0, 7) !== anchor.slice(0, 7));
      const dayAvailability = availability.get(key.slice(0, 7))?.days.get(key);
      const unavailable = Boolean(dayAvailability && dayAvailability.is_future && dayAvailability.is_booked);
      const button = element('button', 'dash-day-number', String(Number(key.slice(-2)))); button.type = 'button'; button.classList.toggle('is-unavailable', unavailable); button.setAttribute('aria-label', `${key}${unavailable ? ', unavailable for arrival' : ''}`); button.addEventListener('click', () => { selected = key; renderCalendar(); }); day.append(button);
      const events = element('div', 'dash-day-events');
      visibleReservations.filter(item => item.status !== 'Cancelled' && dateKey(item.scheduled_start) <= key && dateKey(item.scheduled_end) >= key).slice(0, 3).forEach(item => { const link = element('a', 'dash-calendar-pill confirmed', `Room ${item.room_number} · ${item.display_status}`); link.href = 'reservations-billing.php'; events.append(link); }); day.append(events); calendar.append(day);
    }
    const details = get('dash-calendar-details'); details.replaceChildren(element('h3', '', selected));
    const matches = visibleReservations.filter(item => item.status !== 'Cancelled' && dateKey(item.scheduled_start) <= selected && dateKey(item.scheduled_end) >= selected);
    details.append(element('p', '', matches.length ? `${matches.length} stays among the latest 200 bookings.` : 'No stays found among the latest 200 bookings.'));
    matches.forEach(item => details.append(element('p', 'dash-detail-row', `${item.booking_reference} · ${item.guest_name} · Room ${item.room_number} · ${item.display_status}`)));
    root.querySelectorAll('[data-calendar-view]').forEach(button => { const isActive = button.dataset.calendarView === calendarView; button.classList.toggle('is-active', isActive); button.setAttribute('aria-pressed', String(isActive)); });
  }
  get('dash-booking-view').addEventListener('change', renderBookings);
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
  [['Cash drawer', 'cash-audit.php'], ['Inventory', 'inventory.php'], ['Guest directory', 'guests.php']].forEach(([label, href]) => { const link = element('a', 'dash-utility-link', label); link.href = href; get('dash-shortcuts').append(link); });
  fetch('../../../backend/api/dashboard.php').then(async response => { const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Could not load dashboard.'); return result; }).then(result => { data = result; anchor = selected = data.revenue.business_date; data.rooms.filter(room => room.is_active).forEach(room => { const option = element('option', '', `Room ${room.room_number}`); option.value = String(room.room_id); get('dash-calendar-room').append(option); }); renderSummary(); renderBookings(); renderRevenue(); renderCalendar(); }).catch(error => { get('dash-notice').textContent = error.message || 'Could not load dashboard.'; });
  setInterval(() => { if (data && !document.hidden && root.querySelector('.dash-calendar-disclosure')?.open && get('dash-calendar-room').value) { availabilityCache.clear(); renderCalendar(); } }, 30000);
})();
