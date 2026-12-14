(() => {
  const root = document.getElementById('rooms-database'), status = document.getElementById('rooms-db-status');
  const list = document.getElementById('rooms-db-list'), typesList = document.getElementById('room-types-list');
  const dialog = document.getElementById('room-db-dialog'), form = document.getElementById('room-db-form'), fields = document.getElementById('room-db-fields');
  const filters = document.getElementById('room-live-filters');
  const empty = document.getElementById('room-live-empty');
  const money = value => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(value));
  filters.elements.search.value = new URLSearchParams(location.search).get('search') || '';
  const roomImages = { 'Standard Room': 'imgImageStandardQueen.png', 'Standard Deluxe': 'imgImageDeluxeTwin.png', 'Garden Suite': 'imgImageEskenitaSuite.png' };
  let types = [], canManage = false;
  const button = (label, action) => { const node = document.createElement('button'); node.type = 'button'; node.className = 'room-button secondary'; node.textContent = label; node.addEventListener('click', action); return node; };
  async function request(url, options) { const response = await fetch(url, options); const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Room request failed.'); return result; }
  async function save(action, values) { const data = new FormData(); data.set('action', action); data.set('csrf', root.dataset.csrf); Object.entries(values).forEach(([key,value]) => data.set(key, String(value))); return request('../../../backend/api/rooms.php', { method: 'POST', body: data }); }
  function field(label, name, value = '', type = 'text') {
    const wrap = document.createElement('label'); wrap.textContent = label;
    const input = document.createElement(type === 'textarea' ? 'textarea' : 'input');
    if (type !== 'textarea') input.type = type;
    input.name = name; if (type === 'checkbox') input.checked = Boolean(value); else input.value = value ?? '';
    input.className = 'form-control'; wrap.append(input); fields.append(wrap); return input;
  }
  function begin(title, submit) {
    document.getElementById('room-db-title').textContent = title; document.getElementById('room-db-error').textContent = ''; fields.replaceChildren();
    form.onsubmit = async event => { event.preventDefault(); const submitButton = form.querySelector('[type="submit"]'); submitButton.disabled = true; try { const message = await submit(); dialog.close(); await load(); status.textContent = message.message; } catch (error) { document.getElementById('room-db-error').textContent = error.message; } finally { submitButton.disabled = false; } };
  }
  function editRoom(room) {
    begin(room ? 'Edit room' : 'Create room', () => save(room ? 'update' : 'create', { room_id: room?.room_id || '', room_number: form.elements.room_number.value, room_type_id: form.elements.room_type_id.value, description: form.elements.description.value, photos: form.elements.photos.value, is_featured: form.elements.is_featured.checked, is_active: form.elements.is_active?.checked ?? true }));
    field('Room number', 'room_number', room?.room_number || '').required = true;
    const label = document.createElement('label'); label.textContent = 'Room type'; const select = document.createElement('select'); select.name = 'room_type_id'; select.className = 'form-control';
    types.filter(type => type.is_active || String(type.room_type_id) === String(room?.room_type_id)).forEach(type => { const option = document.createElement('option'); option.value = type.room_type_id; option.textContent = `${type.type_name}${type.is_active ? '' : ' (inactive)'}`; option.selected = String(type.room_type_id) === String(room?.room_type_id); select.append(option); }); select.required = true; label.append(select); fields.append(label);
    field('Description', 'description', room?.description || '', 'textarea'); field('Photo paths, one per line', 'photos', (room?.photos || []).join('\n'), 'textarea');
    field('Prefer for homepage', 'is_featured', room?.is_featured || false, 'checkbox'); if (room) field('Active', 'is_active', room.is_active, 'checkbox');
    dialog.showModal();
  }
  function editType(type) {
    const names = ['type_name','description','base_occupancy','max_occupancy','rate_1_2_nights','rate_3plus_nights','rate_10hr_promo'];
    begin('Edit room type', () => { const data = { room_type_id: type.room_type_id, amenities: form.elements.amenities.value, is_active: form.elements.is_active.checked }; names.forEach(name => { data[name] = form.elements[name].value; }); return save('type', data); });
    [['Type name','type_name','text'],['Description','description','textarea'],['Base occupancy','base_occupancy','number'],['Maximum occupancy','max_occupancy','number'],['1–2 night rate','rate_1_2_nights','number'],['3+ night rate','rate_3plus_nights','number'],['10-hour rate','rate_10hr_promo','number']].forEach(([label,name,kind]) => { const input = field(label,name,type[name],kind); if (kind === 'number') { input.min = name.includes('occupancy') ? '1' : '0'; input.step = name.includes('occupancy') ? '1' : '0.01'; } if (name !== 'description') input.required = true; });
    field('Amenities, one per line','amenities',(type.amenities || []).join('\n'),'textarea'); field('Active','is_active',type.is_active,'checkbox'); dialog.showModal();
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
  async function history(room) {
    begin(`Room ${room.room_number} history`, async () => ({ message: '' })); form.querySelector('[type="submit"]').hidden = true;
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
  async function load() {
    status.textContent = 'Loading rooms…';
    try {
      const data = await request('../../../backend/api/rooms.php'); types = data.types; canManage = data.can_manage; const featuredIds = new Set(data.featured_room_ids.map(String)); list.replaceChildren(); typesList.replaceChildren();
      document.getElementById('rooms-db-create').hidden = !canManage; document.getElementById('room-types-section').hidden = !canManage;
      const typeValue = filters.elements.type.value;
      filters.elements.type.querySelectorAll('option:not(:first-child)').forEach(option => option.remove());
      types.forEach(type => { const option = document.createElement('option'); option.value = type.type_name; option.textContent = type.type_name; filters.elements.type.append(option); });
      filters.elements.type.value = typeValue;
      document.getElementById('room-summary').textContent = `${data.rooms.filter(room => room.is_active && room.status === 'Available').length} available · ${data.rooms.filter(room => room.is_active && room.status === 'Occupied').length} occupied · ${data.rooms.filter(room => room.is_active && room.status === 'For Cleaning').length} for cleaning`;
      data.rooms.forEach(room => {
        const card = document.createElement('article'); card.className = 'operations-room-card';
        const shownOnHome = featuredIds.has(String(room.room_id));
        card.dataset.search = `${room.room_number} ${room.type_name}`.toLowerCase(); card.dataset.status = room.status; card.dataset.type = room.type_name; card.dataset.featured = String(shownOnHome); card.dataset.active = String(room.is_active);
        const cover = document.createElement('div'); cover.className = 'room-card-cover';
        const fallback = `../../assets/img/rooms/${roomImages[room.type_name] || 'imgImageStandardQueen.png'}`;
        const img = document.createElement('img'); img.alt = room.photos?.length ? `${room.type_name} in Room ${room.room_number}` : `Representative ${room.type_name} photo`; img.loading = 'lazy';
        img.addEventListener('error', () => { if (img.dataset.fallback) return; img.dataset.fallback = 'true'; img.alt = `Representative ${room.type_name} photo`; img.src = fallback; });
        img.src = room.photos?.[0] || fallback; cover.append(img);
        const badges = document.createElement('div'); badges.className = 'room-cover-badges'; const badge = document.createElement('span'); badge.className = `room-status ${room.status.toLowerCase().replaceAll(' ', '-')}`; badge.textContent = room.is_active ? room.status : 'Inactive'; badges.append(badge); if (shownOnHome) { const featured = document.createElement('span'); featured.className = 'room-featured'; featured.textContent = 'Featured'; badges.append(featured); } cover.append(badges); card.append(cover);
        const body = document.createElement('div'); body.className = 'room-card-body'; const title = document.createElement('div'); title.className = 'room-card-title'; const heading = document.createElement('h2'); heading.textContent = `Room ${room.room_number}`; title.append(heading); body.append(title);
        const type = types.find(item => String(item.room_type_id) === String(room.room_type_id)); const name = document.createElement('p'); name.textContent = room.type_name; body.append(name);
        if (type) { const rate = document.createElement('div'); rate.className = 'room-card-rate'; const amount = document.createElement('strong'); amount.textContent = money(type.rate_1_2_nights); const label = document.createElement('span'); label.textContent = 'per night'; rate.append(amount, label); body.append(rate); }
        const context = document.createElement('div'); context.className = 'room-live-context';
        if (type?.description) { const description = document.createElement('p'); description.textContent = type.description; context.append(description); }
        if (room.description) { const detail = document.createElement('p'); detail.textContent = room.description; context.append(detail); }
        if (!type?.description && !room.description) context.textContent = room.is_active ? 'Active room' : 'Inactive room';
        body.append(context); card.append(body);
        const actions = document.createElement('div'); actions.className = 'room-card-footer'; actions.append(button('History', () => history(room)));
        if (room.status === 'For Cleaning') actions.append(button('Complete cleaning', () => clean(room)));
        for (const next of ['Available','For Cleaning','Out of Service']) {
          if (next === room.status || (room.status === 'For Cleaning' && next === 'Available')) continue;
          actions.append(button(next, () => changeStatus(room, next)));
        }
        if (canManage) actions.append(button('Edit', () => editRoom(room))); card.append(actions); const col = document.createElement('div'); col.className = 'col'; col.append(card); list.append(col);
      });
      types.forEach(type => {
        const col = document.createElement('div'); col.className = 'col';
        const card = document.createElement('article'); card.className = 'room-type-card';
        const head = document.createElement('div'); head.className = 'room-type-heading';
        const name = document.createElement('h3'); name.textContent = type.type_name;
        const state = document.createElement('span'); state.className = `room-type-status${type.is_active ? '' : ' is-inactive'}`; state.textContent = type.is_active ? 'Active' : 'Inactive'; head.append(name, state);
        const occupancy = document.createElement('p'); occupancy.className = 'room-type-occupancy'; occupancy.textContent = `${type.base_occupancy}–${type.max_occupancy} guests`;
        const rates = document.createElement('dl'); rates.className = 'room-type-rates';
        [['1–2 nights', type.rate_1_2_nights], ['3+ nights', type.rate_3plus_nights], ['10-hour promo', type.rate_10hr_promo]].forEach(([label, value]) => { const line = document.createElement('div'); const term = document.createElement('dt'); term.textContent = label; const amount = document.createElement('dd'); amount.textContent = money(value); line.append(term, amount); rates.append(line); });
        card.append(head, occupancy, rates, button('Edit type & rates', () => editType(type))); col.append(card); typesList.append(col);
      });
      filterRooms(); status.textContent = '';
    } catch (error) { status.textContent = error.message || 'Unable to load rooms.'; }
  }
  dialog.addEventListener('close', () => { const submit = form.querySelector('[type="submit"]'); submit.hidden = false; submit.textContent = 'Save'; });
  function filterRooms() {
    const search = filters.elements.search.value.trim().toLowerCase(); let count = 0;
    list.querySelectorAll('.operations-room-card').forEach(card => { const hidden = Boolean((!filters.elements.include_inactive.checked && card.dataset.active !== 'true') || (search && !card.dataset.search.includes(search)) || (filters.elements.status.value && filters.elements.status.value !== card.dataset.status) || (filters.elements.type.value && filters.elements.type.value !== card.dataset.type) || (filters.elements.featured.checked && card.dataset.featured !== 'true')); card.parentElement.hidden = hidden; if (!hidden) count++; });
    const countLabel = document.getElementById('room-live-count');
    countLabel.hidden = count === 0;
    countLabel.textContent = count ? `${count} ${count === 1 ? 'room' : 'rooms'} shown` : '';
    empty.hidden = count > 0;
  }
  filters.addEventListener('input', filterRooms); filters.addEventListener('change', filterRooms); filters.addEventListener('submit', event => event.preventDefault()); filters.addEventListener('reset', () => setTimeout(filterRooms));
  document.getElementById('room-find').addEventListener('click', () => filters.elements.search.focus());
  document.getElementById('room-empty-reset').addEventListener('click', () => filters.reset());
  document.getElementById('room-db-close').addEventListener('click', () => dialog.close());
  document.getElementById('rooms-db-create').addEventListener('click', () => editRoom(null));
  document.getElementById('rooms-db-refresh').addEventListener('click', load);
  load();
})();
