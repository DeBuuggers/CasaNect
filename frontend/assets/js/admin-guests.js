(() => {
  const root = document.getElementById('guests-database');
  const rows = document.getElementById('guests-rows');
  const status = document.getElementById('guests-status');
  const search = document.getElementById('guests-search');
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
        const p = document.createElement('p');
        p.textContent = `${item.booking_reference} · Room ${item.room_number} · ${item.display_status} · ${new Date(item.scheduled_start).toLocaleDateString('en-PH', { timeZone: 'Asia/Manila' })}`;
        content.append(p);
      });
    } catch (error) { content.textContent = error.message; }
  }
  async function load() {
    status.textContent = 'Loading guests…';
    const query = new URLSearchParams({ action: 'list', search: search.elements.search.value.trim(), include_archived: String(search.elements.include_archived.checked) });
    try {
      const result = await request(`../../../backend/api/guests.php?${query}`);
      rows.replaceChildren();
      const kpis = document.getElementById('guest-live-kpis'); kpis.replaceChildren();
      [['Guests found', result.guests.length], ['Active', result.guests.filter(guest => !guest.is_archived).length], ['Flagged', result.guests.filter(guest => guest.is_flagged).length], ['Archived', result.guests.filter(guest => guest.is_archived).length]].forEach(([label, count]) => { const card = document.createElement('article'); card.className = 'guest-kpi'; const title = document.createElement('span'); title.textContent = label; const value = document.createElement('strong'); value.textContent = count; const note = document.createElement('small'); note.textContent = 'In current search (up to 200)'; card.append(title, value, note); kpis.append(card); });
      const visible = result.guests.filter(guest => !search.elements.flagged_only.checked || guest.is_flagged);
      visible.forEach(guest => {
        const row = document.createElement('tr');
        [`${guest.first_name} ${guest.last_name}`, `${guest.email || 'No email'} · ${guest.phone}`, String(guest.booking_count), guest.is_flagged ? `Flagged: ${guest.flag_reason}` : 'None', guest.is_archived ? 'Archived' : 'Active'].forEach(value => {
          const cell = document.createElement('td'); cell.textContent = value; row.append(cell);
        });
        const address = [guest.barangay, guest.municipality].filter(Boolean).join(', ');
        if (address) { const location = document.createElement('small'); location.className = 'd-block text-muted'; location.textContent = address; row.children[1].append(location); }
        const actions = document.createElement('td');
        const historyButton = document.createElement('button'); historyButton.type = 'button'; historyButton.className = 'guest-button secondary'; historyButton.textContent = 'History'; historyButton.addEventListener('click', () => history(guest)); actions.append(historyButton);
        if (!guest.is_archived) {
          const flag = document.createElement('button'); flag.type = 'button'; flag.className = 'guest-button secondary'; flag.textContent = guest.is_flagged ? 'Remove flag' : 'Flag';
          flag.addEventListener('click', async () => {
            const reason = guest.is_flagged ? '' : prompt('Enter the reason for this guest flag:');
            if (reason === null || (!guest.is_flagged && !reason.trim())) return;
            flag.disabled = true;
            try { const result = await mutate('flag', guest.guest_id, { is_flagged: String(!guest.is_flagged), reason }); await load(); status.textContent = result.message; }
            catch (error) { status.textContent = error.message; flag.disabled = false; }
          }); actions.append(flag);
          if (result.can_archive) {
            const archive = document.createElement('button'); archive.type = 'button'; archive.className = 'guest-button secondary'; archive.textContent = 'Archive';
            archive.addEventListener('click', async () => {
              if (!confirm('Archive this guest? The linked guest account will be deactivated.')) return;
              archive.disabled = true;
              try { const response = await mutate('archive', guest.guest_id); await load(); status.textContent = response.message; }
              catch (error) { status.textContent = error.message; archive.disabled = false; }
            }); actions.append(archive);
          }
        }
        row.append(actions); rows.append(row);
      });
      status.textContent = visible.length ? `${visible.length} guests shown` : 'No guests found.';
    } catch (error) { status.textContent = error.message || 'Unable to load guests.'; }
  }
  search.addEventListener('submit', event => { event.preventDefault(); load(); });
  search.elements.include_archived.addEventListener('change', load);
  search.elements.flagged_only.addEventListener('change', load);
  document.getElementById('guest-find').addEventListener('click', () => search.elements.search.focus());
  document.getElementById('guest-history-close').addEventListener('click', () => dialog.close());
  load();
})();
