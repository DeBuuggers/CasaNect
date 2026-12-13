




(() => {
  'use strict';
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const today = ['year', 'month', 'day'].map(type => parts.find(p => p.type === type).value).join('-');
  const day = offset => { const d = new Date(`${today}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + offset); return d.toISOString().slice(0, 10); };
  const statuses = { Available: 'Ready, subject to reservation schedule', Occupied: 'Guest checked in', 'For Cleaning': 'Requires turnover', 'Out of Service': 'Unavailable for maintenance or operational reasons' };
  const amenities = ['Wi-Fi', 'Air Conditioning', 'Shared Comfort Room', 'Private Comfort Room', 'Fresh Linens', 'Bath Towels', 'Toiletries', 'Bottled Water'];
  const room_types = [{ name: 'Standard Room', numbers: ['102', '104', '201', '202', '203'], max_occupancy: 3, nightly_rate: 1450, long_rate: 1250, promo_rate: 899, photo: 'imgImageStandardQueen.png', bath: 'Shared Comfort Room' }, { name: 'Standard Deluxe', numbers: ['101', '103'], max_occupancy: 5, nightly_rate: 1850, long_rate: 1650, promo_rate: 999, photo: 'imgImageDeluxeTwin.png', bath: 'Shared Comfort Room' }, { name: 'Garden Suite', numbers: ['108'], max_occupancy: 3, nightly_rate: 1950, long_rate: 1750, promo_rate: 1200, photo: 'imgImageEskenitaSuite.png', bath: 'Private Comfort Room' }];
  const cleaning_items = [{ key: 'linens_replaced', label: 'Strip and replace bed linens and pillowcases' }, { key: 'bathroom_sanitized', label: 'Sanitize bathroom fixtures and replenish toiletries' }, { key: 'surfaces_cleaned', label: 'Vacuum or mop floors and dust all surfaces' }, { key: 'amenities_restocked', label: 'Restock fresh bath towels and complimentary bottled water' }, { key: 'readiness_inspected', label: 'Inspect AC, lighting, Wi-Fi and room key readiness' }];
  const rooms = ['101', '102', '103', '104', '108', '201', '202', '203'].map((number, i) => {
    const type = room_types.find(t => t.numbers.includes(number));
    const status = ['103', '104'].includes(number) ? 'Occupied' : ['201', '202'].includes(number) ? 'For Cleaning' : number === '108' ? 'Out of Service' : 'Available';
    return { room_number: number, room_type: type.name, max_occupancy: type.max_occupancy, nightly_rate: type.nightly_rate, long_rate: type.long_rate, promo_rate: type.promo_rate, photos: [`../../assets/img/rooms/${type.photo}`], is_featured: ['101', '108', '203'].includes(number), status, notes: number === '108' ? 'A quiet garden-facing suite. Air-conditioning service is currently scheduled.' : 'A thoughtfully prepared space for a comfortable CasaEskenita stay.', amenities: ['Wi-Fi', 'Air Conditioning', type.bath, 'Fresh Linens', 'Bath Towels', 'Toiletries'], maintenance_reason: number === '108' ? 'Air-conditioning service and safety inspection pending.' : '', active_reservation: status === 'Occupied' ? { reservation_id: number === '103' ? 'CE-1023' : 'CE-1024', guest_name: number === '103' ? 'Camille Mendoza' : 'Rafael Cruz', source: number === '103' ? 'Online' : 'Walk-In', start: `${day(-1)}T14:00:00+08:00`, end: `${day(1)}T12:00:00+08:00` } : null, next_reservation: status === 'Available' ? { reservation_id: `CE-${1050 + i}`, guest_name: ['Isabel Santos', 'Miguel Reyes', 'Daniel Lim'][i % 3], start: `${day(2)}T14:00:00+08:00`, end: `${day(3)}T12:00:00+08:00` } : null };
  });
  let serial = 100;
  const history = rooms.flatMap((r, i) => [
    { history_id: `STAY-${r.room_number}`, room_number: r.room_number, kind: 'stay', guest_name: ['Elena Flores', 'Marco Torres', 'Julia Bautista'][i % 3], source: i % 2 ? 'Walk-In' : 'Online', start: `${day(-7)}T14:00:00+08:00`, end: `${day(-5)}T12:00:00+08:00`, at: `${day(-5)}T12:00:00+08:00`, staff_name: 'Front Desk \u2014 Maria' },
    { history_id: `STATUS-${r.room_number}`, room_number: r.room_number, kind: 'status', old_status: r.status === 'For Cleaning' ? 'Occupied' : 'For Cleaning', new_status: r.status, reason: r.status === 'Out of Service' ? r.maintenance_reason : r.status === 'For Cleaning' ? 'Checkout completed; turnover requested.' : 'Physical room status verified by front desk.', checklist: r.status === 'Available' ? Object.fromEntries(cleaning_items.map(item => [item.key, true])) : null, staff_name: 'Housekeeping \u2014 Ana', at: `${day(-1)}T13:00:00+08:00` }
  ]);
  const copy = value => structuredClone(value), get = number => rooms.find(r => r.room_number === String(number));
  const requireRoom = number => get(number) || fail('Room not found.');
  function fail(message) { throw new Error(message); }
  const currentStaff = { staff_name: 'Front Desk Staff', permissions: ['update_room_details', 'update_room_status', 'complete_cleaning'] };
  const authorize = permission => currentStaff.permissions.includes(permission) || fail('Your staff account is not authorized for this action.');
  function photoUrl(value) {
    if (typeof value !== 'string' || !value.trim()) fail('Enter a photo URL.');
    const text = value.trim();
    if (/^\.\.\/\.\.\/assets\/img\/rooms\/[a-zA-Z0-9_.-]+$/.test(text)) return text;
    let url; try { url = new URL(text); } catch (e) { fail('Use a complete https:// photo URL.'); }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) fail('Photo URLs must use HTTP or HTTPS without credentials.');
    return url.href;
  }
  function appendStatus(room, old_status, { reason = '', checklist = null, action = 'Status updated' } = {}) {
    const entry = { history_id: `HIST-${++serial}`, room_number: room.room_number, kind: 'status', old_status, new_status: room.status, reason, checklist: copy(checklist), action, staff_name: currentStaff.staff_name, at: new Date().toISOString() }; history.push(entry); return entry;
  }
  const service = {
    contracts: { getRooms: 'fn_get_rooms', getRoomHistory: 'room_status_history and guest-stay read (SQL routine unspecified)', updateRoomDetails: 'sp_update_room_details', updateRoomStatus: 'sp_update_room_status', completeCleaning: 'sp_complete_cleaning' },
    today, statuses, get amenities() { return [...new Set([...amenities, ...rooms.flatMap(r => r.amenities)])]; }, room_types, cleaning_items, currentStaff, normalizePhotoUrl: photoUrl,
    getRooms({ status = '', room_type = '', featured_only = false, search = '' } = {}) {
      const query = String(search).trim().toLowerCase();
      return copy(rooms.filter(r => (!status || r.status === status) && (!room_type || r.room_type === room_type) && (!featured_only || r.is_featured) && (!query || `${r.room_number} ${r.room_type} ${r.status === 'Occupied' ? r.active_reservation?.guest_name || '' : ''}`.toLowerCase().includes(query))));
    },
    getRoom(number) { return copy(requireRoom(number)); },
    getRoomHistory(number) { const room = requireRoom(number), entries = copy(history.filter(h => h.room_number === room.room_number)); if (room.active_reservation) entries.push({ ...copy(room.active_reservation), kind: 'stay', history_id: `CURRENT-${number}`, at: room.active_reservation.start, staff_name: 'Front Desk Staff', active: true }); return entries.sort((a, b) => new Date(b.at) - new Date(a.at)); },
    updateRoomDetails(number, { is_featured, notes, amenities: selected, photos }) {
      authorize('update_room_details'); const room = requireRoom(number);
      if (typeof is_featured !== 'boolean' || typeof notes !== 'string' || notes.trim().length > 2000) fail('Provide a valid feature setting and notes of up to 2,000 characters.');
      if (!Array.isArray(selected) || selected.some(a => !this.amenities.includes(a)) || new Set(selected).size !== selected.length) fail('Choose valid amenities without duplicates.');
      if (!Array.isArray(photos) || photos.length < 1 || photos.length > 12) fail('Keep between one and twelve room photos, including a cover.');
      const urls = photos.map(photoUrl); if (new Set(urls).size !== urls.length) fail('Each photo URL must be unique.');
      Object.assign(room, { is_featured, notes: notes.trim(), amenities: copy(selected), photos: urls });
      history.push({ history_id: `EDIT-${++serial}`, room_number: room.room_number, kind: 'details', action: 'Details & photos updated', reason: `${room.is_featured ? 'Featured' : 'Standard listing'}; ${urls.length} photo(s); ${selected.length} amenities.`, staff_name: currentStaff.staff_name, at: new Date().toISOString() }); return copy(room);
    },
    updateRoomStatus(number, { status, reason = '' }) {
      authorize('update_room_status'); const room = requireRoom(number);
      if (!Object.hasOwn(statuses, status)) fail('Choose a valid physical status.');
      if (status === room.status) fail('Choose a different status.');
      if (typeof reason !== 'string' || reason.trim().length > 1000) fail('Reason must be text of up to 1,000 characters.');
      if (status === 'Out of Service' && !reason.trim()) fail('A non-empty reason is required when setting Out of Service.');
      const booking = window.AdminData?.modules.reservations.reservations.find(r => r.room_number === room.room_number && ['Checked-In', 'To Be Reviewed'].includes(r.status)); if (booking) fail('Complete checkout or transfer the active guest before changing physical status.'); if (status === 'Occupied') fail('Use the reservation check-in workflow to occupy a room.'); if (room.status === 'For Cleaning' && status === 'Available') fail('Complete the turnover checklist before making this room available.');
      const previous = room.status; room.status = status; room.maintenance_reason = status === 'Out of Service' ? reason.trim() : '';
      appendStatus(room, previous, { reason: reason.trim(), action: 'Manual status override' }); return copy(room);
    },
    completeCleaning(number, { checklist, notes = '' }) {
      authorize('complete_cleaning'); const room = requireRoom(number);
      if (room.status !== 'For Cleaning') fail('Only rooms marked For Cleaning can complete turnover.');
      if (!checklist || cleaning_items.some(item => checklist[item.key] !== true)) fail('Complete every essential housekeeping item before confirming.');
      if (typeof notes !== 'string' || notes.trim().length > 1000) fail('Notes must be text of up to 1,000 characters.');
      const checked = Object.fromEntries(cleaning_items.map(item => [item.key, true]));
      room.status = 'Available'; room.maintenance_reason = ''; appendStatus(room, 'For Cleaning', { reason: notes.trim(), checklist: checked, action: 'Housekeeping turnover completed' }); return copy(room);
    }
  };

  if (window.AdminData) {
    const data = window.AdminData; data.bind('rooms', { rooms, history }); data.reconcile();
    for (const r of rooms.filter(r => r.status === 'For Cleaning')) if (!history.some(h => h.room_number === r.room_number && h.new_status === 'For Cleaning')) history.push({ history_id: 'TURN-' + r.room_number, room_number: r.room_number, kind: 'status', old_status: 'Occupied', new_status: 'For Cleaning', reason: 'Checkout completed; turnover checklist awaiting completion.', at: `${today}T12:00:00+08:00`, staff_name: 'Front Desk Staff' });
    data.wrap(service, ['updateRoomDetails', 'updateRoomStatus', 'completeCleaning'], (method, args) => { if (method !== 'updateRoomDetails') { const source = data.modules.reservations.rooms.find(r => r.number === String(args[0])); source.state = requireRoom(args[0]).status; } });
  }
  window.RoomsService = service;
})();


(() => {
  'use strict';
  const initialize = () => {
    const root = document.querySelector('[data-rooms-app]'); if (!root || root.dataset.initialized) return; root.dataset.initialized = 'true';
    const S = window.RoomsService, $ = s => root.querySelector(s), all = s => [...root.querySelectorAll(s)];
    const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const peso = n => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
    const fmt = v => window.AdminUX.dateTime(v);
    const slug = v => v.toLowerCase().replaceAll(' ', '-'), badge = status => `<span class="room-status ${slug(status)}">${esc(window.AdminData.statusLabel(status))}</span>`;
    const btn = (action, label, number, kind = 'secondary') => `<button type="button" class="room-button ${kind}" data-room-action="${action}" data-room-number="${number}">${label}</button>`;
    const inspector = $('#room-inspector'), workflow = $('#room-workflow'), form = $('#room-workflow-form');
    let statusFilter = '', selected = null, tab = 'overview', editorDraft = null, workflowKind = '', workflowRoom = null, opener = null, workflowOpener = null;
    const notice = text => { $('#rooms-notice').textContent = text; };
    const fallback = '../../assets/img/rooms/imgImageStandardQueen.png';
    root.addEventListener('error', e => { if (e.target instanceof HTMLImageElement) { const img = e.target; if (img.dataset.fallback) return; img.dataset.fallback = 'true'; img.src = fallback; img.alt += ' (representative room photo)'; } }, true);
    function filters() { const values = Object.fromEntries(new FormData($('#room-filters'))); return { ...values, status: statusFilter, featured_only: !!values.featured_only }; }
    function context(r) { if (r.status === 'Occupied') return r.active_reservation ? `<strong>${esc(r.active_reservation.guest_name)}</strong><span>Checkout ${fmt(r.active_reservation.end)}</span>` : '<strong>Occupied by manual override</strong><span>No active reservation is linked.</span>'; if (r.status === 'For Cleaning') return '<strong>Ready for a fresh start</strong><span>Complete the turnover checklist before the next arrival.</span>'; if (r.status === 'Out of Service') return `<strong>Maintenance hold</strong><span>${esc(r.maintenance_reason || 'Operational hold recorded.')}</span>`; return `<strong>Prepared for the next stay</strong><span>${r.next_reservation ? 'Next booking ' + fmt(r.next_reservation.start) : 'Ready, subject to reservation schedule'}</span>`; }
    function render() {
      const rooms = S.getRooms(), filtered = S.getRooms(filters()), count = status => rooms.filter(r => r.status === status).length;
      $('#room-summary').innerHTML = `<div><strong>${count('Available')}</strong><span>Ready rooms</span></div><div><strong>${count('Occupied')}</strong><span>In house</span></div><div><strong>${count('For Cleaning')}</strong><span>For turnover</span></div>`;
      $('#room-status-filters').innerHTML = [['', 'All'], ...Object.keys(S.statuses).map(s => [s, window.AdminData.statusLabel(s)])].map(([value, label]) => `<button type="button" data-status-filter="${value}" class="${statusFilter === value ? 'is-active' : ''}" aria-pressed="${statusFilter === value}">${label}<span>${value ? count(value) : rooms.length}</span></button>`).join('');
      $('#room-result-count').textContent = `${filtered.length} of ${rooms.length} rooms`;
      $('#room-grid').innerHTML = filtered.map(r => `<article class="operations-room-card" data-room-card="${r.room_number}" aria-label="Room ${r.room_number}"><div class="room-card-cover"><button type="button" data-room-action="details" data-room-number="${r.room_number}" aria-label="Inspect Room ${r.room_number}"><img src="${esc(r.photos[0])}" alt="${esc(r.room_type)} in Room ${r.room_number}" loading="lazy"></button><div class="room-cover-badges">${badge(r.status)}${r.is_featured ? '<span class="room-featured">Featured</span>' : ''}</div></div><div class="room-card-body"><div class="room-card-title"><div><h2>Room ${r.room_number}</h2><p>${esc(r.room_type)}</p></div><span class="room-capacity">Max ${r.max_occupancy} guests</span></div><div class="room-card-rate"><strong>${peso(r.nightly_rate)}</strong><span>per night</span></div><div class="room-live-context">${context(r)}</div><div class="room-amenity-pills">${r.amenities.slice(0, 3).map(a => `<span>${esc(a)}</span>`).join('')}</div></div><div class="room-card-footer">${btn('details', 'Details &amp; Edit', r.room_number)}${btn('override', 'Override Status', r.room_number)}${r.status === 'For Cleaning' ? btn('clean', 'Complete Cleaning', r.room_number, 'primary') : ''}</div></article>`).join('') || '<div class="room-empty">No rooms match these filters. Try a different status or clear your search.</div>';
    }
    function openInspector(number) { selected = number; tab = 'overview'; editorDraft = null; opener = document.activeElement; renderInspector(); if (!inspector.open) inspector.showModal(); }
    function closeInspector() { inspector.close(); editorDraft = null; opener?.focus(); }
    function renderInspector() {
      const r = S.getRoom(selected); $('#room-inspector-title').textContent = `Room ${r.room_number}`; $('#room-inspector-error').textContent = '';
      all('[data-room-tab]').forEach(button => { const active = button.dataset.roomTab === tab; button.setAttribute('aria-selected', String(active)); button.tabIndex = active ? 0 : -1; });
      const body = $('#room-inspector-content');
      if (tab === 'overview') body.innerHTML = `<section id="room-panel-overview" role="tabpanel" aria-labelledby="room-tab-overview"><div class="room-gallery">${r.photos.map((url, i) => `<img src="${esc(url)}" alt="Room ${r.room_number}${i === 0 ? ' cover' : ' gallery photo ' + (i + 1)}">`).join('')}</div><div class="room-overview-status">${badge(r.status)}<p>${esc(S.statuses[r.status])}</p></div><div class="room-specs"><div><span>ROOM TYPE</span><strong>${esc(r.room_type)}</strong></div><div><span>CAPACITY</span><strong>Max ${r.max_occupancy} guests</strong></div><div><span>NIGHTLY RATE</span><strong>${peso(r.nightly_rate)}</strong></div><div><span>3+ NIGHTS</span><strong>${peso(r.long_rate)} per night</strong></div><div><span>10-HOUR PROMO</span><strong>${peso(r.promo_rate)}</strong></div><div><span>LISTING</span><strong>${r.is_featured ? 'Featured' : 'Standard listing'}</strong></div></div><h3 class="room-section-title">Thoughtfully appointed</h3><div class="room-amenity-pills">${r.amenities.map(a => `<span>${esc(a)}</span>`).join('') || '<span>No amenities recorded</span>'}</div><h3 class="room-section-title">Room notes</h3><p class="room-notes">${esc(r.notes || 'No notes recorded.')}</p>${r.status === 'Out of Service' ? `<div class="room-callout warning"><strong>Maintenance reason</strong><p>${esc(r.maintenance_reason)}</p></div>` : ''}${r.status === 'Occupied' ? activeReservation(r) : ''}<div class="room-inspector-actions">${btn('override', 'Change Room Status', r.room_number)}${r.status === 'For Cleaning' ? btn('clean', 'Complete Cleaning', r.room_number, 'primary') : ''}</div></section>`;
      if (tab === 'history') body.innerHTML = `<section id="room-panel-history" role="tabpanel" aria-labelledby="room-tab-history"><p class="room-help">Guest stays and physical status changes, most recent first. All timestamps use Manila time.</p><div class="room-history">${S.getRoomHistory(selected).map(entry => `<article><div class="room-history-date">${fmt(entry.at)}</div>${entry.kind === 'stay' ? `<span class="room-history-kind">${entry.active ? 'Current guest stay' : 'Past guest stay'}</span><h3>${esc(entry.guest_name)}</h3><p>${esc(entry.source)}<br>${fmt(entry.start)} to ${fmt(entry.end)}</p>` : `<span class="room-history-kind">${entry.kind === 'details' ? 'Room details' : 'Physical status'}</span><h3>${esc(entry.action || 'Status updated')}</h3>${entry.kind === 'status' ? `<div class="room-history-transition">${badge(entry.old_status)}<span aria-hidden="true">&rarr;</span>${badge(entry.new_status)}</div>` : ''}<p>${esc(entry.reason || 'No additional reason recorded.')}</p>${entry.checklist ? `<div class="room-history-checklist">${S.cleaning_items.filter(item => entry.checklist[item.key]).map(item => `<span>${esc(item.label)}</span>`).join('')}</div>` : ''}`}<small>${esc(entry.staff_name)}</small></article>`).join('')}</div></section>`;
      if (tab === 'edit') {
        editorDraft ??= { is_featured: r.is_featured, notes: r.notes, amenities: [...r.amenities], photos: [...r.photos] };
        body.innerHTML = `<section id="room-panel-edit" role="tabpanel" aria-labelledby="room-tab-edit"><form id="room-edit-form" data-procedure="sp_update_room_details"><label class="room-switch room-feature-switch"><input type="checkbox" name="is_featured" ${editorDraft.is_featured ? 'checked' : ''}><span>Feature this room</span></label><label>Room description &amp; notes<textarea name="notes" rows="4" maxlength="2000">${esc(editorDraft.notes)}</textarea></label><fieldset class="room-amenities-checklist"><legend>Facilities &amp; amenities</legend>${S.amenities.map(a => `<label><input type="checkbox" name="amenities" value="${esc(a)}" ${editorDraft.amenities.includes(a) ? 'checked' : ''}>${esc(a)}</label>`).join('')}</fieldset><h3 class="room-section-title">Photo collection</h3><p class="room-help">The first photo is the cover. Keep at least one photo, up to 12. Changes apply when you save.</p><div class="room-add-photo"><label>Photo URL<input type="url" name="photo_url" placeholder="https://example.com/room.jpg" maxlength="2000"></label><button type="button" class="room-button secondary" data-room-action="add-photo">Add Photo</button></div><div id="room-photo-manager"></div><div class="room-dialog-footer"><button type="button" class="room-button secondary" data-room-action="discard-edits">Discard Changes</button><button type="submit" class="room-button primary">Save Room Details</button></div></form></section>`; renderPhotos();
      }
    }
    function activeReservation(r) { const a = r.active_reservation; return `<div class="room-callout"><h3>Active reservation</h3>${a ? `<strong>${esc(a.guest_name)}</strong><p>${esc(a.reservation_id)} &mdash; ${esc(a.source)}<br>${fmt(a.start)} to ${fmt(a.end)}</p><a class="room-button secondary" href="reservations-billing.php?reservation_id=${encodeURIComponent(a.reservation_id)}&room_number=${r.room_number}">Open Reservation</a>` : '<p>Physical occupancy was manually overridden. No checked-in reservation is linked.</p>'}</div>`; }
    function captureDraft() { const form = $('#room-edit-form'); if (!form || !editorDraft) return; editorDraft.is_featured = form.elements.is_featured.checked; editorDraft.notes = form.elements.notes.value; editorDraft.amenities = [...form.querySelectorAll('[name=amenities]:checked')].map(input => input.value); }
    function renderPhotos() { const target = $('#room-photo-manager'); if (!target) return; target.innerHTML = editorDraft.photos.map((url, i) => `<article class="room-photo-row"><img src="${esc(url)}" alt="Room photo ${i + 1}"><div><strong>${i === 0 ? 'Cover photo' : 'Gallery photo ' + (i + 1)}</strong><small>${esc(url)}</small><input type="hidden" name="photos[]" value="${esc(url)}"></div><div class="room-photo-actions">${i !== 0 ? `<button type="button" data-cover-photo="${i}" class="room-text-button">Set Cover</button>` : ''}<button type="button" data-remove-photo="${i}" class="room-text-button" ${editorDraft.photos.length === 1 ? 'disabled' : ''}>Remove</button></div></article>`).join(''); }
    function openWorkflow(kind, number) {
      workflowKind = kind; workflowRoom = number; workflowOpener = document.activeElement; const r = S.getRoom(number); form.reset(); $('#room-workflow-error').textContent = ''; form.dataset.procedure = kind === 'clean' ? 'sp_complete_cleaning' : 'sp_update_room_status'; $('#room-workflow-title').textContent = kind === 'clean' ? `Room ${number} Turnover` : `Room ${number} Status Override`;
      $('#room-workflow-body').innerHTML = kind === 'override' ? `<input type="hidden" name="room_number" value="${number}"><div class="room-current-state"><span>Current physical status</span>${badge(r.status)}</div><label>Target physical status<select name="status" required><option value="">Select a new status</option>${Object.keys(S.statuses).map(status => `<option value="${status}" ${status === r.status ? 'disabled' : ''}>${esc(window.AdminData.statusLabel(status))}</option>`).join('')}</select></label><div id="room-target-meaning" class="room-callout" aria-live="polite">Choose a physical status to see its operational meaning.</div><label id="room-reason-label">Reason <span id="room-reason-required">(optional)</span><textarea name="reason" rows="4" maxlength="1000" placeholder="Document an operational reason"></textarea></label><p class="room-help">Authorized staff only. A physical status override does not alter reservation or payment records. Staff identity and timestamp are recorded.</p>` : `<input type="hidden" name="room_number" value="${number}"><p class="room-help">Prepare this room for its next guest. All essential items must be completed before returning it to Available.</p><fieldset class="room-cleaning-list"><legend class="visually-hidden">Essential housekeeping checks</legend>${S.cleaning_items.map(item => `<label><input type="checkbox" name="${item.key}" required><span>${esc(item.label)}</span></label>`).join('')}</fieldset><label>Turnover notes (optional)<textarea name="notes" rows="3" maxlength="1000" placeholder="Anything the next shift should know?"></textarea></label><div class="room-callout" id="room-cleaning-progress" aria-live="polite"></div>`;
      $('#room-workflow-submit').textContent = kind === 'clean' ? 'Confirm Turnover & Make Available' : 'Save Status Override'; if (!workflow.open) workflow.showModal(); updateWorkflow();
    }
    function updateWorkflow() { if (workflowKind === 'override') { const status = form.elements.status.value, required = status === 'Out of Service'; form.elements.reason.required = required; $('#room-reason-required').textContent = required ? '(required)' : '(optional)'; $('#room-target-meaning').textContent = status ? S.statuses[status] : 'Choose a physical status to see its operational meaning.'; $('#room-workflow-submit').disabled = !status; } else { const checked = S.cleaning_items.filter(item => form.elements[item.key].checked).length; $('#room-cleaning-progress').textContent = `${checked} of ${S.cleaning_items.length} essential items completed. Room will return to Available.`; $('#room-workflow-submit').disabled = checked !== S.cleaning_items.length; } }
    function closeWorkflow() { workflow.close(); workflowOpener?.focus(); }
    root.addEventListener('input', e => { if (e.target.closest('#room-edit-form')) { captureDraft(); $('#room-inspector-error').textContent = ''; } if (e.target.closest('#room-workflow-form')) { $('#room-workflow-error').textContent = ''; updateWorkflow(); } });
    $('#room-filters').addEventListener('input', render); $('#room-filters').addEventListener('submit', e => e.preventDefault()); $('#room-filters').addEventListener('reset', () => setTimeout(() => { statusFilter = ''; render(); }, 0));
    root.addEventListener('click', async e => {
      const filter = e.target.closest('[data-status-filter]'); if (filter) { statusFilter = filter.dataset.statusFilter; render(); return; }
      const tabButton = e.target.closest('[data-room-tab]'); if (tabButton) { captureDraft(); tab = tabButton.dataset.roomTab; renderInspector(); tabButton.focus(); return; }
      const cover = e.target.closest('[data-cover-photo]'), remove = e.target.closest('[data-remove-photo]');
      if (cover) { captureDraft(); editorDraft.photos.unshift(...editorDraft.photos.splice(Number(cover.dataset.coverPhoto), 1)); renderPhotos(); return; }
      if (remove) { captureDraft(); if (editorDraft.photos.length > 1) editorDraft.photos.splice(Number(remove.dataset.removePhoto), 1); renderPhotos(); return; }
      const button = e.target.closest('[data-room-action]'); if (button) {
        const action = button.dataset.roomAction, number = button.dataset.roomNumber || selected;
        if (action === 'details') openInspector(number); if (action === 'override') openWorkflow('override', number); if (action === 'clean') openWorkflow('clean', number); if (action === 'close-inspector') closeInspector(); if (action === 'close-workflow') closeWorkflow();
        if (action === 'discard-edits') { editorDraft = null; tab = 'overview'; renderInspector(); }
        if (action === 'add-photo') { captureDraft(); try { const field = $('#room-edit-form').elements.photo_url; const url = S.normalizePhotoUrl(field.value); if (editorDraft.photos.includes(url)) throw Error('This photo is already in the collection.'); if (editorDraft.photos.length >= 12) throw Error('Keep no more than twelve photos.'); editorDraft.photos.push(url); field.value = ''; $('#room-inspector-error').textContent = ''; renderPhotos(); } catch (error) { $('#room-inspector-error').textContent = error.message; } }
        return;
      }
      const card = e.target.closest('[data-room-card]'); if (card && !e.target.closest('button,a,input,select')) openInspector(card.dataset.roomCard);
    });
    root.addEventListener('submit', async e => {
      if (e.target.id === 'room-edit-form') {
        e.preventDefault(); if (!e.target.reportValidity()) return; captureDraft(); const submit = e.target.querySelector('[type=submit]'); submit.disabled = true;
        try { await S.updateRoomDetails(selected, { ...editorDraft, photos: [...editorDraft.photos] }); editorDraft = null; tab = 'overview'; render(); renderInspector(); notice(`Room ${selected} details and photos saved.`); } catch (error) { $('#room-inspector-error').textContent = error.message; submit.disabled = false; }
      }
    });
    form.addEventListener('submit', async e => {
      e.preventDefault(); if (!form.reportValidity() || $('#room-workflow-submit').disabled) return; $('#room-workflow-submit').disabled = true;
      try { const data = Object.fromEntries(new FormData(form)); if (workflowKind === 'override') await S.updateRoomStatus(workflowRoom, { status: data.status, reason: data.reason }); else await S.completeCleaning(workflowRoom, { checklist: Object.fromEntries(S.cleaning_items.map(item => [item.key, form.elements[item.key].checked])), notes: data.notes }); closeWorkflow(); render(); if (inspector.open) { editorDraft = null; renderInspector(); } notice(workflowKind === 'clean' ? `Room ${workflowRoom} turnover complete. Status is now Available.` : `Room ${workflowRoom} status updated. Staff and reason recorded in history.`); } catch (error) { $('#room-workflow-error').textContent = error.message; updateWorkflow(); }
    });
    all('[data-room-tab]').forEach(button => button.addEventListener('keydown', e => { if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return; e.preventDefault(); const tabs = all('[data-room-tab]'), index = tabs.indexOf(button), next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (index + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length; tabs[next].click(); tabs[next].focus(); }));
    for (const dialog of [inspector, workflow]) { dialog.addEventListener('cancel', () => setTimeout(() => { if (dialog === inspector) { editorDraft = null; opener?.focus(); } else workflowOpener?.focus(); }, 0)); dialog.addEventListener('click', e => { if (e.target !== dialog) return; const bounds = dialog.getBoundingClientRect(); if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) { if (dialog === inspector) closeInspector(); else closeWorkflow(); } }); }
    $('#room-filters [name=room_type]').insertAdjacentHTML('beforeend', S.room_types.map(t => `<option>${esc(t.name)}</option>`).join(''));
    $('#room-status-legend').innerHTML = Object.entries(S.statuses).map(([status, meaning]) => `<div>${badge(status)}<span>${meaning}</span></div>`).join(''); render();
    const initial = new URLSearchParams(location.search).get('room_number'); if (initial && S.getRooms().some(r => r.room_number === initial)) openInspector(initial);
  };
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', initialize, { once: true }); else initialize();
})();
