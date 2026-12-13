(() => {
  const root = document.getElementById('rooms-database'), status = document.getElementById('rooms-db-status');
  const list = document.getElementById('rooms-db-list'), typesList = document.getElementById('room-types-list');
  const dialog = document.getElementById('room-db-dialog'), form = document.getElementById('room-db-form'), fields = document.getElementById('room-db-fields');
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
    field('Featured', 'is_featured', room?.is_featured || false, 'checkbox'); if (room) field('Active', 'is_active', room.is_active, 'checkbox');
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
  async function history(room) {
    begin(`Room ${room.room_number} history`, async () => ({ message: '' })); form.querySelector('[type="submit"]').hidden = true;
    try { const result = await request(`../../../backend/api/rooms.php?action=history&room_id=${encodeURIComponent(room.room_id)}`); result.history.forEach(item => { const p = document.createElement('p'); p.textContent = `${new Date(item.changed_at).toLocaleString('en-PH', {timeZone:'Asia/Manila'})}: ${item.old_status || 'New'} → ${item.new_status}${item.reason ? ` · ${item.reason}` : ''}`; fields.append(p); }); if (!result.history.length) fields.textContent = 'No status history.'; }
    catch (error) { fields.textContent = error.message; } dialog.showModal();
  }
  async function load() {
    status.textContent = 'Loading rooms…';
    try {
      const data = await request('../../../backend/api/rooms.php'); types = data.types; canManage = data.can_manage; list.replaceChildren(); typesList.replaceChildren();
      document.getElementById('rooms-db-create').hidden = !canManage; document.getElementById('room-types-section').hidden = !canManage;
      data.rooms.forEach(room => {
        const card = document.createElement('article'); card.className = 'room-filter-card';
        const title = document.createElement('h3'); title.textContent = `Room ${room.room_number} · ${room.type_name}`; const state = document.createElement('p'); state.textContent = `${room.status} · ${room.is_active ? 'Active' : 'Inactive'}`; card.append(title,state);
        card.append(button('History', () => history(room)));
        if (room.status === 'For Cleaning') card.append(button('Complete cleaning', () => clean(room)));
        for (const next of ['Available','For Cleaning','Out of Service']) {
          if (next === room.status || (room.status === 'For Cleaning' && next === 'Available')) continue;
          card.append(button(next, async () => { const reason = prompt(`Reason for changing Room ${room.room_number} to ${next}:`, ''); if (reason === null) return; try { const result = await save('status', { room_id: room.room_id, status: next, reason }); await load(); status.textContent = result.message; } catch (error) { status.textContent = error.message; } }));
        }
        if (canManage) card.append(button('Edit', () => editRoom(room))); list.append(card);
      });
      types.forEach(type => { const row = document.createElement('p'); row.textContent = `${type.type_name} (${type.is_active ? 'Active' : 'Inactive'}) · ${type.base_occupancy}–${type.max_occupancy} guests · ₱${type.rate_1_2_nights} / ₱${type.rate_3plus_nights} / ₱${type.rate_10hr_promo} `; row.append(button('Edit rates', () => editType(type))); typesList.append(row); });
      status.textContent = `${data.rooms.length} rooms`;
    } catch (error) { status.textContent = error.message || 'Unable to load rooms.'; }
  }
  dialog.addEventListener('close', () => { form.querySelector('[type="submit"]').hidden = false; });
  document.getElementById('room-db-close').addEventListener('click', () => dialog.close());
  document.getElementById('rooms-db-create').addEventListener('click', () => editRoom(null));
  document.getElementById('rooms-db-refresh').addEventListener('click', load);
  load();
})();
