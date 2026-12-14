(() => {
  const root = document.getElementById('rooms-database'), status = document.getElementById('rooms-db-status');
  const list = document.getElementById('rooms-db-list'), typesList = document.getElementById('room-types-list');
  const inactiveList = document.getElementById('rooms-inactive-list');
  const dialog = document.getElementById('room-db-dialog'), form = document.getElementById('room-db-form'), fields = document.getElementById('room-db-fields');
  const filters = document.getElementById('room-live-filters');
  const empty = document.getElementById('room-live-empty');
  const actionsDialog = document.getElementById('room-actions-dialog');
  const filterDropdowns = [];
  const money = value => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(value));
  filters.elements.search.value = new URLSearchParams(location.search).get('search') || '';
  const roomImages = { 'Standard Room': 'imgImageStandardQueen.png', 'Standard Deluxe': 'imgImageDeluxeTwin.png', 'Garden Suite': 'imgImageEskenitaSuite.png' };
  const propertyRooms = ['101', '102', '103', '104', '201', '202', '203', '108'];
  let types = [], canManage = false;
  filters.querySelectorAll('select').forEach(select => {
    const wrapper = document.createElement('div'); wrapper.className = 'room-filter-dropdown';
    const trigger = document.createElement('button'); trigger.type = 'button'; trigger.className = 'room-filter-trigger';
    trigger.setAttribute('aria-label', select.closest('label').querySelector('span').textContent);
    trigger.setAttribute('aria-haspopup', 'listbox'); trigger.setAttribute('aria-expanded', 'false');
    const value = document.createElement('span'), arrow = document.createElement('span'); arrow.className = 'room-filter-chevron'; arrow.setAttribute('aria-hidden', 'true');
    trigger.append(value, arrow);
    const menu = document.createElement('div'); menu.className = 'room-filter-menu'; menu.setAttribute('role', 'listbox'); menu.hidden = true;
    wrapper.append(trigger, menu); select.after(wrapper); select.hidden = true;
    const close = () => { menu.hidden = true; trigger.setAttribute('aria-expanded', 'false'); };
    const render = () => {
      value.textContent = select.selectedOptions[0]?.textContent || '';
      menu.replaceChildren();
      [...select.options].forEach(option => {
        const item = document.createElement('button'); item.type = 'button'; item.setAttribute('role', 'option'); item.setAttribute('aria-selected', String(option.selected)); item.textContent = option.textContent;
        item.addEventListener('click', () => { select.value = option.value; select.dispatchEvent(new Event('change', { bubbles: true })); close(); trigger.focus(); }); menu.append(item);
      });
    };
    trigger.addEventListener('click', () => { const opening = menu.hidden; filterDropdowns.forEach(dropdown => dropdown.close()); if (opening) { render(); menu.hidden = false; trigger.setAttribute('aria-expanded', 'true'); } });
    wrapper.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !menu.hidden) { event.preventDefault(); close(); trigger.focus(); }
      if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
        event.preventDefault(); if (menu.hidden) { render(); menu.hidden = false; trigger.setAttribute('aria-expanded', 'true'); }
        const items = [...menu.querySelectorAll('button')], current = items.indexOf(document.activeElement);
        if (items.length) items[(current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
      }
    });
    select.addEventListener('change', render); filterDropdowns.push({ close, render }); render();
  });
  document.addEventListener('click', event => { if (!event.target.closest('.room-filter-dropdown')) filterDropdowns.forEach(dropdown => dropdown.close()); });
  const button = (label, action) => { const node = document.createElement('button'); node.type = 'button'; node.className = 'room-button secondary'; node.textContent = label; node.addEventListener('click', action); return node; };
  async function request(url, options) { const response = await fetch(url, options); const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Room request failed.'); return result; }
  async function save(action, values) { const data = new FormData(); data.set('action', action); data.set('csrf', root.dataset.csrf); Object.entries(values).forEach(([key,value]) => { if (value instanceof File) data.set(key, value); else if (value != null) data.set(key, String(value)); }); return request('../../../backend/api/rooms.php', { method: 'POST', body: data }); }
  function field(label, name, value = '', type = 'text') {
    const wrap = document.createElement('label'); wrap.textContent = label;
    const input = document.createElement(type === 'textarea' ? 'textarea' : 'input');
    if (type !== 'textarea') input.type = type;
    input.name = name; if (type === 'checkbox') input.checked = Boolean(value); else input.value = value ?? '';
    input.className = 'form-control'; wrap.append(input); fields.append(wrap); return input;
  }
  function begin(title, submit) {
    dialog.dataset.mode = '';
    document.getElementById('room-db-title').textContent = title; document.getElementById('room-db-error').textContent = ''; fields.replaceChildren();
    form.onsubmit = async event => { event.preventDefault(); const submitButton = form.querySelector('[type="submit"]'); submitButton.disabled = true; try { const message = await submit(); dialog.close(); await load(); status.textContent = message.message; } catch (error) { document.getElementById('room-db-error').textContent = error.message; } finally { submitButton.disabled = false; } };
  }
  function editRoom(room) {
    begin(room ? 'Edit Room' : 'Create Room', () => {
      if (!form.elements.room_type_id.value) throw new Error('Please select a room type.');
      const photo = form.elements.photo.files[0];
      if (photo && (!['image/jpeg', 'image/png', 'image/webp'].includes(photo.type) || !photo.size || photo.size > 5 * 1024 * 1024)) throw new Error('Choose a JPEG, PNG, or WebP image up to 5 MB.');
      return save(room ? 'update' : 'create', { room_id: room?.room_id || '', room_number: form.elements.room_number.value, room_type_id: form.elements.room_type_id.value, photo, is_featured: form.elements.is_featured.checked });
    });
    dialog.dataset.mode = 'room';
    field('Room Number', 'room_number', room?.room_number || '').required = true;
    const label = document.createElement('label'); label.textContent = 'Room Type'; const select = document.createElement('select'); select.name = 'room_type_id'; select.className = 'form-control';
    types.filter(type => type.is_active || String(type.room_type_id) === String(room?.room_type_id)).forEach(type => { const option = document.createElement('option'); option.value = type.room_type_id; option.textContent = `${type.type_name}${type.is_active ? '' : ' (inactive)'}`; option.selected = String(type.room_type_id) === String(room?.room_type_id); select.append(option); }); select.required = true; label.append(select); fields.append(label);
    const dropdown = document.createElement('div'); dropdown.className = 'room-filter-dropdown room-edit-dropdown';
    const trigger = document.createElement('button'); trigger.type = 'button'; trigger.className = 'room-filter-trigger'; trigger.setAttribute('aria-label', 'Room Type'); trigger.setAttribute('aria-haspopup', 'listbox'); trigger.setAttribute('aria-expanded', 'false');
    const selected = document.createElement('span'), arrow = document.createElement('span'); arrow.className = 'room-filter-chevron'; arrow.setAttribute('aria-hidden', 'true'); trigger.append(selected, arrow);
    const menu = document.createElement('div'); menu.className = 'room-filter-menu'; menu.setAttribute('role', 'listbox'); menu.hidden = true; dropdown.append(trigger, menu); select.after(dropdown); select.hidden = true; select.required = false;
    const closeMenu = () => { menu.hidden = true; trigger.setAttribute('aria-expanded', 'false'); };
    const renderMenu = () => { selected.textContent = select.selectedOptions[0]?.textContent || 'Select Room Type'; menu.replaceChildren(); [...select.options].forEach(option => { const item = document.createElement('button'); item.type = 'button'; item.setAttribute('role', 'option'); item.setAttribute('aria-selected', String(option.selected)); item.textContent = option.textContent; item.addEventListener('click', () => { select.value = option.value; renderMenu(); closeMenu(); trigger.focus(); }); menu.append(item); }); };
    trigger.addEventListener('click', () => { const opening = menu.hidden; if (opening) { renderMenu(); menu.hidden = false; trigger.setAttribute('aria-expanded', 'true'); } else closeMenu(); });
    dropdown.addEventListener('keydown', event => { if (event.key === 'Escape' && !menu.hidden) { event.preventDefault(); event.stopPropagation(); closeMenu(); trigger.focus(); } if (['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); if (menu.hidden) { renderMenu(); menu.hidden = false; trigger.setAttribute('aria-expanded', 'true'); } const items = [...menu.querySelectorAll('button')], current = items.indexOf(document.activeElement); if (items.length) items[(current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus(); } });
    renderMenu();
    const photoLabel = document.createElement('label'); photoLabel.className = 'room-photo-upload'; photoLabel.append(document.createTextNode('Room Photo'));
    const photo = document.createElement('input'); photo.type = 'file'; photo.name = 'photo'; photo.accept = 'image/jpeg,image/png,image/webp'; photo.className = 'form-control'; photoLabel.append(photo);
    const hint = document.createElement('small'); hint.textContent = room ? 'Optional · A new image becomes the cover photo. JPEG, PNG, or WebP, up to 5 MB.' : 'JPEG, PNG, or WebP, up to 5 MB.'; photoLabel.append(hint); fields.append(photoLabel);
    const featureLabel = document.createElement('label'); featureLabel.className = 'room-feature-control';
    const featured = document.createElement('input'); featured.type = 'checkbox'; featured.name = 'is_featured'; featured.checked = Boolean(room?.is_featured);
    const featureText = document.createElement('span'), featureTitle = document.createElement('strong'), featureHint = document.createElement('small'); featureTitle.textContent = 'Featured'; featureHint.textContent = 'Show this active room in Featured Rooms. Up to five rooms can be featured.'; featureText.append(featureTitle, featureHint); featureLabel.append(featured, featureText); fields.append(featureLabel);
    dialog.showModal();
  }
  function editType(type) {
    const names = ['type_name','description','base_occupancy','max_occupancy','rate_1_2_nights','rate_3plus_nights','rate_10hr_promo'];
    begin('Edit Room Type', () => { const data = { room_type_id: type.room_type_id }; names.forEach(name => { data[name] = form.elements[name].value; }); return save('type', data); });
    dialog.dataset.mode = 'type';
    [['Type Name','type_name','text'],['Description','description','textarea'],['Base Occupancy','base_occupancy','number'],['Maximum Occupancy','max_occupancy','number'],['1–2 Night Rate','rate_1_2_nights','number'],['3+ Night Rate','rate_3plus_nights','number'],['10-Hour Rate','rate_10hr_promo','number']].forEach(([label,name,kind]) => {
      const headings = { type_name: 'Room Information', base_occupancy: 'Guest Capacity', rate_1_2_nights: 'Stay Rates' };
      if (headings[name]) { const heading = document.createElement('h3'); heading.className = 'room-db-section-title'; heading.textContent = headings[name]; fields.append(heading); }
      const input = field(label,name,type[name],kind);
      if (kind === 'number') { input.min = name.includes('occupancy') ? '1' : '0'; input.step = name.includes('occupancy') ? '1' : '0.01'; }
      if (name !== 'description') input.required = true;
    });
    dialog.showModal();
  }
  function clean(room) {
    begin(`Complete cleaning: Room ${room.room_number}`, () => save('clean', { room_id: room.room_id, room_cleaned: form.elements.room_cleaned.checked, linens_changed: form.elements.linens_changed.checked, amenities_checked: form.elements.amenities_checked.checked }));
    [['Room cleaned','room_cleaned'],['Linens changed','linens_changed'],['Amenities checked','amenities_checked']].forEach(([label,name]) => { field(label,name,false,'checkbox').required = true; }); dialog.showModal();
  }
  function changeStatus(room, next) {
    begin(`Update Room ${room.room_number}`, () => save('status', { room_id: room.room_id, status: next, reason: form.elements.reason.value }));
    const transition = document.createElement('div'); transition.className = 'room-current-state';
    const current = document.createElement('span'); current.textContent = `Current: ${room.status}`;
    const target = document.createElement('span'); target.className = `room-status ${next.toLowerCase().replaceAll(' ', '-')}`; target.textContent = next;
    transition.append(current, target); fields.append(transition);
    const reason = field(next === 'Out of Service' ? 'Reason' : 'Reason (optional)', 'reason', '', 'textarea');
    reason.maxLength = 1000; reason.required = next === 'Out of Service';
    form.querySelector('[type="submit"]').textContent = 'Update status'; dialog.showModal();
  }
  async function hasAffectedReservations(room, target) {
    const result = await request(`../../../backend/api/rooms.php?action=affected&room_id=${encodeURIComponent(room.room_id)}`);
    if (!result.reservations.length) return false;
    begin('Affected Reservations', async () => ({ message: '' }));
    dialog.dataset.mode = 'affected';
    form.querySelector('[type="submit"]').hidden = true;
    const intro = document.createElement('p'); intro.className = 'room-affected-intro'; intro.textContent = `Resolve these reservations before marking Room ${room.room_number} ${target}.`;
    const list = document.createElement('div'); list.className = 'room-affected-list';
    result.reservations.forEach(booking => {
      const card = document.createElement('article');
      const header = document.createElement('div'); header.className = 'room-affected-heading';
      const reference = document.createElement('strong'); reference.textContent = booking.booking_reference;
      const state = document.createElement('span'); state.className = 'room-affected-state'; state.textContent = booking.status;
      header.append(reference, state);
      const guest = document.createElement('p'); guest.textContent = booking.guest_name;
      const dates = document.createElement('small');
      const format = value => new Date(value).toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' });
      dates.textContent = `${format(booking.scheduled_start)} – ${format(booking.scheduled_end)}`;
      const link = document.createElement('a'); link.href = `reservations-billing.php?reservation_id=${encodeURIComponent(booking.reservation_id)}&room_issue=1`; link.textContent = 'View Reservation';
      card.append(header, guest, dates, link); list.append(card);
    });
    fields.append(intro, list); dialog.showModal(); return true;
  }
  async function history(room) {
    begin(`Room ${room.room_number} History`, async () => ({ message: '' })); dialog.dataset.mode = 'history'; form.querySelector('[type="submit"]').hidden = true;
    try {
      const result = await request(`../../../backend/api/rooms.php?action=history&room_id=${encodeURIComponent(room.room_id)}`);
      const timeline = document.createElement('div'); timeline.className = 'room-history';
      result.history.forEach(item => {
        const entry = document.createElement('article');
        const date = document.createElement('div'); date.className = 'room-history-date'; date.textContent = new Date(item.changed_at).toLocaleString('en-PH', { timeZone:'Asia/Manila', dateStyle:'medium', timeStyle:'short' });
        const transition = document.createElement('div'); transition.className = 'room-history-transition';
        [item.old_status || 'New', item.new_status].forEach((value, index) => {
          if (index) { const arrow = document.createElement('span'); arrow.setAttribute('aria-label', 'changed to'); arrow.textContent = '→'; transition.append(arrow); }
          const badge = document.createElement('span'); badge.className = `room-status ${value.toLowerCase().replaceAll(' ', '-')}`; badge.textContent = value; transition.append(badge);
        });
        entry.append(date, transition);
        if (item.reason) { const reason = document.createElement('p'); reason.textContent = item.reason; entry.append(reason); }
        if (item.changed_by_name) { const actor = document.createElement('small'); actor.textContent = `Updated by ${item.changed_by_name}`; entry.append(actor); }
        timeline.append(entry);
      });
      if (!result.history.length) { const message = document.createElement('p'); message.className = 'room-help'; message.textContent = 'No status history yet.'; timeline.append(message); }
      fields.append(timeline);
    }
    catch (error) { fields.textContent = error.message; } dialog.showModal();
  }
  function showRoomActions(room) {
    document.getElementById('room-actions-title').textContent = `Room ${room.room_number}`;
    const current = document.getElementById('room-actions-status');
    current.className = `room-status ${room.is_active ? room.status.toLowerCase().replaceAll(' ', '-') : 'inactive'}`;
    current.textContent = room.is_active ? room.status : 'Inactive';
    const actions = document.getElementById('room-actions-list'); actions.replaceChildren();
    const message = document.getElementById('room-actions-message'); message.textContent = '';
    const add = (label, action) => actions.append(button(label, () => { actionsDialog.close(); action(); }));
    if (room.is_active) {
      if (canManage) add('Edit Room Details', () => editRoom(room));
      if (room.status === 'For Cleaning') add('Complete Cleaning', () => clean(room));
      for (const next of ['Available', 'For Cleaning', 'Out of Service']) {
        if (next === room.status || (room.status === 'For Cleaning' && next === 'Available')) continue;
        add(`Mark as ${next}`, async () => {
          try { if (next !== 'Out of Service' || !await hasAffectedReservations(room, 'Out of Service')) changeStatus(room, next); }
          catch (error) { status.textContent = error.message || 'Could not check reservations.'; }
        });
      }
    }
    add('View History', () => history(room));
    if (canManage) {
      const nextActive = !room.is_active;
      const change = button(nextActive ? 'Mark as Active' : 'Mark as Inactive', async () => {
        try { if (!nextActive && await hasAffectedReservations(room, 'Inactive')) { actionsDialog.close(); return; } }
        catch (error) { message.textContent = error.message || 'Could not check reservations.'; return; }
        const approved = await window.AdminUX.confirm(nextActive ? `Make Room ${room.room_number} active again?` : `Mark Room ${room.room_number} as inactive? It will no longer be offered for new bookings.`, nextActive ? 'Mark as Active' : 'Mark as Inactive');
        if (!approved) return;
        change.disabled = true; message.textContent = '';
        try {
          const result = await save('set_active', { room_id: room.room_id, is_active: nextActive });
          actionsDialog.close(); await load(); status.textContent = result.message;
        } catch (error) { message.textContent = error.message || 'Could not update the room.'; }
        finally { change.disabled = false; }
      });
      change.classList.add(nextActive ? 'room-action-activate' : 'room-action-inactivate'); actions.append(change);
    }
    actionsDialog.showModal();
  }
  async function load() {
    status.textContent = 'Loading rooms…';
    try {
      const data = await request('../../../backend/api/rooms.php'); types = data.types; canManage = data.can_manage; list.replaceChildren(); inactiveList.replaceChildren(); typesList.replaceChildren();
      document.getElementById('rooms-db-create').hidden = !canManage; document.getElementById('room-types-section').hidden = !canManage;
      const typeValue = filters.elements.type.value;
      filters.elements.type.querySelectorAll('option:not(:first-child)').forEach(option => option.remove());
      ['Standard Room', 'Standard Deluxe', 'Garden Suite'].forEach(name => { if (types.some(type => type.type_name === name)) { const option = document.createElement('option'); option.value = name; option.textContent = name; filters.elements.type.append(option); } });
      filters.elements.type.value = typeValue;
      if (filters.elements.type.selectedIndex < 0) filters.elements.type.value = '';
      filterDropdowns.forEach(dropdown => dropdown.render());
      const excludedRoomNumbers = new Set(['301', '302', '303', '405']);
      data.rooms.filter(room => !excludedRoomNumbers.has(String(room.room_number).trim())).sort((a, b) => {
        const left = propertyRooms.indexOf(String(a.room_number)), right = propertyRooms.indexOf(String(b.room_number));
        return (left < 0 ? propertyRooms.length : left) - (right < 0 ? propertyRooms.length : right) || String(a.room_number).localeCompare(String(b.room_number), undefined, { numeric: true });
      }).forEach(room => {
        const card = document.createElement('article'); card.className = 'operations-room-card';
        card.dataset.search = `${room.room_number} ${room.type_name}`.toLowerCase(); card.dataset.status = room.status; card.dataset.type = room.type_name;
        const cover = document.createElement('div'); cover.className = 'room-card-cover';
        const fallback = `../../assets/img/rooms/${roomImages[room.type_name] || 'imgImageStandardQueen.png'}`;
        const img = document.createElement('img'); img.alt = room.photos?.length ? `${room.type_name} in Room ${room.room_number}` : `Representative ${room.type_name} photo`; img.loading = 'lazy';
        img.addEventListener('error', () => { if (img.dataset.fallback) return; img.dataset.fallback = 'true'; img.alt = `Representative ${room.type_name} photo`; img.src = fallback; });
        img.src = room.photos?.[0] || fallback; cover.append(img);
        const badges = document.createElement('div'); badges.className = 'room-cover-badges';
        const typePill = document.createElement('span'); typePill.className = 'room-card-type'; typePill.textContent = room.type_name;
        const badge = document.createElement('span'); badge.className = `room-status ${room.is_active ? room.status.toLowerCase().replaceAll(' ', '-') : 'inactive'}`; badge.textContent = room.is_active ? room.status : 'Inactive';
        badges.append(typePill, badge); cover.append(badges); card.append(cover);
        const body = document.createElement('div'); body.className = 'room-card-body'; const title = document.createElement('div'); title.className = 'room-card-title';
        const heading = document.createElement('h2'); heading.textContent = `Room ${room.room_number}`;
        const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'room-card-edit'; edit.setAttribute('aria-label', `Manage Room ${room.room_number}`);
        edit.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"></path></svg><span>Edit</span>';
        edit.addEventListener('click', () => showRoomActions(room)); title.append(heading, edit); body.append(title);
        const type = types.find(item => String(item.room_type_id) === String(room.room_type_id));
        const descriptionText = room.description || type?.description;
        if (descriptionText) { const description = document.createElement('p'); description.className = 'room-admin-description'; description.textContent = descriptionText; body.append(description); }
        if (type) {
          const rate = document.createElement('div'); rate.className = 'room-card-rate'; const amount = document.createElement('strong'); amount.textContent = money(type.rate_1_2_nights); const label = document.createElement('span'); label.textContent = '/ night'; rate.append(amount, label); body.append(rate);
          const promos = document.createElement('div'); promos.className = 'room-admin-promos';
          [['3+ Nights', type.rate_3plus_nights], ['10-Hour Promo', type.rate_10hr_promo]].forEach(([labelText, price]) => { const row = document.createElement('div'), label = document.createElement('span'), amount = document.createElement('strong'); label.textContent = labelText; amount.textContent = money(price); row.append(label, amount); promos.append(row); });
          body.append(promos);
        }
        card.append(body); const col = document.createElement('div'); col.className = 'col'; col.append(card); (room.is_active ? list : inactiveList).append(col);
      });
      ['Standard Room', 'Standard Deluxe', 'Garden Suite'].map(name => types.find(type => type.type_name === name)).filter(Boolean).forEach(type => {
        const col = document.createElement('div'); col.className = 'col';
        const card = document.createElement('article'); card.className = 'room-type-card';
        const cover = document.createElement('div'); cover.className = 'room-type-cover';
        const image = document.createElement('img'); image.loading = 'lazy'; image.alt = `Representative ${type.type_name} photo`;
        const fallback = `../../assets/img/rooms/${roomImages[type.type_name] || 'imgImageStandardQueen.png'}`;
        const sampleRoom = data.rooms.find(room => room.is_active && room.type_name === type.type_name && propertyRooms.includes(String(room.room_number)) && room.photos?.length);
        image.addEventListener('error', () => { if (image.dataset.fallback) return; image.dataset.fallback = 'true'; image.src = fallback; });
        image.src = sampleRoom?.photos[0] || fallback; cover.append(image);
        const state = document.createElement('span'); state.className = `room-type-status${type.is_active ? '' : ' is-inactive'}`; state.textContent = type.is_active ? 'Active' : 'Inactive'; cover.append(state); card.append(cover);
        const body = document.createElement('div'); body.className = 'room-type-body';
        const head = document.createElement('div'); head.className = 'room-type-heading';
        const name = document.createElement('h3'); name.textContent = type.type_name;
        head.append(name);
        const occupancy = document.createElement('p'); occupancy.className = 'room-type-occupancy'; occupancy.textContent = `${type.base_occupancy}–${type.max_occupancy} Guests`;
        const rateHeading = document.createElement('h4'); rateHeading.className = 'room-type-rates-title'; rateHeading.textContent = 'Stay Rates';
        const rates = document.createElement('dl'); rates.className = 'room-type-rates';
        [['1–2 Nights', type.rate_1_2_nights], ['3+ Nights', type.rate_3plus_nights], ['10-Hour Promo', type.rate_10hr_promo]].forEach(([label, value]) => { const line = document.createElement('div'); const term = document.createElement('dt'); term.textContent = label; const amount = document.createElement('dd'); amount.textContent = money(value); line.append(term, amount); rates.append(line); });
        const edit = button('Edit Type & Rates', () => editType(type)); edit.classList.add('room-type-edit');
        body.append(head, occupancy, rateHeading, rates, edit); card.append(body); col.append(card); typesList.append(col);
      });
      filterRooms(); status.textContent = '';
    } catch (error) { status.textContent = error.message || 'Unable to load rooms.'; }
  }
  dialog.addEventListener('close', () => { const submit = form.querySelector('[type="submit"]'); submit.hidden = false; submit.textContent = 'Save'; });
  dialog.addEventListener('click', event => { if (!event.target.closest('.room-edit-dropdown')) dialog.querySelectorAll('.room-edit-dropdown').forEach(dropdown => { dropdown.querySelector('.room-filter-menu').hidden = true; dropdown.querySelector('.room-filter-trigger').setAttribute('aria-expanded', 'false'); }); });
  function filterRooms() {
    const search = filters.elements.search.value.trim().toLowerCase(); let count = 0;
    list.querySelectorAll('.operations-room-card').forEach(card => { const hidden = Boolean((search && !card.dataset.search.includes(search)) || (filters.elements.status.value && filters.elements.status.value !== card.dataset.status) || (filters.elements.type.value && filters.elements.type.value !== card.dataset.type)); card.parentElement.hidden = hidden; if (!hidden) count++; });
    empty.hidden = count > 0;
    let inactiveCount = 0;
    inactiveList.querySelectorAll('.operations-room-card').forEach(card => { const hidden = Boolean((search && !card.dataset.search.includes(search)) || (filters.elements.type.value && filters.elements.type.value !== card.dataset.type)); card.parentElement.hidden = hidden; if (!hidden) inactiveCount++; });
    document.getElementById('rooms-inactive-empty').hidden = inactiveCount > 0;
  }
  filters.addEventListener('input', filterRooms); filters.addEventListener('change', filterRooms); filters.addEventListener('submit', event => event.preventDefault()); filters.addEventListener('reset', () => setTimeout(() => { filterDropdowns.forEach(dropdown => { dropdown.close(); dropdown.render(); }); filterRooms(); }));
  document.getElementById('room-empty-reset').addEventListener('click', () => filters.reset());
  document.getElementById('room-db-close').addEventListener('click', () => dialog.close());
  document.getElementById('room-actions-close').addEventListener('click', () => actionsDialog.close());
  document.getElementById('rooms-db-create').addEventListener('click', () => editRoom(null));
  document.getElementById('rooms-db-refresh').addEventListener('click', load);
  load();
})();
