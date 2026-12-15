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
  let items = [], next = null, unread = 0, view = 'all', loading = false, polling = false, deleting = false, sessionChanged = false;

  function showError(message) {
    if (admin) { const error = document.getElementById('admin-notification-error'); error.textContent = message; error.hidden = !message; return; }
    const error = document.getElementById('notification-error');
    error.textContent = message;
    error.hidden = !message;
  }

  async function request(url, options) {
    const response = await fetch(url, { ...options, headers: { ...options?.headers, 'X-Notification-Portal': admin ? 'admin' : 'client', 'X-Notification-User': root.dataset.userId } });
    const result = await response.json();
    if (result.session_changed || response.status === 401) {
      sessionChanged = true; items = []; next = null; updateCount(0);
      list.textContent = 'Your account session has changed. Please refresh this page.';
      if (pageList) pageList.textContent = list.textContent;
      showError(list.textContent);
      throw new Error(list.textContent);
    }
    if (!response.ok) throw new Error(result.message || 'Could not load notifications.');
    return result;
  }
  async function change(action, id = '') {
    const body = new URLSearchParams({ action, notification_id:id, csrf:root.dataset.csrf });
    return request(endpoint, { method:'POST', body });
  }
  function updateCount(value) {
    unread = Number(value);
    counter.textContent = `${unread} unread`;
    if (badge) { badge.hidden = unread === 0; badge.textContent = unread > 99 ? '99+' : String(unread); }
    bell.setAttribute('aria-label', unread ? `Notifications, ${unread} unread` : 'Notifications');
    if (admin) {
      root.querySelector('[data-notification-read-all]').disabled = sessionChanged || deleting || unread === 0;
      root.querySelector('[data-notification-delete-all]').disabled = sessionChanged || deleting || !items.length;
    } else {
      document.getElementById('clear-notifications').disabled = !authenticated || sessionChanged || deleting || unread === 0;
      document.getElementById('delete-all-notifications').disabled = !authenticated || sessionChanged || deleting || !items.length;
    }
  }
  function makeButton(label, operation) {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = label;
    button.addEventListener('click', async () => {
      if (deleting) return;
      button.disabled = true;
      try { showError(''); await operation(); } catch (error) { showError(error.message); }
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
  function notificationTitle(value) {
    const names = { gcash:'GCash', sms:'SMS', pwd:'PWD', id:'ID', php:'PHP', qr:'QR' };
    return clientPaymentLabel(value).replace(/\p{L}[\p{L}\p{M}'’]*/gu, word => {
      const lower = word.toLocaleLowerCase('en-PH');
      if (Object.prototype.hasOwnProperty.call(names, lower)) return names[lower];
      if (word !== word.toLocaleUpperCase('en-PH') && /\p{Lu}/u.test(word.slice(1))) return word;
      return lower.charAt(0).toLocaleUpperCase('en-PH') + lower.slice(1);
    });
  }
  function clientPaymentLabel(value) {
    return String(value || '').replace(/\bqrph(?:\s+payment)?\b/gi, 'QR Code Payment');
  }
  function clientCard(item) {
    const card = document.createElement('article');
    card.className = `notification-item${item.read_at ? '' : ' is-unread'}`;
    const icon = document.createElement('span');
    icon.className = 'notification-item-icon';
    icon.setAttribute('aria-hidden', 'true');
    const icons = { booking_confirmed:'✓', checkin_reminder:'◷', pay_at_hotel_reminder:'◷', qrph_hold_warning:'◷', hold_expired:'◷', booking_cancelled:'×', payment_verified:'✓', payment_proof_uploaded:'₱' };
    icon.textContent = icons[item.event_type] || '↗';
    const content = document.createElement('div');
    content.className = 'notification-item-content';
    const heading = document.createElement('div');
    heading.className = 'notification-item-heading d-flex flex-wrap';
    const title = document.createElement('h3'); title.textContent = notificationTitle(item.title);
    const state = document.createElement('span'); state.className = 'notification-state'; state.textContent = item.read_at ? 'Read' : 'Unread';
    heading.append(title, state);
    const reason = admin && item.event_type === 'booking_cancelled' ? item.cancellation_reason : null;
    const message = document.createElement('p'); message.textContent = clientPaymentLabel(reason ? item.message.replace(` Reason: ${reason}`, '') : item.message);
    const bottom = document.createElement('div'); bottom.className = 'notification-item-bottom';
    const time = document.createElement('time');
    time.dateTime = item.created_at;
    const date = new Date(item.created_at);
    time.textContent = Number.isNaN(date.getTime()) ? '' : date.toLocaleString('en-PH', { timeZone:'Asia/Manila', dateStyle:'medium', timeStyle:'short' });
    const actions = document.createElement('div'); actions.className = 'notification-item-actions';
    const url = destination(item);
    const addLink = (href, label) => {
      const link = document.createElement('a'); link.href = href; link.textContent = label;
      link.setAttribute('aria-label', `${label}: ${title.textContent}`);
      link.addEventListener('click', async event => {
        event.preventDefault();
        try { showError(''); if (!item.read_at) await change('read', item.notification_id); window.location.assign(link.href); }
        catch (error) { showError(error.message); }
      });
      actions.append(link);
    };
    if (url) addLink(url, admin && !item.reservation_id ? 'View Details' : 'View Booking');
    if (!admin && item.event_type === 'hold_expired') addLink('rooms.php', 'Book Again');
    if (!item.read_at) {
      const read = makeButton('Mark Read', async () => { await change('read', item.notification_id); await load(true); });
      read.setAttribute('aria-label', `Mark Read: ${title.textContent}`);
      actions.append(read);
    }
    const remove = makeButton('Delete', async () => { await change('delete', item.notification_id); await load(true); });
    remove.setAttribute('aria-label', `Delete notification: ${title.textContent}`);
    actions.append(remove);
    bottom.append(time, actions);
    content.append(heading, message);
    if (reason) {
      const reasonBox = document.createElement('div'); reasonBox.className = 'notification-cancellation-reason';
      const label = document.createElement('strong'); label.textContent = 'Cancellation Reason';
      const text = document.createElement('p'); text.textContent = reason;
      reasonBox.append(label, text); content.append(reasonBox);
    }
    content.append(bottom);
    card.append(icon, content);
    return card;
  }
  function clientEmpty(target, message = 'No notifications to show right now.') {
    const empty = document.createElement('div'); empty.className = 'notification-empty';
    const icon = document.createElement('div'); icon.className = 'notification-empty-icon'; icon.setAttribute('aria-hidden', 'true');
    if (authenticated) icon.textContent = '✓';
    else { const image = document.createElement('img'); image.src = '../../assets/img/icons/bell.svg'; image.alt = ''; icon.append(image); }
    const title = document.createElement('h3'); title.textContent = authenticated ? 'All caught up' : 'Stay in the loop';
    const copy = document.createElement('p'); copy.textContent = message;
    empty.append(icon, title, copy);
    if (!authenticated) { const link = document.createElement('a'); link.href = 'login.php'; link.textContent = 'Log In'; empty.append(link); }
    target.replaceChildren(empty);
  }
  function render() {
    updateCount(unread);
    if (admin) root.querySelectorAll('[data-notification-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.notificationView === view)));
    const shown = items.filter(item => view === 'all' || !item.read_at);
    function renderList(target) {
      target.replaceChildren();
      shown.forEach(item => target.append(clientCard(item)));
      if (!shown.length) {
        if (!admin) clientEmpty(target);
        else clientEmpty(target);
      }
      if (next !== null) { const more = makeButton('Load older', () => load(false)); if (!admin) more.className = 'notification-load-more'; target.append(more); }
    }
    renderList(list);
    if (pageList) renderList(pageList);
  }
  async function load(reset = true, allowDuringDelete = false) {
    if (!authenticated || sessionChanged || loading || (deleting && !allowDuringDelete) || (!reset && next === null)) return;
    loading = true;
    try {
      const result = await request(`${endpoint}?offset=${reset ? 0 : next}`);
      items = reset ? result.notifications : items.concat(result.notifications);
      next = result.next_offset; showError(''); updateCount(result.unread_count); render();
    } catch (error) { list.textContent = error.message; if (pageList) pageList.textContent = error.message; showError(error.message); }
    finally { loading = false; }
  }
  async function poll() {
    if (!authenticated || sessionChanged || document.hidden || polling || deleting) return;
    polling = true;
    try {
      const result = await request(`${endpoint}?action=count`);
      const changed = unread !== Number(result.unread_count);
      updateCount(result.unread_count);
      if (changed && (admin ? root.open : root.classList.contains('show'))) await load(true);
    } catch (error) { if (admin && root.open) counter.textContent = error.message; }
    finally { polling = false; }
  }
  if (admin) {
    const positionAdminPanel = () => { root.style.setProperty('--notification-top', `${Math.min(bell.getBoundingClientRect().bottom + 10, window.innerHeight - 100)}px`); };
    bell.addEventListener('click', () => { if (root.open) { root.close(); return; } positionAdminPanel(); root.show(); bell.setAttribute('aria-expanded','true'); load(true); });
    window.addEventListener('resize', () => { if (root.open) positionAdminPanel(); });
    document.addEventListener('click', event => { if (root.open && !root.contains(event.target) && !bell.contains(event.target)) root.close(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && root.open) { root.close(); bell.focus({ preventScroll:true }); } });
    root.addEventListener('close', () => { bell.setAttribute('aria-expanded','false'); });
    root.querySelector('[data-notification-close]').addEventListener('click', () => { root.close(); bell.focus({ preventScroll:true }); });
    root.querySelector('[data-notification-read-all]').addEventListener('click', async () => {
      if (deleting || loading || !unread) return;
      deleting = true; updateCount(unread);
      try { await change('read_all'); await load(true, true); } catch (error) { showError(error.message); }
      finally { deleting = false; updateCount(unread); }
    });
    root.querySelector('[data-notification-delete-all]').addEventListener('click', async () => {
      if (deleting || loading || !items.length) return;
      deleting = true; updateCount(unread);
      try { await change('delete_all'); await load(true, true); } catch (error) { showError(error.message); }
      finally { deleting = false; updateCount(unread); }
    });
  } else {
    bell.addEventListener('click', () => load(true));
    document.getElementById('clear-notifications').addEventListener('click', async () => {
      if (deleting || loading) return;
      deleting = true; updateCount(unread);
      try { showError(''); await change('read_all'); await load(true, true); } catch (error) { showError(error.message); }
      finally { deleting = false; updateCount(unread); }
    });
    document.getElementById('delete-all-notifications').addEventListener('click', async () => {
      if (!authenticated || deleting || loading || !items.length) return;
      deleting = true; updateCount(unread);
      try { showError(''); await change('delete_all'); await load(true, true); }
      catch (error) { showError(error.message || 'Could not delete notifications.'); }
      finally { deleting = false; updateCount(unread); }
    });
  }
  if (authenticated) {
    window.addEventListener('focus', poll);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
    setInterval(poll, 30000);
    load(true);
  } else {
    updateCount(0);
    clientEmpty(list, 'Log in to see updates about your stay.');
    if (pageList) clientEmpty(pageList, 'Log in to see updates about your stay.');
  }
})();
