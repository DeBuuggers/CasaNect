(() => {
  const root = document.getElementById('guests-database');
  const rows = document.getElementById('guests-rows');
  const status = document.getElementById('guests-status');
  const search = document.getElementById('guests-search');
  const empty = document.getElementById('guest-live-empty');
  const table = document.getElementById('guest-table-container');
  search.elements.search.value = new URLSearchParams(location.search).get('search') || '';
  const dialog = document.getElementById('guest-history-dialog');
  const editDialog = document.getElementById('guest-edit-dialog');
  const editForm = document.getElementById('guest-edit-form');
  const editError = document.getElementById('guest-edit-error');
  let editingGuestId = null;
  const flagDialog = document.getElementById('guest-flag-dialog');
  const flagForm = document.getElementById('guest-flag-form');
  const flagError = document.getElementById('guest-flag-error');
  let flagGuest = null;
  async function request(url, options) {
    const response = await fetch(url, options);
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Unable to load guest records.');
    return result;
  }
  async function mutate(action, guestId, extra = {}) {
    const body = new URLSearchParams({ action, guest_id: guestId, csrf: root.dataset.csrf, ...extra });
    return request('../../../backend/api/guests.php', { method: 'POST', body });
  }
  function editGuest(guest) {
    editingGuestId = guest.guest_id;
    editForm.reset(); editError.textContent = ''; editError.hidden = true;
    ['first_name', 'last_name', 'email', 'phone', 'barangay', 'municipality'].forEach(name => { editForm.elements[name].value = guest[name] || ''; });
    editDialog.showModal();
  }
  editForm.elements.phone.addEventListener('input', event => { event.target.value = event.target.value.replace(/\D/g, '').slice(0, 11); });
  editForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!editForm.reportValidity()) return;
    const submit = editForm.querySelector('[type="submit"]'); submit.disabled = true; editError.hidden = true;
    try {
      const data = Object.fromEntries(new FormData(editForm));
      const result = await mutate('update_contact', editingGuestId, data);
      editDialog.close(); await load(); status.textContent = result.message;
    } catch (error) { editError.textContent = error.message || 'Could not save guest information.'; editError.hidden = false; }
    finally { submit.disabled = false; }
  });
  document.getElementById('guest-edit-close').addEventListener('click', () => editDialog.close());
  document.getElementById('guest-edit-cancel').addEventListener('click', () => editDialog.close());
  function openFlag(guest) {
    flagGuest = guest; flagForm.reset(); flagError.textContent = ''; flagError.hidden = true;
    const removing = Boolean(guest.is_flagged);
    document.getElementById('guest-flag-title').textContent = removing ? 'Remove Guest Flag' : 'Flag Guest';
    document.getElementById('guest-flag-description').textContent = removing ? 'Remove the flag from this guest record.' : 'Add a note for staff to review when managing this guest’s reservation.';
    document.getElementById('guest-flag-name').textContent = `${guest.first_name} ${guest.last_name}`;
    document.getElementById('guest-flag-reason-label').hidden = removing;
    flagForm.elements.reason.required = !removing;
    document.getElementById('guest-flag-submit').textContent = removing ? 'Remove Flag' : 'Flag Guest';
    flagDialog.showModal();
  }
  flagForm.addEventListener('submit', async event => {
    event.preventDefault();
    const reason = flagForm.elements.reason.value.trim();
    if (!flagGuest.is_flagged && !reason) { flagError.textContent = 'Please enter a reason for the flag.'; flagError.hidden = false; return; }
    const submit = document.getElementById('guest-flag-submit'); submit.disabled = true; flagError.hidden = true;
    try {
      const result = await mutate('flag', flagGuest.guest_id, { is_flagged: String(!flagGuest.is_flagged), reason });
      flagDialog.close(); await load(); status.textContent = result.message;
    } catch (error) { flagError.textContent = error.message || 'Could not update the flag.'; flagError.hidden = false; }
    finally { submit.disabled = false; }
  });
  document.getElementById('guest-flag-close').addEventListener('click', () => flagDialog.close());
  document.getElementById('guest-flag-cancel').addEventListener('click', () => flagDialog.close());
  async function history(guest) {
    const content = document.getElementById('guest-history-content');
    document.getElementById('guest-history-name').textContent = `${guest.first_name} ${guest.last_name}`;
    content.textContent = 'Loading…'; dialog.showModal();
    try {
      const result = await request(`../../../backend/api/guests.php?action=history&guest_id=${encodeURIComponent(guest.guest_id)}`);
      content.replaceChildren();
      if (!result.history.length) { content.textContent = 'No bookings found.'; return; }
      result.history.forEach(item => {
        const card = document.createElement('article');
        const header = document.createElement('header');
        const title = document.createElement('h3'); title.textContent = item.booking_reference;
        const badge = document.createElement('span'); badge.className = `guest-pill ${String(item.status || '').toLowerCase().replaceAll(' ', '-')}`; badge.textContent = item.display_status;
        header.append(title, badge);
        const stay = document.createElement('p'); stay.className = 'guest-stay-window'; stay.textContent = `Room ${item.room_number} · ${new Date(item.scheduled_start).toLocaleDateString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium' })}`;
        card.append(header, stay); content.append(card);
      });
    } catch (error) { content.textContent = error.message; }
  }
  async function load() {
    status.textContent = 'Loading guests…';
    const query = new URLSearchParams({ action: 'list', all: 'true', search: search.elements.search.value.trim(), include_archived: String(search.elements.include_archived.checked) });
    try {
      const result = await request(`../../../backend/api/guests.php?${query}`);
      rows.replaceChildren();
      const visible = result.guests.filter(guest => !search.elements.flagged_only.checked || guest.is_flagged);
      const kpis = document.getElementById('guest-live-kpis'); kpis.replaceChildren();
      [['Guests Found', visible.length], ['Active', visible.filter(guest => !guest.is_archived).length], ['Flagged', visible.filter(guest => guest.is_flagged).length], ['Archived', visible.filter(guest => guest.is_archived).length]].forEach(([label, value]) => {
        const percentage = visible.length ? Math.round(value / visible.length * 100) : 0;
        const col = document.createElement('div'); col.className = 'col';
        const card = document.createElement('article'); card.className = 'guest-kpi';
        const info = document.createElement('div'); info.className = 'guest-kpi-info';
        const title = document.createElement('span'); title.textContent = label;
        const note = document.createElement('small'); note.textContent = `${percentage}% of current results`;
        const ring = document.createElement('div'); ring.className = 'guest-kpi-ring'; ring.style.setProperty('--ring-progress', `${percentage}%`);
        const number = document.createElement('strong'); number.textContent = value;
        info.append(title, note); ring.append(number); card.append(info, ring); col.append(card); kpis.append(col);
      });
      visible.forEach(guest => {
        const row = document.createElement('tr');
        const personCell = document.createElement('td'), person = document.createElement('div'); person.className = 'guest-person';
        const avatar = document.createElement('span'); avatar.className = 'guest-avatar'; avatar.setAttribute('aria-hidden', 'true'); avatar.textContent = `${guest.first_name?.[0] || ''}${guest.last_name?.[0] || ''}`.toUpperCase();
        const name = document.createElement('strong'); name.textContent = `${guest.first_name} ${guest.last_name}`; person.append(avatar, name); personCell.append(person); row.append(personCell);
        const contactCell = document.createElement('td'); contactCell.className = 'guest-contact';
        const email = document.createElement('strong'); email.textContent = guest.email || 'No Email';
        const phone = document.createElement('span'); phone.textContent = guest.phone || 'No phone'; contactCell.append(email, phone); row.append(contactCell);
        const bookings = document.createElement('td'), bookingCount = document.createElement('span'); bookingCount.className = 'guest-booking-count'; bookingCount.textContent = String(guest.booking_count); bookings.append(bookingCount); row.append(bookings);
        const flagCell = document.createElement('td'), flagBadge = document.createElement('span'); flagBadge.className = `guest-pill${guest.is_flagged ? ' caution' : ''}`; flagBadge.textContent = guest.is_flagged ? 'Flagged' : 'None'; flagCell.append(flagBadge);
        if (guest.is_flagged && guest.flag_reason) { const reason = document.createElement('small'); reason.className = 'guest-muted'; reason.textContent = guest.flag_reason; flagCell.append(reason); } row.append(flagCell);
        const stateCell = document.createElement('td'), state = document.createElement('span'); state.className = `guest-pill ${guest.is_archived ? 'archived' : 'eligible'}`; state.textContent = guest.is_archived ? 'Archived' : 'Active'; stateCell.append(state); row.append(stateCell);
        const address = [guest.barangay, guest.municipality].filter(Boolean).join(', ');
        const location = document.createElement('small'); location.className = 'd-block text-muted'; location.textContent = address || 'No Location'; contactCell.append(location);
        const actionsCell = document.createElement('td'), actions = document.createElement('div'); actions.className = 'guest-row-actions';
        const historyButton = document.createElement('button'); historyButton.type = 'button'; historyButton.className = 'guest-button secondary guest-action-info'; historyButton.textContent = 'History'; historyButton.addEventListener('click', () => history(guest)); actions.append(historyButton);
        if (!guest.is_archived) {
          const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'guest-button secondary guest-action-edit'; edit.textContent = 'Edit'; edit.addEventListener('click', () => editGuest(guest)); actions.append(edit);
          const flag = document.createElement('button'); flag.type = 'button'; flag.className = `guest-button secondary ${guest.is_flagged ? 'guest-action-positive' : 'guest-action-attention'}`; flag.textContent = guest.is_flagged ? 'Remove Flag' : 'Flag';
          flag.addEventListener('click', () => openFlag(guest)); actions.append(flag);
          if (result.can_archive) {
            const archive = document.createElement('button'); archive.type = 'button'; archive.className = 'guest-button secondary guest-action-danger'; archive.textContent = 'Archive';
            archive.addEventListener('click', async () => {
              if (!confirm('Archive this guest? The linked guest account will be deactivated.')) return;
              archive.disabled = true;
              try { const response = await mutate('archive', guest.guest_id); await load(); status.textContent = response.message; }
              catch (error) { status.textContent = error.message; archive.disabled = false; }
            }); actions.append(archive);
          }
        }
        actionsCell.append(actions); row.append(actionsCell); rows.append(row);
      });
      table.hidden = !visible.length; empty.hidden = Boolean(visible.length);
      status.textContent = '';
    } catch (error) { status.textContent = error.message || 'Unable to load guests.'; }
  }
  search.addEventListener('submit', event => { event.preventDefault(); load(); });
  search.elements.include_archived.addEventListener('change', load);
  search.elements.flagged_only.addEventListener('change', load);
  document.getElementById('guest-clear-filters').addEventListener('click', () => { search.reset(); load(); });
  document.getElementById('guest-history-close').addEventListener('click', () => dialog.close());
  load();
})();
