(() => {
  const root = document.getElementById('guests-database');
  const rows = document.getElementById('guests-rows');
  const status = document.getElementById('guests-status');
  const search = document.getElementById('guests-search');
  const empty = document.getElementById('guest-live-empty');
  const table = document.getElementById('guest-table-container');
  const count = document.getElementById('guest-result-count');
  search.elements.search.value = new URLSearchParams(location.search).get('search') || '';
  const dialog = document.getElementById('guest-history-dialog');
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
  async function history(guest) {
    const content = document.getElementById('guest-history-content');
    content.textContent = 'Loading…'; dialog.showModal();
    try {
      const result = await request(`../../../backend/api/guests.php?action=history&guest_id=${encodeURIComponent(guest.guest_id)}`);
      content.replaceChildren();
      if (!result.history.length) { content.textContent = 'No bookings found.'; return; }
      result.history.forEach(item => {
        const card = document.createElement('article');
        const header = document.createElement('header');
        const title = document.createElement('h3'); title.textContent = item.booking_reference;
        const badge = document.createElement('span'); badge.className = 'guest-pill'; badge.textContent = item.display_status;
        header.append(title, badge);
        const stay = document.createElement('p'); stay.className = 'guest-stay-window'; stay.textContent = `Room ${item.room_number} · ${new Date(item.scheduled_start).toLocaleDateString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium' })}`;
        card.append(header, stay); content.append(card);
      });
    } catch (error) { content.textContent = error.message; }
  }
  async function load() {
    status.textContent = 'Loading guests…';
    const query = new URLSearchParams({ action: 'list', search: search.elements.search.value.trim(), include_archived: String(search.elements.include_archived.checked) });
    try {
      const result = await request(`../../../backend/api/guests.php?${query}`);
      rows.replaceChildren();
      const visible = result.guests.filter(guest => !search.elements.flagged_only.checked || guest.is_flagged);
      const kpis = document.getElementById('guest-live-kpis'); kpis.replaceChildren();
      [['Guests found', visible.length], ['Active', visible.filter(guest => !guest.is_archived).length], ['Flagged', visible.filter(guest => guest.is_flagged).length], ['Archived', visible.filter(guest => guest.is_archived).length]].forEach(([label, value]) => { const col = document.createElement('div'); col.className = 'col'; const card = document.createElement('article'); card.className = 'guest-kpi'; const title = document.createElement('span'); title.textContent = label; const number = document.createElement('strong'); number.textContent = value; const note = document.createElement('small'); note.textContent = 'In current results (up to 200)'; card.append(title, number, note); col.append(card); kpis.append(col); });
      visible.forEach(guest => {
        const row = document.createElement('tr');
        const personCell = document.createElement('td'), person = document.createElement('div'); person.className = 'guest-person';
        const avatar = document.createElement('span'); avatar.className = 'guest-avatar'; avatar.setAttribute('aria-hidden', 'true'); avatar.textContent = `${guest.first_name?.[0] || ''}${guest.last_name?.[0] || ''}`.toUpperCase();
        const name = document.createElement('strong'); name.textContent = `${guest.first_name} ${guest.last_name}`; person.append(avatar, name); personCell.append(person); row.append(personCell);
        const contactCell = document.createElement('td'); contactCell.className = 'guest-contact';
        const email = document.createElement('strong'); email.textContent = guest.email || 'No email';
        const phone = document.createElement('span'); phone.textContent = guest.phone || 'No phone'; contactCell.append(email, phone); row.append(contactCell);
        const bookings = document.createElement('td'), bookingCount = document.createElement('span'); bookingCount.className = 'guest-booking-count'; bookingCount.textContent = String(guest.booking_count); bookings.append(bookingCount); row.append(bookings);
        const flagCell = document.createElement('td'), flagBadge = document.createElement('span'); flagBadge.className = `guest-pill${guest.is_flagged ? ' caution' : ''}`; flagBadge.textContent = guest.is_flagged ? 'Flagged' : 'None'; flagCell.append(flagBadge);
        if (guest.is_flagged && guest.flag_reason) { const reason = document.createElement('small'); reason.className = 'guest-muted'; reason.textContent = guest.flag_reason; flagCell.append(reason); } row.append(flagCell);
        const stateCell = document.createElement('td'), state = document.createElement('span'); state.className = `guest-pill ${guest.is_archived ? 'archived' : 'eligible'}`; state.textContent = guest.is_archived ? 'Archived' : 'Active'; stateCell.append(state); row.append(stateCell);
        const address = [guest.barangay, guest.municipality].filter(Boolean).join(', ');
        if (address) { const location = document.createElement('small'); location.className = 'd-block text-muted'; location.textContent = address; row.children[1].append(location); }
        const actionsCell = document.createElement('td'), actions = document.createElement('div'); actions.className = 'guest-row-actions';
        const historyButton = document.createElement('button'); historyButton.type = 'button'; historyButton.className = 'guest-button secondary guest-action-info'; historyButton.textContent = 'History'; historyButton.addEventListener('click', () => history(guest)); actions.append(historyButton);
        if (!guest.is_archived) {
          const flag = document.createElement('button'); flag.type = 'button'; flag.className = `guest-button secondary ${guest.is_flagged ? 'guest-action-positive' : 'guest-action-attention'}`; flag.textContent = guest.is_flagged ? 'Remove flag' : 'Flag';
          flag.addEventListener('click', async () => {
            const reason = guest.is_flagged ? '' : prompt('Enter the reason for this guest flag:');
            if (reason === null || (!guest.is_flagged && !reason.trim())) return;
            flag.disabled = true;
            try { const result = await mutate('flag', guest.guest_id, { is_flagged: String(!guest.is_flagged), reason }); await load(); status.textContent = result.message; }
            catch (error) { status.textContent = error.message; flag.disabled = false; }
          }); actions.append(flag);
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
      table.hidden = !visible.length; empty.hidden = Boolean(visible.length); count.hidden = !visible.length;
      count.textContent = visible.length ? `${visible.length} ${visible.length === 1 ? 'guest' : 'guests'} shown` : '';
      status.textContent = '';
    } catch (error) { status.textContent = error.message || 'Unable to load guests.'; }
  }
  search.addEventListener('submit', event => { event.preventDefault(); load(); });
  search.elements.include_archived.addEventListener('change', load);
  search.elements.flagged_only.addEventListener('change', load);
  document.getElementById('guest-clear-filters').addEventListener('click', () => { search.reset(); load(); });
  document.getElementById('guest-find').addEventListener('click', () => search.elements.search.focus());
  document.getElementById('guest-history-close').addEventListener('click', () => dialog.close());
  load();
})();
