(() => {
  const root = document.getElementById('staff-database');
  const rows = document.getElementById('staff-rows');
  const status = document.getElementById('staff-status');
  const roles = { staff: 'Staff', manager: 'Manager', owner: 'Owner', super_admin: 'Super Admin' };
  let actorId;
  async function call(data) {
    data.set('csrf', root.dataset.csrf);
    const response = await fetch('../../../backend/api/staff.php', { method: 'POST', body: data });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Unable to save changes.');
    return result;
  }
  async function load() {
    status.textContent = 'Loading staff accounts…';
    try {
      const response = await fetch('../../../backend/api/staff.php');
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Unable to load staff.');
      actorId = String(result.actor_id);
      rows.replaceChildren();
      const kpis = document.getElementById('staff-live-kpis'); kpis.replaceChildren();
      [['Total personnel', result.staff.length], ['Active', result.staff.filter(user => user.is_active).length], ['Inactive', result.staff.filter(user => !user.is_active).length], ['Managers', result.staff.filter(user => user.role_name === 'manager' && user.is_active).length]].forEach(([label, count]) => { const card = document.createElement('article'); card.className = 'sa-kpi'; const title = document.createElement('span'); title.textContent = label; const value = document.createElement('strong'); value.textContent = count; card.append(title, value); kpis.append(card); });
      for (const user of result.staff) {
        const row = document.createElement('tr');
        for (const value of [`${user.first_name} ${user.last_name}`, `${user.email || 'No email'} · ${user.phone}`]) {
          const cell = document.createElement('td'); cell.textContent = value; row.append(cell);
        }
        const roleCell = document.createElement('td');
        const select = document.createElement('select');
        Object.entries(roles).forEach(([value, label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; option.selected = user.role_name === value; select.append(option); });
        roleCell.append(select); row.append(roleCell);
        const state = document.createElement('td'); const stateLabel = document.createElement('span'); stateLabel.className = `sa-pill${user.is_active ? '' : ' inactive'}`; stateLabel.textContent = user.is_active ? 'Active' : 'Inactive'; state.append(stateLabel); row.append(state);
        const login = document.createElement('td'); login.textContent = user.last_login_at ? new Date(user.last_login_at).toLocaleString('en-PH', { timeZone: 'Asia/Manila' }) : 'Never'; row.append(login);
        const actions = document.createElement('td'); const actionGroup = document.createElement('div'); actionGroup.className = 'sa-actions';
        const save = document.createElement('button'); save.type = 'button'; save.className = 'sa-button'; save.textContent = 'Save role';
        save.addEventListener('click', async () => {
          if (select.value === user.role_name) return;
          save.disabled = true;
          try {
            const data = new FormData(); data.set('action', 'role'); data.set('user_id', user.user_id); data.set('role', select.value);
            const result = await call(data);
            if (String(user.user_id) === actorId) { window.location.assign('dashboard.php'); return; }
            await load(); status.textContent = result.message;
          } catch (error) { status.textContent = error.message; save.disabled = false; }
        });
        const toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = `sa-button ${user.is_active ? 'sa-action-danger' : 'sa-action-positive'}`; toggle.textContent = user.is_active ? 'Deactivate' : 'Activate';
        toggle.disabled = user.is_active && String(user.user_id) === actorId;
        toggle.addEventListener('click', async () => {
          if (!confirm(`${toggle.textContent} this staff account?`)) return;
          toggle.disabled = true;
          try {
            const data = new FormData(); data.set('action', 'status'); data.set('user_id', user.user_id); data.set('is_active', String(!user.is_active));
            const result = await call(data); await load(); status.textContent = result.message;
          } catch (error) { status.textContent = error.message; toggle.disabled = false; }
        });
        actionGroup.append(save, toggle); actions.append(actionGroup); row.append(actions); rows.append(row);
      }
      status.textContent = result.staff.length ? `${result.staff.length} staff accounts` : 'No staff accounts found.';
    } catch (error) { status.textContent = error.message || 'Unable to load staff.'; }
  }
  document.getElementById('staff-create').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget, button = form.querySelector('[type="submit"]');
    const error = document.getElementById('staff-create-error'); error.textContent = '';
    if (form.elements.password.value !== form.elements.confirm_password.value) { error.textContent = 'Passwords do not match.'; return; }
    button.disabled = true;
    try { const data = new FormData(form); data.set('action', 'create'); const result = await call(data); form.reset(); document.getElementById('staff-create-dialog').close(); await load(); status.textContent = result.message; }
    catch (problem) { error.textContent = problem.message || 'Unable to create staff account.'; }
    finally { button.disabled = false; }
  });
  document.getElementById('staff-refresh').addEventListener('click', load);
  document.getElementById('staff-create-open').addEventListener('click', () => { document.getElementById('staff-create-error').textContent = ''; document.getElementById('staff-create-dialog').showModal(); });
  document.getElementById('staff-create-close').addEventListener('click', () => document.getElementById('staff-create-dialog').close());
  load();
})();
