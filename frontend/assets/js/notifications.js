(() => {
  const admin = document.getElementById('admin-notifications');
  const root = admin || document.getElementById('notification-panel');
  if (!root) return;
  const bell = document.getElementById(admin ? 'admin-notification-bell' : 'notification-bell');
  const list = document.getElementById(admin ? 'admin-notification-list' : 'notification-list');
  const pageList = document.getElementById('notification-page-list');
  const counter = document.getElementById(admin ? 'admin-notification-summary' : 'notification-count');
  const badge = document.getElementById(admin ? 'admin-notification-badge' : 'client-notification-badge');
  const endpoint = '../../../backend/api/notifications.php';
  const authenticated = Boolean(admin) || root.dataset.authenticated === 'true';
  let items = [], next = null, unread = 0, view = admin ? 'unread' : 'all', loading = false, polling = false;

  async function request(url, options) {
    const response = await fetch(url, options);
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Could not load notifications.');
    return result;
  }
  async function change(action, id) {
    const body = new URLSearchParams({ action, notification_id:id, csrf:root.dataset.csrf });
    return request(endpoint, { method:'POST', body });
  }
  function updateCount(value) {
    unread = Number(value);
    counter.textContent = `${unread} unread`;
    if (badge) { badge.hidden = unread === 0; badge.textContent = unread > 99 ? '99+' : String(unread); }
    bell.setAttribute('aria-label', unread ? `Notifications, ${unread} unread` : 'Notifications');
  }
  function makeButton(label, operation) {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = label;
    button.addEventListener('click', async () => {
      button.disabled = true;
      try { await operation(); } catch (error) { counter.textContent = error.message; }
      finally { button.disabled = false; }
    });
    return button;
  }
  function destination(item) {
    if (item.reservation_id) {
      const params = new URLSearchParams({ reservation_id:item.reservation_id });
      if (admin && item.related_entity_type === 'payment' && item.related_entity_id) params.set('payment_id', item.related_entity_id);
      if (admin) return `reservations-billing.php?${params}`;
      params.set('view','bookings');
      return `rooms.php?${params}`;
    }
    if (!admin) return null;
    if (item.related_entity_type === 'room') return 'rooms.php';
    if (item.related_entity_type === 'inventory_item') return 'inventory.php';
    if (['cash_shift','cash_movement'].includes(item.related_entity_type)) return 'cash-audit.php';
    return null;
  }
  function render() {
    updateCount(unread);
    if (admin) root.querySelectorAll('[data-notification-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.notificationView === view)));
    const shown = items.filter(item => view === 'all' || !item.read_at);
    function renderList(target) {
      target.replaceChildren();
      shown.forEach(item => {
        const card = document.createElement('article'); card.className = admin ? 'notification-operational-card' : 'notification-item';
        const title = document.createElement('h3'); title.textContent = item.title;
        const message = document.createElement('p'); message.textContent = item.message;
        const time = document.createElement('time'); time.dateTime = item.created_at;
        time.textContent = new Date(item.created_at).toLocaleString('en-PH', { timeZone:'Asia/Manila' });
        card.append(title, message, time);
        const url = destination(item);
        if (url) {
          const link = document.createElement('a'); link.href = url;
          link.textContent = item.reservation_id ? (admin ? 'Open booking' : 'Open my booking') : 'Open related page';
          link.addEventListener('click', async event => {
            event.preventDefault();
            try {
              if (!item.read_at) await change('read', item.notification_id);
              window.location.assign(link.href);
            } catch (error) { counter.textContent = error.message; }
          });
          card.append(link);
        }
        if (!admin && item.event_type === 'hold_expired') {
          const rebook = document.createElement('a'); rebook.href = 'rooms.php'; rebook.textContent = 'Book again';
          rebook.addEventListener('click', async event => {
            event.preventDefault();
            try { if (!item.read_at) await change('read', item.notification_id); window.location.assign(rebook.href); }
            catch (error) { counter.textContent = error.message; }
          });
          card.append(rebook);
        }
        if (!item.read_at) card.append(makeButton('Mark read', async () => { await change('read', item.notification_id); await load(true); }));
        card.append(makeButton('Delete', async () => { await change('delete', item.notification_id); await load(true); }));
        target.append(card);
      });
      if (!shown.length) { const empty = document.createElement('p'); empty.textContent = 'No notifications to show.'; target.append(empty); }
      if (next !== null) target.append(makeButton('Load older', () => load(false)));
    }
    renderList(list);
    if (pageList) renderList(pageList);
  }
  async function load(reset = true) {
    if (!authenticated || loading || (!reset && next === null)) return;
    loading = true;
    try {
      const result = await request(`${endpoint}?offset=${reset ? 0 : next}`);
      items = reset ? result.notifications : items.concat(result.notifications);
      next = result.next_offset; updateCount(result.unread_count); render();
    } catch (error) { list.textContent = error.message; if (pageList) pageList.textContent = error.message; counter.textContent = ''; }
    finally { loading = false; }
  }
  async function poll() {
    if (!authenticated || document.hidden || polling) return;
    polling = true;
    try {
      const result = await request(`${endpoint}?action=count`);
      const changed = unread !== Number(result.unread_count);
      updateCount(result.unread_count);
      if (changed && (admin ? root.open : root.classList.contains('show'))) await load(true);
    } catch (error) { if (admin && root.open) counter.textContent = error.message; }
    finally { polling = false; }
  }
  async function markShown() {
    for (const item of items.filter(item => !item.read_at)) await change('read', item.notification_id);
    await load(true);
  }
  if (admin) {
    bell.addEventListener('click', () => { if (root.open) { root.close(); return; } root.showModal(); bell.setAttribute('aria-expanded','true'); load(true); });
    root.addEventListener('close', () => { bell.setAttribute('aria-expanded','false'); bell.focus({ preventScroll:true }); });
    root.querySelector('[data-notification-close]').addEventListener('click', () => root.close());
    root.querySelectorAll('[data-notification-view]').forEach(button => button.addEventListener('click', () => { view = button.dataset.notificationView; render(); }));
    root.querySelector('[data-notification-read-all]').addEventListener('click', () => markShown().catch(error => { counter.textContent = error.message; }));
  } else {
    bell.addEventListener('click', () => load(true));
    document.getElementById('clear-notifications').addEventListener('click', () => markShown().catch(error => { counter.textContent = error.message; }));
  }
  if (authenticated) {
    window.addEventListener('focus', poll);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
    setInterval(poll, 30000);
    load(true);
  } else {
    list.textContent = 'Log in to view notifications.';
    if (pageList) pageList.textContent = 'Log in to view notifications.';
  }
})();
