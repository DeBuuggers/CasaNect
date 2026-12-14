



(() => {
  'use strict';
  const key = 'casa-operations-v3:' + location.pathname.split('/')[1], modules = {}, copy = v => structuredClone(v); let saved = {}, storedVersion = null; try { storedVersion = localStorage.getItem(key); } catch (e) { }
  try { saved = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) { saved = {}; }
  let role = 'staff'; try { role = sessionStorage.getItem(key + ':role') || 'staff'; } catch (e) { }
  function persist() { if (localStorage.getItem(key) !== storedVersion) throw Error('Property records changed in another tab. Reload and review the latest details before saving.'); try { const next = JSON.stringify({ ...saved, ...modules }); localStorage.setItem(key, next); storedVersion = next; } catch (e) { window.dispatchEvent(new CustomEvent('admin-storage-error')); throw Error('Unable to save records in this browser. Free storage space and try again.'); } }
  const api = {
    modules, businessDate(value) { const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(value)); return ['year', 'month', 'day'].map(t => parts.find(p => p.type === t).value).join('-'); }, bind(name, data) { const stored = saved[name]; if (stored) for (const [k, v] of Object.entries(data)) { if (Array.isArray(v) && Array.isArray(stored[k])) v.splice(0, v.length, ...stored[k]); } modules[name] = data; return !!stored; }, initialize() { if (!storedVersion) persist(); }, statusLabel(value) { return ({ Completed: 'Checked-Out', 'To Be Reviewed': 'Checkout Review', 'For Cleaning': 'Needs Cleaning', 'Out of Service': 'Under Maintenance' })[value] || value; }, get role() { return role; }, setRole(value) { if (!['staff', 'manager', 'owner', 'super_admin'].includes(value)) throw Error('Invalid session role.'); role = value; try { sessionStorage.setItem(key + ':role', value); } catch (e) { } window.dispatchEvent(new CustomEvent('admin-role-change')); }, persist,
    wrap(service, methods, after) { for (const name of methods) { const original = service[name]; if (typeof original !== 'function') continue; service[name] = function (...args) { if (api.stale || localStorage.getItem(key) !== storedVersion) throw Error('Records changed in another browser tab. Reload before saving.'); const outer = !api.depth; if (outer) api.snapshot = copy(modules); api.depth = (api.depth || 0) + 1; const done = result => { after?.(name, args, result); api.depth--; if (outer) { api.reconcile(); persist(); api.snapshot = null; window.dispatchEvent(new CustomEvent('admin-data-change')); } return result; }, abort = error => { api.depth = Math.max(0, api.depth - 1); if (outer && api.snapshot) { for (const [module, data] of Object.entries(modules)) for (const [field, value] of Object.entries(data)) if (Array.isArray(value)) value.splice(0, value.length, ...api.snapshot[module][field].map(previous => { if (!previous || typeof previous !== 'object') return previous; const id = ['history_id', 'movement_id', 'payment_id', 'audit_id', 'log_id', 'id', 'expense_id', 'lock_id', 'reservation_id', 'guest_id', 'room_number', 'number', 'item_id', 'shift_id', 'add_on_id', 'room_type_id', 'discount_id', 'announcement_id', 'inquiry_id'].find(k => previous[k] !== undefined), existing = id ? value.find(item => item[id] === previous[id]) : null; if (!existing) return previous; for (const key of Object.keys(existing)) if (!(key in previous)) delete existing[key]; return Object.assign(existing, previous); })); api.reconcile(); api.snapshot = null; } throw error; }; try { const result = original.apply(this, args); return result && typeof result.then === 'function' ? result.then(done, abort) : done(result); } catch (error) { return abort(error); } }; } },
    reconcile() {
      const R = modules.reservations, M = modules.rooms, G = modules.guests, I = modules.inventory, C = modules.cash; if (!R) return;
      if (M) for (const room of M.rooms) { const source = R.rooms.find(r => r.number === room.room_number), booking = R.reservations.find(r => r.room_number === room.room_number && ['Checked-In', 'To Be Reviewed'].includes(r.status)); if (room.status !== source.state) M.history.push({ history_id: 'SYNC-' + Date.now() + '-' + room.room_number, room_number: room.room_number, kind: 'status', old_status: room.status, new_status: source.state, reason: source.state === 'For Cleaning' ? 'Guest checkout or room transfer; turnover checklist required.' : source.state === 'Occupied' ? 'Guest checked in through Reservations & Billing.' : 'Physical room status updated.', staff_name: 'Front Desk Staff', at: new Date().toISOString() }); Object.assign(room, { nightly_rate: source.rate, long_rate: source.long_rate ?? room.long_rate, promo_rate: source.promo_rate ?? room.promo_rate, max_occupancy: source.max_occupancy }); room.status = source.state; room.active_reservation = booking ? { reservation_id: booking.reservation_id, guest_name: R.guests.find(g => g.guest_id === booking.guest_id)?.full_name || '', source: booking.source === 'walk_in' ? 'Walk-In' : 'Online', start: booking.start, end: booking.end } : null; room.next_reservation = R.reservations.filter(r => r.room_number === room.room_number && ['Confirmed', 'Pending'].includes(r.status)).sort((a, b) => a.start.localeCompare(b.start))[0] || null; if (room.next_reservation) room.next_reservation = { ...room.next_reservation, guest_name: R.guests.find(g => g.guest_id === room.next_reservation.guest_id)?.full_name || '' }; }
      if (G) {
        for (const guest of R.guests) { let g = G.guests.find(g => g.guest_id === guest.guest_id); if (!g) { const [first_name, ...last] = guest.full_name.split(' '); g = { ...guest, first_name, last_name: last.join(' '), is_archived: false, is_flagged: false, flag_reason: '', is_id_verified: false, address_line: guest.address_line || '', municipality: guest.municipality || '', province: guest.province || '', province: '' }; G.guests.push(g); } g.first_name = guest.first_name || guest.full_name.split(' ')[0]; g.last_name = guest.last_name || guest.full_name.split(' ').slice(1).join(' '); g.phone = guest.phone; g.email = guest.email; g.address_line = guest.address_line ?? g.address_line; g.municipality = guest.municipality ?? g.municipality; if (guest.identification_type !== undefined) g.identification_type = guest.identification_type; if (guest.identification_reference !== undefined) g.identification_reference = guest.identification_reference; if (guest.is_id_verified !== undefined) g.is_id_verified = guest.is_id_verified; }
        G.bookings.splice(0, G.bookings.length, ...R.reservations.map(r => { const f = window.ReservationsService?.getFolioBalance(r.reservation_id) || {}, room = R.rooms.find(x => x.number === r.room_number); return { ...copy(r), room_type: room.type, actual_checkout_at: r.status === 'Completed' ? (r.actual_checkout_at || r.receipt_issued_at || r.end) : null, folio: { ...f, folio_id: 'FOL-' + r.reservation_id, folio_items: copy(r.folio_items), total_paid: f.verified_payments || 0, receipt_number: r.receipt_number, receipt_issued_at: r.receipt_issued_at }, inspection: r.inspection ? { ...r.inspection, inspection_at: r.inspection.recorded_at || r.end, staff_inspector: 'Front Desk Staff' } : null }; }));
      }
      if (I) for (const a of R.addOns) { const item = I.items.find(i => i.add_on_code === a.code); if (item) a.stock = item.current_stock; }
      if (C) { const verified = R.reservations.flatMap(r => r.payments.filter(p => p.verified).map(p => ({ id: p.payment_id, shift_id: p.shift_id || 'SH-001', business_date: api.businessDate(p.verified_at || p.created_at || r.start), method: p.method.toLowerCase(), amount: p.amount, reservation_id: r.reservation_id }))); C.payments.splice(0, C.payments.length, ...verified); }
    }, copy
  }; window.AdminData = api;
  function storageNotice(message) { const main = document.querySelector('main'); if (!main) return; let notice = document.getElementById('admin-storage-notice'); if (!notice) { notice = document.createElement('p'); notice.id = 'admin-storage-notice'; notice.className = 'admin-storage-notice'; notice.setAttribute('role', 'alert'); main.prepend(notice); } notice.textContent = message; }
  window.addEventListener('admin-storage-error', () => storageNotice('Browser storage is unavailable or full. Changes remain in this page; restore storage before leaving.'));
  window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
  window.addEventListener('storage', event => { if (event.key !== key) return; if (!document.querySelector('[data-admin-app]') || document.querySelector('#admin-notifications[open]')) { if (document.querySelector('[data-admin-app]')) api.stale = true; try { const incoming = JSON.parse(event.newValue || '{}'); for (const [name, module] of Object.entries(modules)) for (const [field, value] of Object.entries(module)) if (Array.isArray(value) && Array.isArray(incoming[name]?.[field])) value.splice(0, value.length, ...incoming[name][field]); saved = incoming; storedVersion = event.newValue; api.reconcile(); window.dispatchEvent(new CustomEvent('admin-data-change')); } catch (e) { storageNotice('Property updates could not be loaded. Reload this page before submitting.'); } return; } api.stale = true; if (document.querySelector('dialog[open]')) storageNotice('Records changed in another browser tab. Close this dialog to reload the latest records before saving.'); else location.reload(); });
  document.addEventListener('close', () => { if (api.stale && !document.querySelector('dialog[open]')) location.reload(); }, true);
})();

(() => {
  const initializeAdmin = () => {
    const app = document.querySelector('[data-admin-app]');
    if (!app || app.dataset.adminInitialized === 'true') return;
    app.dataset.adminInitialized = 'true'; window.AdminData.initialize();
    (() => {
      if (!document.querySelector('[data-admin-app]')) return;
      const topbar = document.querySelector('.admin-topbar');
      if (topbar) { const update = () => topbar.classList.toggle('is-scrolled', window.scrollY > 8); update(); window.addEventListener('scroll', update, { passive: true }); }
    })();



    (() => {
      'use strict';
      if (!document.querySelector('[data-dashboard]')) return;
      const today = window.ReservationsService.today, shiftDate = (key, days) => { const d = new Date(key + 'T12:00:00+08:00'); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
      const service = {
        today, shiftDate, contracts: { getSummary: 'fn_get_dashboard_summary', getAnalytics: ['fn_get_occupancy_by_day', 'fn_get_daily_revenue'], getRooms: 'fn_get_rooms', getCalendar: 'fn_get_reservations', getDrawerBalance: 'fn_get_cash_shift_balance' },
        getSummary(period) { return this.getAnalytics(period); },
        getShortcuts() { return [{ key: 'cash', label: 'Cash Drawer & Balance', description: 'Your active shift', href: 'cash-audit.php#cash-drawer' }, { key: 'expenses', label: 'Expense Records', description: 'Review and submit property expenses', href: 'cash-audit.php#expense-submission' }, { key: 'inventory', label: 'Inventory Records', description: 'Review stock levels and reorder needs', href: 'inventory.php#stock-records' }]; },
      };

      service.getRooms = function () { const data = window.AdminData.modules.reservations; return data.rooms.map(room => { const stay = data.reservations.find(r => r.room_number === room.number && ['Checked-In', 'To Be Reviewed'].includes(r.status)); return { number: room.number, type: room.type, status: room.state, guest: stay ? data.guests.find(g => g.guest_id === stay.guest_id).full_name : '', start: stay?.start, end: stay?.end, note: room.state === 'Out of Service' ? (window.RoomsService.getRoom(room.number).maintenance_reason || 'Scheduled maintenance') : room.state === 'For Cleaning' ? 'Checkout completed; turnover checklist pending' : 'Ready, subject to the reservation schedule' }; }); };
      service.getDrawerBalance = function () { const d = window.AdminData.modules.cash, s = d.shifts.find(s => s.user_id === window.CashAuditService.getContext().actor.user_id && s.status === 'open'); if (!s) return { balance: 0, shift_open: false }; const incoming = d.payments.filter(p => p.shift_id === s.shift_id && p.method === 'cash').reduce((n, p) => n + p.amount, 0) + d.movements.filter(m => m.shift_id === s.shift_id && m.movement_type === 'cash_in').reduce((n, m) => n + m.amount, 0), outgoing = d.movements.filter(m => m.shift_id === s.shift_id && ['cash_out', 'expense'].includes(m.movement_type)).reduce((n, m) => n + m.amount, 0); return { balance: s.opening_float + incoming - outgoing, shift_open: true }; };
      service.getCalendar = function ({ date_from, date_to }) { if (date_from > date_to) throw Error('Invalid date range.'); const data = window.AdminData.modules.reservations, rows = []; for (const r of data.reservations.filter(r => r.status !== 'Cancelled')) for (let key = r.start.slice(0, 10); key <= r.end.slice(0, 10); key = shiftDate(key, 1))if (key >= date_from && key <= date_to) rows.push({ event_id: r.reservation_id + '-' + key, reservation_id: r.reservation_id, room_number: r.room_number, guest_name: data.guests.find(g => g.guest_id === r.guest_id).full_name, status: ['Checked-In', 'To Be Reviewed'].includes(r.status) ? 'Occupied' : r.status, start: r.start, end: r.end, date: key }); if (today >= date_from && today <= date_to) for (const room of this.getRooms().filter(r => r.status === 'For Cleaning')) rows.push({ event_id: 'TURN-' + room.number, reservation_id: null, room_number: room.number, guest_name: 'Housekeeping turnover', status: 'For Cleaning', start: today + 'T12:00:00+08:00', end: today + 'T14:00:00+08:00', date: today }); return rows; };
      service.getAnalytics = function (period = 'daily') {
        const days = period === 'monthly' ? 30 : period === 'weekly' ? 7 : 1, keys = Array.from({ length: days }, (_, i) => shiftDate(today, i - days + 1)), reports = keys.map(key => { const report = { room_revenue: 0, add_ons_revenue: 0, time_extensions_revenue: 0, intraday: Array(6).fill(0) }; const post = (field, amount, timestamp) => { report[field] += amount; const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Manila', hour: '2-digit', hourCycle: 'h23' }).format(new Date(timestamp))); report.intraday[Math.min(5, Math.floor(hour / 4))] += amount; }; for (const stay of window.AdminData.modules.reservations.reservations) { if (!['Checked-In', 'To Be Reviewed', 'Completed', 'Checked-Out'].includes(stay.status)) continue; const start = window.AdminData.businessDate(stay.start), end = window.AdminData.businessDate(stay.end), nights = Math.max(1, Math.round((new Date(end + 'T12:00:00+08:00') - new Date(start + 'T12:00:00+08:00')) / 86400000)); for (const item of stay.folio_items) { if (['ROOM', 'TRANSFER'].includes(item.code)) { if (key >= start && (key < end || start === end)) post('room_revenue', Number(item.amount) / nights, key === start ? stay.start : key + 'T14:00:00+08:00'); } else if (item.code === 'EXTENSION') { if (key === end) post('time_extensions_revenue', Number(item.amount), stay.end); } else if (key === start) post('add_ons_revenue', Number(item.amount), stay.start); } } return report; }), sum = field => Math.round(reports.reduce((n, r) => n + r[field], 0) * 100) / 100, data = window.AdminData.modules.reservations, bookings = data.reservations.filter(r => r.status !== 'Cancelled' && r.start.slice(0, 10) >= keys[0] && r.start.slice(0, 10) <= today), counts = Object.entries(bookings.reduce((o, r) => { const type = data.rooms.find(room => room.number === r.room_number).type; o[type] = (o[type] || 0) + 1; return o; }, {})).sort((a, b) => b[1] - a[1]), occupied = this.getRooms().filter(r => r.status === 'Occupied').length, duration = r => r.package_id === 'promo' ? (new Date(r.end) - new Date(r.start)) / 86400000 : Math.max(1, Math.round((new Date(r.end) - new Date(r.start)) / 86400000)), average = bookings.length ? bookings.reduce((n, r) => n + duration(r), 0) / bookings.length : 0, room_revenue = sum('room_revenue'), addon_revenue = sum('add_ons_revenue'), extension_revenue = sum('time_extensions_revenue'), total = room_revenue + addon_revenue + extension_revenue;
        const labels = days === 1 ? ['4 AM', '8 AM', 'Noon', '4 PM', '8 PM', 'Midnight'] : keys.map(k => new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric' }).format(new Date(k + 'T12:00:00+08:00'))), values = days === 1 ? reports[0].intraday.map((_, i) => Math.round(reports[0].intraday.slice(0, i + 1).reduce((n, v) => n + v, 0) * 100) / 100) : reports.map(r => r.room_revenue + r.add_ons_revenue + r.time_extensions_revenue); if (days === 1) values[values.length - 1] = total;
        const occupancy = days === 1 ? labels.map(() => occupied / 8 * 100) : keys.map(k => data.reservations.filter(r => !['Pending', 'Cancelled'].includes(r.status) && r.start.slice(0, 10) <= k && r.end.slice(0, 10) > k).length / 8 * 100), rate = days === 1 ? occupied / 8 * 100 : occupancy.reduce((a, b) => a + b, 0) / days; return { period, labels, occupancy, revenue: values, occupancy_rate: rate, occupied_rooms: rate / 100 * 8, total_revenue: total, breakdown: [{ label: 'Rooms', amount: room_revenue, color: '#1B3B2B' }, { label: 'Add-Ons', amount: addon_revenue, color: '#5C836B' }, { label: 'Extensions', amount: extension_revenue, color: '#C8A96E' }], most_booked: { type: counts[0]?.[0] || 'No bookings', count: counts[0]?.[1] || 0, share: bookings.length ? (counts[0]?.[1] || 0) / bookings.length * 100 : 0 }, booking_count: bookings.length, average_stay: average, previous_stay: (() => { const previous = data.reservations.filter(r => r.status !== 'Cancelled' && r.start.slice(0, 10) >= shiftDate(keys[0], -days) && r.start.slice(0, 10) < keys[0]); return previous.length ? previous.reduce((n, r) => n + duration(r), 0) / previous.length : 0; })() };
      };

      window.DashboardService = service;
    })();

    (() => {
      'use strict';
      const root = document.querySelector('[data-dashboard]'); if (!root) return;
      const S = window.DashboardService, $ = s => root.querySelector(s), all = s => [...root.querySelectorAll(s)];
      const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const peso = v => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);
      const fmt = (key, options = {}) => new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric', ...options }).format(new Date(key.length === 10 ? `${key}T12:00:00Z` : key));
      const slug = value => value.toLowerCase().replaceAll(' ', '-');
      const badge = status => `<span class="dash-status ${slug(status)}">${esc(window.AdminData.statusLabel(status))}</span>`;
      let period = 'daily', calendarView = 'monthly', anchor = S.today, selectedDate = S.today;
      const announce = message => { const notice = $('#dash-notice'); if (notice) notice.textContent = message; };
      function bookingLink(event, action = '') {
        const params = new URLSearchParams(); if (event.reservation_id) params.set('reservation_id', event.reservation_id); if (event.room_number) params.set('room_number', event.room_number); if (action) params.set('action', action);
        return `reservations-billing.php?${params}`;
      }
      function shortcuts() { const drawer = S.getDrawerBalance(); if ($('#dash-shortcuts')) $('#dash-shortcuts').innerHTML = S.getShortcuts().map(s => `<a class="dash-utility-link" href="${s.href}"><span>${s.key === 'cash' ? 'Cash drawer' : s.key === 'expenses' ? 'Expenses' : 'Inventory'}</span><small>${s.key === 'cash' ? (drawer.shift_open ? 'Shift open' : 'Shift closed') : s.key === 'inventory' ? window.AdminData.modules.inventory.items.filter(i => i.current_stock <= i.reorder_level).length + ' low stock' : ''}</small><span class="admin-icon icon-diagonal" aria-hidden="true"></span></a>`).join(''); }
      function bookingTable() {
        if (!$('#dash-booking-rows')) return;
        const view = $('#dash-booking-view').value;
        const rows = window.ReservationsService.getReservations().filter(stay => view === 'today' ? stay.start.slice(0, 10) === S.today : view === 'active' ? ['Pending', 'Confirmed', 'Checked-In', 'To Be Reviewed'].includes(stay.status) : true).sort((a, b) => view === 'active' ? a.start.localeCompare(b.start) || b.reservation_id.localeCompare(a.reservation_id, undefined, { numeric: true }) : a.created_at && b.created_at ? b.created_at.localeCompare(a.created_at) : b.reservation_id.localeCompare(a.reservation_id, undefined, { numeric: true }));
        $('#dash-booking-rows').innerHTML = rows.slice(0, 5).map(stay => {
          const guest = window.ReservationsService.getGuest(stay.guest_id), room = window.AdminData.modules.reservations.rooms.find(room => room.number === stay.room_number), initials = guest.full_name.split(' ').map(word => word[0]).slice(0, 2).join('');
          return `<tr><td><span class="dash-booking-reference">${esc(stay.reservation_id)}</span></td><td><div class="dash-table-guest"><span class="dash-guest-initials" aria-hidden="true">${esc(initials)}</span><div><strong>${esc(guest.full_name)}</strong><small>${esc(guest.email || guest.phone)}</small></div></div></td><td><strong>${esc(stay.room_number)}</strong><small>${esc(room?.type || '')}</small></td><td>${fmt(stay.start)}</td><td>${fmt(stay.end)}</td><td>${badge(stay.status)}</td><td><a class="dash-booking-open" href="${bookingLink(stay)}" aria-label="Open booking ${esc(stay.reservation_id)} for ${esc(guest.full_name)}" title="Open guest bill"><span class="admin-icon icon-diagonal" aria-hidden="true"></span></a></td></tr>`;
        }).join('') || '<tr><td colspan="7" class="dash-empty">No bookings for this view.</td></tr>';
        $('#dash-booking-count').textContent = `${Math.min(5, rows.length)} of ${rows.length} bookings`;
      }
      function roomCategories(records) {
        const days = period === 'monthly' ? 30 : period === 'weekly' ? 7 : 1, start = S.shiftDate(S.today, 1 - days), counts = new Map();
        for (const stay of records) {
          if (stay.status === 'Cancelled' || stay.start.slice(0, 10) < start || stay.start.slice(0, 10) > S.today) continue;
          const name = window.AdminData.modules.reservations.rooms.find(room => room.number === stay.room_number)?.type || 'Other'; counts.set(name, (counts.get(name) || 0) + 1);
        }
        const total = [...counts.values()].reduce((sum, count) => sum + count, 0);
        $('#dash-categories').innerHTML = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, count]) => `<div class="dash-category-bubble"><strong>${Math.round(count / total * 100)}%</strong><small>${esc(name)}</small><span class="visually-hidden">${count} ${count === 1 ? 'booking' : 'bookings'}</span></div>`).join('') || '<p class="dash-empty">No bookings this period.</p>';
        $('#dash-category-period').textContent = period === 'daily' ? 'Bookings today' : period === 'weekly' ? 'Bookings this week' : 'Bookings this month';
      }
      function roomBoard() {
        const rooms = S.getRooms(), operational = rooms.filter(r => r.status !== 'Out of Service').length;
        $('#dash-readiness').textContent = `${operational} in service`;
        $('#dash-rooms').innerHTML = rooms.map(r => `<a class="dash-room-row" href="rooms.php?room_number=${r.number}"><span class="dash-room-number">${r.number}</span><span class="dash-room-copy"><strong>${esc(r.type)}</strong><small>${esc(r.guest || (r.status === 'Available' ? 'Ready for guests' : r.status === 'For Cleaning' ? 'Needs Cleaning' : 'Maintenance hold'))}</small></span>${badge(r.status)}</a>`).join('');
        const pending = new Set(window.AdminData.modules.reservations.reservations.filter(r => ['Confirmed', 'Pending'].includes(r.status) && r.start.slice(0, 10) <= S.today && r.end.slice(0, 10) >= S.today).map(r => r.room_number));
        const stats = [['Occupied', rooms.filter(r => r.status === 'Occupied').length, '#E0F2FE', '#0369A1'], ['Reserved', rooms.filter(r => r.status === 'Available' && pending.has(r.number)).length, '#DCE8DF', '#1B3B2B'], ['Available', rooms.filter(r => r.status === 'Available' && !pending.has(r.number)).length, '#DCE8DF', '#1B3B2B'], ['For Cleaning', rooms.filter(r => r.status === 'For Cleaning').length, '#FEF3C7', '#92400E'], ['Out of Service', rooms.filter(r => r.status === 'Out of Service').length, '#FEE2E2', '#991B1B']];
        $('#dash-availability').innerHTML = `<div class="dash-availability-bar" aria-label="Room availability">${stats.map(([label, n, color]) => `<span title="${label}: ${n}" style="flex:${n};background:${color}"></span>`).join('')}</div><div class="dash-availability-metrics">${stats.map(([label, n, color, ink]) => `<div style="border-color:${ink}"><span>${label}</span><strong>${n}</strong></div>`).join('')}</div>`;
      }

      function analytics() {
        const a = S.getAnalytics(period), title = period[0].toUpperCase() + period.slice(1);
        const records = window.AdminData.modules.reservations.reservations, rooms = S.getRooms(), occupied = rooms.filter(room => room.status === 'Occupied').length;
        const arrivals = records.filter(stay => stay.start.slice(0, 10) === S.today && ['Pending', 'Confirmed'].includes(stay.status)).length, departures = records.filter(stay => stay.end.slice(0, 10) === S.today && ['Checked-In', 'To Be Reviewed'].includes(stay.status)).length;
        const active = records.filter(stay => ['Pending', 'Confirmed', 'Checked-In', 'To Be Reviewed'].includes(stay.status)).length;
        if ($('#dash-kpis')) $('#dash-kpis').innerHTML = [['Active bookings', active, 'Upcoming and in-house'], ['Room occupancy', `${Math.round(occupied / Math.max(1, rooms.length) * 100)}%`, `${occupied} of ${rooms.length} rooms occupied`], ['Revenue', peso(a.total_revenue), period === 'daily' ? 'Earned today' : period === 'weekly' ? 'Earned this week' : 'Earned this month']].map(([label, value, caption]) => `<article class="dash-summary-item"><h2>${label}</h2><small>${esc(caption)}</small><strong>${esc(value)}</strong></article>`).join('');
        $('#dash-arrival-count').textContent = `${arrivals} expected today`; $('#dash-departure-count').textContent = `${departures} due today`;
        roomCategories(records);
        if ($('#dash-trend-caption')) $('#dash-trend-caption').textContent = `${title} view`;
        if ($('#dash-breakdown')) { let offset = 0; const segments = a.breakdown.map(b => { const start = offset; offset += a.total_revenue ? b.amount / a.total_revenue * 100 : 0; return `${b.color} ${start}% ${offset}%`; }); $('#dash-breakdown').innerHTML = `<div class="dash-donut" style="background:conic-gradient(${a.total_revenue ? segments.join(',') : '#E8EFEA 0% 100%'})" role="img" aria-label="Revenue breakdown"><div><small>Total revenue</small><strong>${peso(a.total_revenue)}</strong></div></div>${a.breakdown.map(b => `<div class="dash-revenue-row"><span>${b.label === 'Rooms' ? 'Room Revenue' : b.label === 'Extensions' ? 'Time Extensions' : b.label}</span><strong>${peso(b.amount)}</strong><small>${(a.total_revenue ? b.amount / a.total_revenue * 100 : 0).toFixed(1)}%</small></div>`).join('')}`; }

        drawChart(a);
      }
      function spline(points) {
        let path = `M ${points[0][0]},${points[0][1]}`;
        for (let i = 0; i < points.length - 1; i++) { const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)]; path += ` C ${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`; }
        return path;
      }
      function drawChart(a) {
        const w = 600, h = 220, l = 12, r = 12, t = 16, base = 204, max = Math.ceil(Math.max(1000, ...a.revenue) * 1.1 / 500) * 500;
        const x = i => l + i * (w - l - r) / Math.max(1, a.labels.length - 1), y = v => Math.max(t, Math.min(base, base - v / max * (base - t)));
        const points = a.revenue.map((v, i) => [x(i), y(v)]), line = spline(points), ticks = [1, .75, .5, .25, 0];
        $('#dash-chart').innerHTML = `<div class="dash-chart-plot"><div class="dash-chart-scale" aria-hidden="true">${ticks.map(v => `<span>${peso(max * v)}</span>`).join('')}</div><div class="dash-chart-canvas"><svg viewBox="0 0 600 220" preserveAspectRatio="none" role="img" aria-label="${period} ${period === 'daily' ? 'cumulative earned' : 'earned'} revenue"><defs><linearGradient id="dash-area" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#DCE8DF"/><stop offset="1" stop-color="#DCE8DF" stop-opacity=".1"/></linearGradient><clipPath id="dash-plot-clip"><rect x="${l - 5}" y="${t - 5}" width="${w - l - r + 10}" height="${base - t + 10}"/></clipPath></defs>${ticks.map(v => `<line x1="${l}" x2="${w - r}" y1="${y(max * v)}" y2="${y(max * v)}" stroke="#E8EFEA" stroke-dasharray="4 4"/>`).join('')}<g clip-path="url(#dash-plot-clip)"><path class="dash-chart-area" d="${line} L ${points.at(-1)[0]},${base} L ${l},${base} Z" fill="url(#dash-area)"/><path class="dash-chart-line" d="${line}" fill="none" stroke="#5C836B" stroke-width="2.5" vector-effect="non-scaling-stroke"/>${points.map(([px, py], i) => `<g tabindex="0" data-chart-point="${i}" aria-label="${esc(a.labels[i])}: ${peso(a.revenue[i])}"><rect x="${Math.max(0, px - 10)}" y="${t}" width="20" height="${base - t}" fill="transparent"/><circle cx="${px}" cy="${py}" r="4" fill="white" stroke="#5C836B" vector-effect="non-scaling-stroke"/></g>`).join('')}</g></svg><div class="dash-chart-labels">${a.labels.map((label, i) => i === 0 || i === a.labels.length - 1 || i % Math.ceil(a.labels.length / 5) === 0 ? `<span style="left:${x(i) / w * 100}%">${esc(label)}</span>` : '').join('')}</div></div></div><p class="dash-chart-caption">${period === 'daily' ? 'Revenue earned today.' : 'Earned stay revenue by business date.'}</p><div id="dash-chart-tooltip" class="dash-chart-tooltip" role="status" hidden></div>`;
        all('[data-chart-point]').forEach(g => { const show = () => { const i = Number(g.dataset.chartPoint), tip = $('#dash-chart-tooltip'); tip.hidden = false; tip.innerHTML = `<strong>${esc(a.labels[i])}</strong><span>${period === 'daily' ? 'Cumulative revenue' : 'Total revenue'}: ${peso(a.revenue[i])}</span>`; const width = $('#dash-chart').clientWidth; tip.style.left = `${Math.max(0, Math.min(width - tip.offsetWidth, 60 + i / Math.max(1, a.labels.length - 1) * (width - 70)))}px`; }; g.addEventListener('mouseenter', show); g.addEventListener('focus', show); g.addEventListener('click', show); g.addEventListener('mouseleave', () => $('#dash-chart-tooltip').hidden = true); g.addEventListener('blur', () => $('#dash-chart-tooltip').hidden = true); });
      }

      function calendarBounds() {
        const date = new Date(`${anchor}T12:00:00Z`);
        if (calendarView === 'weekly') { const start = S.shiftDate(anchor, -date.getUTCDay()); return { start, end: S.shiftDate(start, 6) }; }
        const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 12)), start = S.shiftDate(first.toISOString().slice(0, 10), -first.getUTCDay());
        return { start, end: S.shiftDate(start, 41) };
      }
      function renderCalendar() {
        if (!$('#dash-calendar')) return;
        const { start, end } = calendarBounds(), data = S.getCalendar({ date_from: start, date_to: end }), days = calendarView === 'weekly' ? 7 : 42;
        if ($('#dash-calendar-range')) $('#dash-calendar-range').textContent = calendarView === 'weekly' ? `${fmt(start)} to ${fmt(end)}` : fmt(anchor, { month: 'long', day: undefined });
        $('#dash-calendar').classList.toggle('is-weekly', calendarView === 'weekly');
        $('#dash-calendar').innerHTML = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(label => `<div class="dash-weekday">${label}</div>`).join('') + Array.from({ length: days }, (_, i) => {
          const key = S.shiftDate(start, i), dayEvents = data.filter(e => e.date === key), booked = new Set(dayEvents.filter(e => ['Confirmed', 'Pending', 'Occupied'].includes(e.status)).map(e => e.room_number)).size, visible = calendarView === 'weekly' ? dayEvents : dayEvents.slice(0, 2);
          return `<div data-calendar-date="${key}" class="dash-calendar-day ${key === selectedDate ? 'is-selected' : ''} ${key.slice(0, 7) !== anchor.slice(0, 7) && calendarView === 'monthly' ? 'is-other-month' : ''} ${key === S.today ? 'is-today' : ''}"><button type="button" class="dash-day-number" data-calendar-date="${key}" ${key === S.today ? 'aria-current="date"' : ''} aria-label="${fmt(key)}: ${dayEvents.length} events${booked === 8 ? ', Fully Booked' : ''}" aria-pressed="${key === selectedDate}">${Number(key.slice(-2))}</button>${booked === 8 ? '<span class="dash-fully-booked">Fully Booked</span>' : ''}<div class="dash-day-events">${visible.map(e => `<button type="button" class="dash-calendar-pill ${slug(e.status)}" data-ui-status="${({ Confirmed: 'green', Available: 'green', Paid: 'green', Occupied: 'blue', 'Checked-In': 'blue', Pending: 'amber', 'For Cleaning': 'amber', Partial: 'amber', 'Out of Service': 'rose', Cancelled: 'rose' })[e.status] || 'neutral'}" data-calendar-date="${key}" data-calendar-event="${esc(e.event_id)}" aria-label="Room ${e.room_number}, ${esc(e.guest_name)}, ${e.status}" title="Room ${e.room_number}: ${esc(window.AdminData.statusLabel(e.status))}"><span class="dash-event-room">${e.room_number}</span><span class="dash-event-label">${esc(window.AdminData.statusLabel(e.status))}</span></button>`).join('')}${dayEvents.length > visible.length ? `<button type="button" class="dash-more" data-calendar-date="${key}" aria-label="View ${dayEvents.length - visible.length} more events on ${fmt(key)}">View ${dayEvents.length - visible.length} more</button>` : ''}</div></div>`;
        }).join('');
        calendarDetails();
      }
      function calendarDetails(focusEvent) {
        if (!$('#dash-calendar-details')) return;
        const data = S.getCalendar({ date_from: selectedDate, date_to: selectedDate });
        $('#dash-calendar-details').innerHTML = `<div class="dash-day-heading"><div><h3 id="dash-day-title">${selectedDate === S.today ? 'Today' : fmt(selectedDate, { weekday: 'short' })}</h3></div><span>${data.length} scheduled${selectedDate !== S.today ? ' <button type="button" class="dash-button secondary" data-calendar-nav="today">Today</button>' : ''}</span></div><div class="dash-day-list" role="region" aria-label="Selected day events" tabindex="0">${data.length ? data.map(e => `<article class="dash-detail-row ${focusEvent === e.event_id ? 'is-focused' : ''}" id="detail-${esc(e.event_id)}"><div><strong>${esc(e.guest_name)}</strong><small>Room ${e.room_number}${e.reservation_id ? ' &mdash; ' + esc(e.reservation_id) : ''}</small><small>${fmt(e.start, { month: 'short', day: 'numeric', year: undefined, hour: 'numeric', minute: '2-digit' })} to ${fmt(e.end, { month: 'short', day: 'numeric', year: undefined, hour: 'numeric', minute: '2-digit' })}</small></div>${badge(e.status)}<div class="dash-detail-actions">${e.status === 'For Cleaning' && selectedDate === S.today ? `<a class="dash-button" href="rooms.php?room_number=${e.room_number}">Cleaning</a>` : e.status === 'Pending' ? `<a class="dash-button" href="${bookingLink(e, 'verify')}">Review</a>` : e.status === 'Confirmed' ? `<a class="dash-button" href="${bookingLink(e, 'checkin')}">Check-In</a>` : ''}<a class="dash-button secondary" href="${bookingLink(e)}">Details</a></div></article>`).join('') : '<p class="dash-empty">No scheduled stays.</p>'}</div>`;
      }
      root.addEventListener('click', async e => {
        try {
          const p = e.target.closest('[data-dash-period]'); if (p) { period = p.dataset.dashPeriod; all('[data-dash-period]').forEach(b => { b.classList.toggle('is-active', b === p); b.setAttribute('aria-pressed', String(b === p)); }); analytics(); return; }
          const view = e.target.closest('[data-calendar-view]'); if (view) { calendarView = view.dataset.calendarView; anchor = selectedDate; all('[data-calendar-view]').forEach(b => { b.classList.toggle('is-active', b === view); b.setAttribute('aria-pressed', String(b === view)); }); renderCalendar(); return; }
          const nav = e.target.closest('[data-calendar-nav]'); if (nav) { if (nav.dataset.calendarNav === 'today') { anchor = S.today; selectedDate = S.today; } else if (calendarView === 'weekly') anchor = S.shiftDate(anchor, nav.dataset.calendarNav === 'next' ? 7 : -7); else { const date = new Date(`${anchor}T12:00:00Z`); date.setUTCDate(1); date.setUTCMonth(date.getUTCMonth() + (nav.dataset.calendarNav === 'next' ? 1 : -1)); anchor = date.toISOString().slice(0, 10); } if (nav.dataset.calendarNav !== 'today') selectedDate = anchor; renderCalendar(); return; }
          const date = e.target.closest('[data-calendar-date]'); if (date) { selectedDate = date.dataset.calendarDate; renderCalendar(); calendarDetails(date.dataset.calendarEvent); const agenda = $('#dash-calendar-details')?.closest('details'); if (agenda) agenda.open = true; $('#dash-calendar-details')?.focus({ preventScroll: true }); $('#dash-calendar-details')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
        } catch (error) { announce(error.message); }
      });
      $('#dash-booking-view')?.addEventListener('change', bookingTable);
      window.addEventListener('admin-data-change', () => { shortcuts(); roomBoard(); analytics(); renderCalendar(); bookingTable(); });
      const datePill = $('#dash-date'); if (datePill) { datePill.textContent = fmt(S.today, { weekday: 'short' }); datePill.dateTime = S.today; }

      for (const [name, render] of [['bookings', bookingTable], ['shortcuts', shortcuts], ['rooms', roomBoard], ['analytics', analytics], ['calendar', renderCalendar]]) {
        try { render(); } catch (error) { console.error(`Dashboard ${name}:`, error); announce(`Unable to display ${name}. Refresh the page to retry.`); }
      }
    })();

  };
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', initializeAdmin, { once: true });
  else initializeAdmin();
})();

(() => {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const labels = { super_admin: 'Super Admin', about_us: 'About Us', day_lock: 'End-of-Day Lock', receipt_photo_url: 'Receipt Photo', qrph: 'QRPh', old_data: 'Previous Details', new_data: 'Updated Details', cash_movements: 'Cash Movements', cash_shifts: 'Cash Shifts', folios: 'Guest Bills', users: 'Personnel', inventory_movements: 'Stock Movements', add_ons: 'Add-Ons', is_active: 'Active Account', is_flagged: 'Caution Flag', room_number: 'Room Number', actual_closing_cash: 'Counted Closing Cash', expected_closing_cash: 'Expected Closing Cash' };
  const label = value => labels[value] || String(value ?? '').replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  function record(value, field = '') {
    if (value === null || value === undefined) return '<span class="admin-record-empty">Not recorded</span>';
    if (Array.isArray(value)) return value.length ? value.map(v => record(v, field)).join('') : '<span>None recorded</span>';
    if (typeof value === 'object') return `<dl class="admin-record-details">${Object.entries(value).map(([key, v]) => `<div><dt>${esc(label(key))}</dt><dd>${record(v, key)}</dd></div>`).join('')}</dl>`;
    if (typeof value === 'number' && /(?:amount|revenue|balance|price|float|closing_cash|receipt_fees|expenses)$/.test(field)) return esc(new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(value));
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (typeof value === 'string' && /^\d{4}-\d\d-\d\dT/.test(value) && !isNaN(Date.parse(value))) return esc(window.AdminUX.dateTime(value));
    if (typeof value === 'string' && /^data:image\//.test(value)) return 'Receipt photo attached';
    return esc(typeof value === 'string' && /^[a-z]+(?:_[a-z]+)+$/i.test(value) ? label(value) : value);
  }
  function toast(message) { let stack = document.getElementById('admin-toast-stack'); const dialog = document.querySelector('dialog[open]'); if (dialog) { stack = dialog.querySelector('.admin-toast-stack'); if (!stack) { stack = document.createElement('div'); stack.className = 'admin-toast-stack'; stack.setAttribute('aria-live', 'polite'); dialog.append(stack); } } if (!stack || !message) return; const item = document.createElement('div'); item.className = 'admin-toast'; const text = document.createElement('span'); text.textContent = message; const close = document.createElement('button'); close.type = 'button'; close.textContent = 'Close'; close.setAttribute('aria-label', 'Dismiss message'); close.addEventListener('click', () => item.remove()); item.append(text, close); stack.append(item); while (stack.children.length > 3) stack.firstElementChild.remove(); let timer; const schedule = () => { clearTimeout(timer); timer = setTimeout(() => item.remove(), 8000); }; item.addEventListener('mouseenter', () => clearTimeout(timer)); item.addEventListener('mouseleave', schedule); item.addEventListener('focusin', () => clearTimeout(timer)); item.addEventListener('focusout', schedule); schedule(); }
  window.AdminUX = { label, record, toast };
  function init() {
    const app = document.querySelector('[data-admin-app]'); if (!app) return;

    const noticeIds = ['dash-notice', 'rb-notice', 'rooms-notice', 'guests-notice', 'guest-notice', 'inv-notice', 'ca-notice', 'sa-notice'];
    for (const id of noticeIds) { const el = document.getElementById(id); if (el) new MutationObserver(() => { if (el.textContent.trim()) toast(el.textContent.trim()); }).observe(el, { childList: true, subtree: true, characterData: true }); }

    let sequence = 0;
    function clearField(field) { const id = field.dataset.uxError; if (!id) return; document.getElementById(id)?.remove(); field.removeAttribute('aria-invalid'); const refs = (field.getAttribute('aria-describedby') || '').split(' ').filter(v => v && v !== id); if (refs.length) field.setAttribute('aria-describedby', refs.join(' ')); else field.removeAttribute('aria-describedby'); delete field.dataset.uxError; }
    function explain(field) {
      clearField(field); if (!field.willValidate || field.validity.valid) return; const v = field.validity, caption = field.labels?.[0]?.childNodes[0]?.textContent?.trim() || label(field.name) || 'This field'; let message = field.validationMessage;
      if (v.valueMissing) message = `${caption.replace(/\s*\(.*?\)/g, '')} is required. Enter or select a value to continue.`;
      else if (field.name === 'phone') message = 'Enter a valid 11-digit Philippine mobile number starting with 09.';
      else if (v.typeMismatch && field.type === 'email') message = 'Enter a valid email address, such as name@casaeskenita.ph.';
      else if (v.rangeUnderflow) message = `Enter a value of at least ${field.min}.`;
      else if (v.rangeOverflow) message = `Enter a value no greater than ${field.max}.`;
      else if (v.stepMismatch) message = 'Enter a value using the allowed increment shown in this field.';
      const error = document.createElement('small'); error.id = 'admin-field-error-' + (++sequence); error.className = 'admin-field-error'; error.textContent = message; field.dataset.uxError = error.id; field.setAttribute('aria-invalid', 'true'); field.setAttribute('aria-describedby', ((field.getAttribute('aria-describedby') || '') + ' ' + error.id).trim()); field.insertAdjacentElement('afterend', error);
    }
    app.addEventListener('invalid', e => { e.preventDefault(); explain(e.target); queueMicrotask(() => { const form = e.target.form, first = form?.querySelector('[aria-invalid="true"]'); if (first === e.target) first.focus(); }); }, true);
    app.addEventListener('input', e => { if (e.target.dataset.uxError) explain(e.target); }); app.addEventListener('change', e => { if (e.target.dataset.uxError) explain(e.target); });
    app.addEventListener('reset', e => { e.target.querySelectorAll('[data-ux-error]').forEach(clearField); });

    document.addEventListener('click', e => { const d = e.target; if (d.tagName !== 'DIALOG' || !d.open || d.id === 'admin-notifications' || ['guest-drawer', 'guest-workflow', 'room-inspector', 'room-workflow'].includes(d.id)) return; const r = d.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return; const cancel = new Event('cancel', { cancelable: true }); if (d.dispatchEvent(cancel)) d.close(); });

    const pending = new Map();
    app.addEventListener('submit', e => { const form = e.target; queueMicrotask(() => { if (!form.isConnected) return; const button = e.submitter || form.querySelector('button[type="submit"],button:not([type])'); if (!button?.disabled || pending.has(button)) return; pending.set(button, { text: button.textContent, form }); button.textContent = 'Processing...'; form.setAttribute('aria-busy', 'true'); }); }, true);
    const finish = () => { for (const [button, state] of pending) { if (!button.disabled || !button.isConnected || state.form.closest('dialog')?.open === false || state.form.querySelector('[role="alert"]')?.textContent.trim()) { button.textContent = state.text; state.form.removeAttribute('aria-busy'); pending.delete(button); } } };
    new MutationObserver(finish).observe(app, { subtree: true, attributes: true, attributeFilter: ['disabled', 'open'], childList: true, characterData: true });

    const presets = { transfer_reason: ['Guest requested a quieter room', 'Air conditioning needs attention', 'Room upgrade requested'], missing_items_notes: ['Room key not returned', 'Towel not accounted for', 'Amenities checked with guest'], flag_reason: ['Review a previous payment discrepancy', 'Follow up on a previous room inspection', 'Confirm identity details before arrival'] };
    function enhance() {
      for (const form of app.querySelectorAll('form[id$="filters"]')) { if (!form.querySelector('[type="reset"]')) { const reset = document.createElement('button'); reset.type = 'reset'; reset.className = 'admin-ux-secondary'; reset.textContent = 'Clear Filters'; form.append(reset); form.addEventListener('reset', () => setTimeout(() => form.dispatchEvent(new Event('input', { bubbles: true })), 0)); } }
      for (const field of app.querySelectorAll('dialog textarea:not([data-ux-presets])')) { let values = presets[field.name]; if (field.name === 'reason' && field.closest('#room-workflow')) values = ['Air conditioning repair', 'Plumbing maintenance', 'Electrical inspection']; if (field.name === 'override_reason') values = ['Correct a verified payment record', 'Correct a documented expense error']; if (!values) continue; field.dataset.uxPresets = 'true'; const group = document.createElement('div'); group.className = 'admin-note-presets'; group.setAttribute('role', 'group'); group.setAttribute('aria-label', label(field.name) + ' suggestions'); for (const value of values) { const button = document.createElement('button'); button.type = 'button'; button.textContent = value; button.setAttribute('aria-pressed', 'false'); button.addEventListener('click', () => { field.value = value; field.setCustomValidity(''); field.dispatchEvent(new Event('input', { bubbles: true })); }); group.append(button); } field.closest('label').insertAdjacentElement('afterend', group); field.addEventListener('input', () => { for (const button of group.children) button.setAttribute('aria-pressed', String(button.textContent === field.value)); }); }
      const status = app.querySelector('#sa-form [name="is_active"]'); if (status && !status.dataset.uxConfirm) { status.dataset.uxConfirm = 'true'; const confirmation = document.createElement('label'); confirmation.className = 'admin-confirmation'; const check = document.createElement('input'); check.type = 'checkbox'; check.name = 'confirm_deactivation'; confirmation.append(check, document.createTextNode('I confirm this account should lose access.')); status.closest('label').insertAdjacentElement('afterend', confirmation); const update = () => { confirmation.hidden = status.value !== 'false'; check.required = status.value === 'false'; if (confirmation.hidden) check.checked = false; }; status.addEventListener('change', update); update(); }
    }
    let queued = false; new MutationObserver(() => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; enhance(); }); }).observe(app, { childList: true, subtree: true }); enhance();

    const search = app.querySelector('.admin-global-search input'); if (search) {
      const form = search.form, results = document.createElement('div'); results.className = 'admin-search-results'; results.hidden = true; results.id = 'admin-search-results'; results.setAttribute('aria-label', 'Search results'); form.append(results); search.setAttribute('aria-controls', results.id); search.setAttribute('aria-expanded', 'false'); search.setAttribute('autocomplete', 'off'); search.setAttribute('aria-keyshortcuts', 'Control+k Meta+k');
      const close = () => { results.hidden = true; search.setAttribute('aria-expanded', 'false'); };
      let searchTimer, searchVersion = 0;
      function find() {
        const query = search.value.trim().toLowerCase(), version = ++searchVersion; clearTimeout(searchTimer); results.replaceChildren(); if (!query) { close(); return; }
        const links = [], matches = value => String(value ?? '').toLowerCase().includes(query), add = (text, href) => links.push({ text, href });
        for (const [text, href] of [['Dashboard', 'dashboard.php'], ['Reservations and Billing', 'reservations-billing.php'], ['Rooms', 'rooms.php'], ['Guests', 'guests.php'], ['Inventory', 'inventory.php'], ['Cash and Audit', 'cash-audit.php'], ['Staff and Access', 'staff-access.php']]) if (matches(text) && (href !== 'staff-access.php' || app.querySelector('a[href="staff-access.php"]'))) add(text, href);
        const render = message => { results.replaceChildren(); links.slice(0, 10).forEach(entry => { const a = document.createElement('a'); a.href = entry.href; a.textContent = entry.text; results.append(a); }); if (message) { const p = document.createElement('p'); p.textContent = message; results.append(p); } results.hidden = false; search.setAttribute('aria-expanded', 'true'); };
        render('Searching records…');
        searchTimer = setTimeout(async () => {
          const urls = ['bookings.php?action=admin_list', 'rooms.php', `guests.php?action=list&search=${encodeURIComponent(query)}`, 'inventory.php'];
          const responses = await Promise.allSettled(urls.map(async url => { const response = await fetch(`../../../backend/api/${url}`); if (!response.ok) throw new Error('Search unavailable'); return response.json(); }));
          if (version !== searchVersion || search.value.trim().toLowerCase() !== query || !form.contains(document.activeElement)) return;
          const [bookings, rooms, guests, inventory] = responses.map(result => result.status === 'fulfilled' ? result.value : null);
          const activeRooms = new Set((rooms?.rooms || []).filter(item => item.is_active).map(item => String(item.room_number)));
          (bookings?.reservations || []).filter(item => activeRooms.has(String(item.room_number))).forEach(item => { if (matches(`${item.booking_reference} ${item.room_number} ${item.guest_name}`)) add(`${item.guest_name} · Room ${item.room_number} · ${item.booking_reference}`, `reservations-billing.php?search=${encodeURIComponent(item.booking_reference)}`); });
          (rooms?.rooms || []).filter(item => item.is_active).forEach(item => { if (matches(`${item.room_number} ${item.type_name}`)) add(`Room ${item.room_number} · ${item.type_name}`, `rooms.php?search=${encodeURIComponent(item.room_number)}`); });
          (guests?.guests || []).forEach(item => { if (matches(`${item.first_name} ${item.last_name} ${item.phone} ${item.email}`)) add(`${item.first_name} ${item.last_name} · Guest profile`, `guests.php?search=${encodeURIComponent(item.phone || item.first_name)}`); });
          (inventory?.items || []).forEach(item => { if (matches(item.item_name)) add(`${item.item_name} · Inventory`, `inventory.php?search=${encodeURIComponent(item.item_name)}`); });
          render(responses.some(result => result.status === 'rejected') ? 'Some records could not be searched.' : links.length ? '' : 'No matching records.');
        }, 300);
      }
      search.addEventListener('input', find); search.addEventListener('focus', () => { if (search.value) find(); });
      document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { if (document.querySelector('dialog[open]')) return; e.preventDefault(); form.classList.remove('d-none', 'd-lg-flex'); form.classList.add('d-flex'); search.focus(); search.select(); } if (e.key === 'Escape') close(); });
      form.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (results.hidden) find(); const links = [...results.querySelectorAll('a')], index = links.indexOf(document.activeElement); links[(index + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length]?.focus(); } });
      document.addEventListener('click', e => { if (!form.contains(e.target)) close(); }); form.addEventListener('focusout', () => queueMicrotask(() => { if (!form.contains(document.activeElement)) close(); }));
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
})();


(() => {
  'use strict';
  function dateTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value ?? '');
    const options = { timeZone: 'Asia/Manila' };
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
      return new Intl.DateTimeFormat('en-US', { ...options, month: 'short', day: 'numeric', year: 'numeric' }).format(date);
    }
    return new Intl.DateTimeFormat('en-US', { ...options, month: 'short', day: 'numeric', year: 'numeric' }).format(date)
      + ' at ' + new Intl.DateTimeFormat('en-US', { ...options, hour: 'numeric', minute: '2-digit', hour12: true }).format(date);
  }
  let confirming = false;
  async function confirmAction(message, label) {
    if (confirming) return false;
    confirming = true;
    const previous = document.activeElement;
    const dialog = document.createElement('dialog');
    dialog.className = 'admin-confirm-dialog';
    dialog.setAttribute('aria-labelledby', 'admin-confirm-title');
    dialog.setAttribute('aria-describedby', 'admin-confirm-message');
    const heading = document.createElement('h2');
    heading.id = 'admin-confirm-title';
    heading.textContent = 'Please confirm';
    const text = document.createElement('p');
    text.id = 'admin-confirm-message';
    text.textContent = message;
    const actions = document.createElement('div');
    actions.className = 'admin-confirm-actions';
    const back = document.createElement('button');
    back.type = 'button'; back.textContent = 'Go Back';
    const yes = document.createElement('button');
    yes.type = 'button'; yes.className = 'admin-confirm-yes'; yes.textContent = label;
    actions.append(back, yes); dialog.append(heading, text, actions);
    document.querySelector('[data-admin-app]').append(dialog);
    return new Promise(resolve => {
      const finish = result => { dialog.close(); dialog.remove(); confirming = false; if (previous?.isConnected) previous.focus(); resolve(result); };
      back.addEventListener('click', () => finish(false), { once: true });
      yes.addEventListener('click', () => finish(true), { once: true });
      dialog.addEventListener('cancel', event => { event.preventDefault(); finish(false); }, { once: true });
      dialog.showModal(); back.focus();
    });
  }
  function guide(container, form, labels, groups, submit, review) {
    form.adminGuideController?.abort();
    const controller = new AbortController(); form.adminGuideController = controller;
    const bar = document.createElement('ol');
    bar.className = 'admin-step-bar'; bar.setAttribute('aria-label', 'Task steps');
    const panels = groups.map((nodes, index) => {
      const panel = document.createElement('section');
      panel.className = 'admin-step-panel'; panel.setAttribute('aria-label', labels[index]);
      panel.tabIndex = -1;
      panel.append(...nodes); container.append(panel);
      const item = document.createElement('li'); item.textContent = `${index + 1}. ${labels[index]}`;
      bar.append(item); return panel;
    });
    container.prepend(bar);
    const navigation = document.createElement('div'); navigation.className = 'admin-step-navigation';
    const back = document.createElement('button'); back.type = 'button'; back.textContent = 'Back';
    const next = document.createElement('button'); next.type = 'button'; next.textContent = 'Next';
    navigation.append(back, next); container.append(navigation);
    let current = 0;
    const show = (index, focus = true) => {
      current = index;
      panels.forEach((panel, i) => { panel.hidden = i !== index; });
      [...bar.children].forEach((item, i) => {
        if (i === index) item.setAttribute('aria-current', 'step'); else item.removeAttribute('aria-current');
        item.classList.toggle('is-complete', i < index);
      });
      back.hidden = index === 0; next.hidden = index === panels.length - 1;
      submit.hidden = index !== panels.length - 1;
      if (review && index === panels.length - 1) review(panels[index]);
      if (focus) panels[index].focus();
      document.dispatchEvent(new Event('admin-ui-change'));
    };
    back.addEventListener('click', () => show(current - 1));
    next.addEventListener('click', () => {
      const invalid = [...panels[current].querySelectorAll('input,select,textarea')].find(field => field.willValidate && !field.validity.valid);
      if (invalid) { invalid.reportValidity(); return; }
      show(current + 1);
    });

    form.addEventListener('keydown', event => {
      if (!container.contains(bar) || current === panels.length - 1 || event.key !== 'Enter' || event.target.matches('textarea,button')) return;
      event.preventDefault(); next.click();
    }, { signal: controller.signal });
    form.addEventListener('submit', event => {
      if (!container.isConnected || !container.contains(bar) || current === panels.length - 1) return;
      event.preventDefault(); event.stopImmediatePropagation(); next.click();
    }, { capture: true, signal: controller.signal });
    form.addEventListener('invalid', event => {
      if (!container.contains(bar)) return;
      const index = panels.findIndex(panel => panel.contains(event.target));
      if (index >= 0 && index !== current) show(index, false);
    }, { capture: true, signal: controller.signal });
    show(0, false);
  }
  Object.assign(window.AdminUX, { dateTime, confirm: confirmAction, guide });
  function init() {
    const app = document.querySelector('[data-admin-app]');
    if (!app) return;
    app.addEventListener('click', event => {
      const button = event.target.closest('[data-focus-search]');
      if (button) document.getElementById(button.dataset.focusSearch)?.querySelector('input[type="search"]')?.focus();
    });
    function enhanceControls() {
      organizeFilters();
      organizeGovernance();
      hierarchy();
    }
    function organizeFilters() {
      for (const form of app.querySelectorAll('#rb-filters,#room-filters,#guest-filters,#inv-filters,#inv-ledger-filters,#sa-filters,.ca-toolbar')) {
        if (form.closest('dialog') || form.dataset.uiFilters || !form.querySelector('select,input[type="date"],input[type="checkbox"],#sa-role-filters')) continue;
        form.dataset.uiFilters = 'true';
        const existing = form.querySelector('.rb-filter-secondary');
        const panel = existing || document.createElement('div');
        panel.classList.add('admin-more-filters'); panel.hidden = true;
        panel.id ||= 'admin-filters-' + (++filterSequence);
        if (!existing) {
          const roles = form.querySelector('#sa-role-filters');
          if (roles) panel.append(roles);
          for (const child of [...form.children]) {
            if (child.matches('label') && !child.querySelector('input[type="search"]')) panel.append(child);
            else if (child.matches('button[type="reset"]')) panel.append(child);
          }
          if (!panel.children.length) continue;
          form.append(panel);
        }
        const toggle = document.createElement('button'); toggle.type = 'button';
        toggle.className = 'admin-filter-toggle'; toggle.textContent = 'More Filters';
        toggle.setAttribute('aria-controls', panel.id); toggle.setAttribute('aria-expanded', 'false');
        panel.before(toggle);
        toggle.addEventListener('click', () => {
          panel.hidden = !panel.hidden; toggle.setAttribute('aria-expanded', String(!panel.hidden));
        });
        const count = () => {
          const selectedRoles = [...panel.querySelectorAll('[data-filter-role][aria-pressed="true"]')].filter(button => button.dataset.filterRole !== 'all').length;
          const active = selectedRoles + [...panel.querySelectorAll('input,select')].filter(field => field.type === 'checkbox' ? field.checked : field.tagName === 'SELECT' ? field.value !== (field.querySelector('option[selected]')?.value ?? field.options[0]?.value) : !!field.value).length;
          const text = active ? `More Filters (${active})` : 'More Filters';
          if (toggle.textContent !== text) toggle.textContent = text;
        };
        form.addEventListener('change', count); form.addEventListener('click', () => queueMicrotask(count)); form.addEventListener('reset', () => setTimeout(count, 0)); count();
      }
    }
    let filterSequence = 0;
    function organizeGovernance() {
      const tabs = app.querySelector('#ca-tabs');
      if (!tabs) return;
      const advanced = [...tabs.querySelectorAll('button')].filter(button => ['audit', 'catalog', 'website', 'settings'].includes(button.dataset.id));
      if (!advanced.length) return;
      let disclosure = app.querySelector('.admin-governance');
      if (!disclosure) {
        disclosure = document.createElement('details'); disclosure.className = 'admin-governance';
        const summary = document.createElement('summary'); summary.textContent = 'Management & Activity Logs';
        const group = document.createElement('div'); group.className = 'admin-governance-tabs'; group.setAttribute('role', 'tablist'); group.setAttribute('aria-label', 'Management sections');
        group.addEventListener('keydown', event => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          const buttons = [...group.querySelectorAll('button')], index = buttons.indexOf(document.activeElement);
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
          buttons[next]?.click(); queueMicrotask(() => group.querySelectorAll('button')[next]?.focus());
        });
        disclosure.append(summary, group); tabs.after(disclosure);
      }
      const group = disclosure.querySelector('.admin-governance-tabs'); group.replaceChildren(...advanced);
      if (advanced.some(button => button.getAttribute('aria-selected') === 'true')) disclosure.open = true;
    }
    function hierarchy() {
      const colors = { confirmed: 'green', available: 'green', paid: 'green', 'checked-in': 'blue', occupied: 'blue', pending: 'amber', 'needs cleaning': 'amber', 'for cleaning': 'amber', partial: 'amber', unpaid: 'rose', 'under maintenance': 'rose', 'out of service': 'rose', cancelled: 'rose' };
      for (const badge of app.querySelectorAll('[class*="status"],[class*="badge"],[class*="pill"],.ca-chip')) {
        if (badge.matches('button,nav,input,select') || badge.children.length) continue;
        const color = colors[badge.textContent.trim().toLowerCase()];
        if (color && badge.dataset.uiStatus !== color) badge.dataset.uiStatus = color;
        else if (!color && badge.dataset.uiStatus && !badge.matches('.dash-calendar-pill')) delete badge.dataset.uiStatus;
      }
      const page = app.querySelector('.admin-content') || app;
      const scopes = [page, ...app.querySelectorAll('dialog[open]')];
      for (const scope of scopes) {
        const actions = [...scope.querySelectorAll('button[class*="button"],a[class*="button"],button[type="submit"],[data-verify-payment],[data-notification-read-all],[data-notification-read],[data-notification-dismiss],.admin-account-primary,.admin-confirm-actions button,.admin-step-navigation button')].filter(button => button.closest('dialog') === (scope.tagName === 'DIALOG' ? scope : null) && !button.closest('template') && button.getClientRects().length && !button.matches('[aria-label^="Close"],.admin-filter-toggle'));
        const enabled = actions.filter(button => !button.disabled && !button.matches('[type="reset"],[data-action="previous"],[data-action="next"]') && !/cancel reservation|deactivate|delete/i.test(button.textContent));
        const next = enabled.find(button => button.matches('.admin-step-navigation button:last-child:not([hidden])'));
        const primary = next || enabled.find(button => button.matches('[data-verify-payment]')) || enabled.find(button => button.matches('.admin-confirm-yes,button[type="submit"]')) || enabled.find(button => button.closest('.admin-page-heading') && !button.classList.contains('secondary') && !button.hasAttribute('data-focus-search')) || enabled.find(button => button.matches('#sa-create')) || enabled.find(button => button.hasAttribute('data-focus-search')) || enabled.find(button => button.classList.contains('primary')) || enabled.find(button => !button.classList.contains('secondary'));
        for (const button of actions) {
          button.dataset.uiAction = 'true';
          const value = String(button === primary);
          if (button.dataset.uiPrimary !== value) button.dataset.uiPrimary = value;
          if (/cancel reservation|deactivate|delete/i.test(button.textContent)) button.dataset.uiDestructive = 'true';
          else delete button.dataset.uiDestructive;
        }
      }
    }
    let queued = false;
    document.addEventListener('admin-ui-change', () => queueMicrotask(hierarchy));
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      queueMicrotask(() => { queued = false; enhanceControls(); });
    }).observe(app, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['disabled', 'hidden', 'open'] });
    enhanceControls();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
