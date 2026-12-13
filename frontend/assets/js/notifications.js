

(() => {
  'use strict';
  if (!window.AdminData) return;
  const categories = [['all', 'All'], ['new-bookings', 'New Bookings'], ['arrivals', 'Arrivals'], ['departures', 'Departures'], ['pending-payments', 'Pending Payments'], ['early-checkout', 'Early Checkout'], ['housekeeping', 'Housekeeping'], ['low-stock', 'Low Stock']];
  const storageKey = 'casa-notifications-v1:' + location.pathname.split('/')[1];
  const context = () => ({ role: window.AdminData.role, user: window.StaffAccessService?.getContext().user_id || window.AdminData.role });
  function states() { try { return JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; } catch (e) { return {}; } }
  function records() {
    const d = window.AdminData.modules, R = d.reservations; if (!R) return [];
    const today = window.AdminData.businessDate(new Date()), events = [];
    const add = (id, category, title, summary, href, label, at, roles) => events.push({ notification_id: id, category, title, summary, href, label, created_at: at || today + 'T08:00:00+08:00', roles: roles || ['staff', 'manager', 'owner', 'super_admin'] });
    for (const r of R.reservations) {
      const name = R.guests.find(g => g.guest_id === r.guest_id)?.full_name || 'Guest', summary = `${name}, Room ${r.room_number}. Reservation ${r.reservation_id}.`, href = 'reservations-billing.php?reservation_id=' + encodeURIComponent(r.reservation_id);
      if (r.status === 'Pending') add('booking:' + r.reservation_id, 'new-bookings', 'Reservation awaiting review', summary, href, 'Review in Reservations', r.created_at);
      if (r.status === 'Confirmed' && window.AdminData.businessDate(r.start) === today) add('arrival:' + r.reservation_id, 'arrivals', 'Arrival expected today', summary, href, 'Review in Reservations', r.start);
      if (r.status === 'Checked-In' && window.AdminData.businessDate(r.end) === today) add('departure:' + r.reservation_id, 'departures', 'Departure scheduled today', summary, href, 'Review in Reservations', r.end);
      if (!['Cancelled', 'Completed'].includes(r.status) && r.payments?.some(p => !p.verified)) add('payment:' + r.reservation_id, 'pending-payments', 'Payment verification needed', summary + ' Review the submitted payment evidence.', href, 'Review in Reservations', r.payments.find(p => !p.verified)?.created_at);
      if (r.status === 'To Be Reviewed') add('early:' + r.reservation_id, 'early-checkout', 'Early checkout needs review', summary + ' Complete the inspection and settlement.', href, 'Review in Reservations', r.early_checkout_requested_at);
    }
    for (const room of R.rooms) if (room.state === 'For Cleaning') add('cleaning:' + room.number, 'housekeeping', 'Room ' + room.number + ' awaiting turnover', 'Complete the housekeeping checklist before releasing this room.', 'rooms.php?room_number=' + encodeURIComponent(room.number), 'Open Room', d.rooms?.history?.filter(h => h.room_number === room.number && h.new_status === 'For Cleaning').at(-1)?.at);
    for (const item of d.inventory?.items || []) if (item.current_stock <= item.reorder_level) add('stock:' + item.item_id, 'low-stock', item.item_name + ' needs replenishment', `${item.current_stock} in stock. Reorder level: ${item.reorder_level}.`, 'inventory.php#stock-records', 'Restock in Inventory', item.updated_at);
    for (const shift of d.cash?.shifts || []) if (shift.status === 'closed' && shift.review_status === 'pending') add('variance:' + shift.shift_id, 'pending-payments', 'Cash variance requires review', shift.cashier + ': closing cash differs from the expected balance.', 'cash-audit.php#cash-drawer', 'Review Variance', shift.closed_at, ['manager', 'owner', 'super_admin']);
    return events;
  }
  const service = {
    categories, contracts: { getNotifications: 'fn_get_notifications', markNotificationRead: 'sp_mark_notification_read', deleteNotification: 'sp_delete_notification' },
    getNotifications({ category = 'all', unreadOnly = false } = {}) { const c = context(), state = states()[c.user] || {}; return records().filter(n => n.roles.includes(c.role) && !state[n.notification_id]?.deleted && (category === 'all' || category === n.category)).map(n => ({ ...n, read: !!state[n.notification_id]?.read })).filter(n => !unreadOnly || !n.read).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)); },
    markNotificationRead(id) { return update(id, 'read'); }, deleteNotification(id) { return update(id, 'deleted'); }
  };
  function update(id, field) { if (!service.getNotifications().some(n => n.notification_id === id)) throw Error('This notification is no longer available for your session.'); const all = states(), user = context().user; all[user] ||= {}; all[user][id] = { ...all[user][id], [field]: true }; try { localStorage.setItem(storageKey, JSON.stringify(all)); } catch (e) { throw Error('Unable to save notification changes. Check browser storage and retry.'); } window.dispatchEvent(new CustomEvent('admin-notifications-change')); return { notification_id: id, [field]: true }; }
  window.NotificationsService = service;
  function initialize() {
    const drawer = document.getElementById('admin-notifications'), bell = document.getElementById('admin-notification-bell'); if (!drawer || !bell) return;
    const list = document.getElementById('admin-notification-list'), strip = document.getElementById('admin-notification-categories'), badge = document.getElementById('admin-notification-badge'), summary = document.getElementById('admin-notification-summary'), error = document.getElementById('admin-notification-error'); let view = 'unread', category = 'all', previousOverflow = '';
    const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    function relative(at) { const mins = Math.max(0, Math.floor((Date.now() - new Date(at)) / 60000)); return mins < 1 ? 'Just now' : mins < 60 ? `${mins} ${mins === 1 ? 'min' : 'mins'} ago` : mins < 1440 ? `${Math.floor(mins / 60)} hours ago` : `${Math.floor(mins / 1440)} days ago`; }
    function render() {
      const unread = service.getNotifications({ unreadOnly: true }).length; badge.hidden = !unread; badge.textContent = unread > 99 ? '99+' : unread; bell.setAttribute('aria-label', `Notifications, ${unread} unread`); summary.textContent = `${unread} unread ${unread === 1 ? 'notification' : 'notifications'}`; drawer.querySelector('[data-notification-read-all]').disabled = !unread;
      strip.innerHTML = categories.map(([key, label]) => `<button type="button" data-notification-category="${key}" aria-pressed="${key === category}">${label}</button>`).join('');
      drawer.querySelectorAll('[data-notification-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.notificationView === view)));
      const items = service.getNotifications({ category, unreadOnly: view === 'unread' });
      list.innerHTML = items.map(n => `<article class="notification-operational-card ${n.read ? 'is-read' : 'is-unread'}"><div class="notification-card-meta"><span>${esc(categories.find(c => c[0] === n.category)?.[1] || 'Operations')}</span><time datetime="${esc(n.created_at)}">${esc(window.AdminUX.dateTime(n.created_at))}</time></div><h3>${esc(n.title)}</h3><p>${esc(n.summary)}</p><div class="notification-card-footer"><a href="${esc(n.href)}">${esc(n.label)}</a><div class="notification-card-actions">${n.read ? '<span class="notification-read-status">Read</span>' : `<button type="button" data-notification-read="${esc(n.notification_id)}">Mark as Read</button>`}<button type="button" data-notification-dismiss="${esc(n.notification_id)}" aria-label="Dismiss ${esc(n.title)}">Dismiss</button></div></div></article>`).join('') || '<div class="notification-drawer-empty"><h3>All caught up</h3><p>No notifications match these filters.</p></div>';
    }
    const safeRender = () => { try { render(); } catch (e) { error.hidden = false; error.textContent = 'Unable to load notifications. Please try again.'; console.error(e); } };
    function restore() { if (drawer.open) return; document.body.style.overflow = previousOverflow; bell.setAttribute('aria-expanded', 'false'); bell.focus({ preventScroll: true }); }
    function closePanel() { drawer.close(); restore(); }
    bell.addEventListener('click', () => { if (drawer.open) { closePanel(); return; } safeRender(); previousOverflow = document.body.style.overflow; drawer.showModal(); document.body.style.overflow = 'hidden'; bell.setAttribute('aria-expanded', 'true'); });
    drawer.addEventListener('close', restore);
    drawer.addEventListener('cancel', e => { e.preventDefault(); closePanel(); });
    drawer.addEventListener('click', e => {
      if (e.target === drawer) { const r = drawer.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) { closePanel(); return; } } const button = e.target.closest('button'); if (!button) return; try {
        error.hidden = true;
        if (button.hasAttribute('data-notification-close')) { closePanel(); return; }
        if (button.dataset.notificationView) view = button.dataset.notificationView;
        if (button.dataset.notificationCategory) category = button.dataset.notificationCategory;
        const action = button.dataset.notificationRead ? 'read' : button.dataset.notificationDismiss ? 'dismiss' : null;
        if (action) service[action === 'read' ? 'markNotificationRead' : 'deleteNotification'](button.dataset.notificationRead || button.dataset.notificationDismiss);
        if (button.hasAttribute('data-notification-read-all')) service.getNotifications({ unreadOnly: true }).forEach(n => service.markNotificationRead(n.notification_id));
        if (action) window.AdminUX?.toast(action === 'read' ? 'Notification marked read.' : 'Notification dismissed.'); else if (button.hasAttribute('data-notification-read-all')) window.AdminUX?.toast('All notifications marked read.');
        safeRender(); if (action) (list.querySelector('button:not(:disabled)') || drawer.querySelector('[data-notification-close]')).focus({ preventScroll: true }); else if (button.dataset.notificationCategory) strip.querySelector(`[data-notification-category="${category}"]`)?.focus({ preventScroll: true });
      } catch (e) { error.hidden = false; error.textContent = e.message; }
    });
    for (const event of ['admin-role-change', 'admin-data-change', 'admin-notifications-change', 'focus']) window.addEventListener(event, safeRender);
    window.addEventListener('storage', e => { if (e.key === storageKey || e.key === null) safeRender(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) safeRender(); }); setInterval(safeRender, 60000); safeRender();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true }); else initialize();
})();

(() => {
  if (!document.querySelector('#notification-list') || !document.querySelector('#notification-count') || !document.querySelector('#clear-notifications') || !document.querySelector('#notification-bell')) return;
  const initialNotifications = [
    { id: 'confirmed', title: 'Booking Confirmed', detail: 'Your reservation has been confirmed.', time: 'Today', unread: true, icon: '\u2713' },
    { id: 'reminder', title: 'Check-In Reminder', detail: 'Your check-in is coming up in 24 hours.', time: 'Today', unread: true, icon: '\u25f7' },
    { id: 'promo', title: 'Promo Alert', detail: 'For night promo arrivals after 7 PM, checkout remains at 5 AM.', time: 'Yesterday', unread: true, icon: '\u263e' },
    { id: 'receipt', title: 'Receipt Ready', detail: 'Your receipt is ready to view.', time: 'Yesterday', unread: false, icon: '\u25a4' },
    { id: 'cancelled', title: 'Cancellation Confirmed', detail: 'Your cancellation has been confirmed.', time: 'Earlier', unread: false, icon: '\u00d7' },
    { id: 'booking', title: 'Booking Status Update', detail: 'There is an update to your booking.', time: 'Earlier', unread: false, icon: '\u2197' },
    { id: 'checkout', title: 'Checkout Status Update', detail: 'Your early checkout request has a status update.', time: 'Earlier', unread: false, icon: '\u2197' }
  ];
  const notificationList = document.querySelector('#notification-list');
  const notificationCount = document.querySelector('#notification-count');
  const clearNotifications = document.querySelector('#clear-notifications');
  const bell = document.querySelector('#notification-bell');
  const storageKey = 'casa-notification-samples-v1';
  let notifications = initialNotifications.map((item) => ({ ...item }));

  try {
    const saved = sessionStorage.getItem(storageKey);
    if (saved !== null) {
      const stored = JSON.parse(saved);
      if (Array.isArray(stored)) notifications = stored;
    }
  } catch (error) {
    notifications = initialNotifications.map((item) => ({ ...item }));
  }

  function saveNotifications() {
    try { sessionStorage.setItem(storageKey, JSON.stringify(notifications)); } catch (error) { return; }
  }

  function renderNotifications() {
    const unread = notifications.filter((item) => item.unread).length;
    notificationCount.textContent = `${unread} unread`;
    bell.classList.toggle('has-unread', unread > 0);
    bell.setAttribute('aria-label', `Notifications, ${unread} unread`);
    clearNotifications.disabled = notifications.length === 0;
    notificationList.replaceChildren();
    if (!notifications.length) {
      const empty = document.createElement('div');
      empty.className = 'notification-empty';
      empty.innerHTML = '<div class="notification-empty-icon" aria-hidden="true">&#10003;</div><h3>All caught up</h3><p>No notifications to show right now</p>';
      notificationList.append(empty);
      return;
    }
    notifications.forEach((item) => {
      const article = document.createElement('article');
      article.className = `notification-item${item.unread ? ' is-unread' : ''}`;
      const icon = document.createElement('span');
      icon.className = 'notification-item-icon';
      icon.setAttribute('aria-hidden', 'true');
      if (item.id === 'promo') {
        icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10v4a2 2 0 0 0 2 2h3l3 4h2l-2-4 8 3V5L8 8H5a2 2 0 0 0-2 2Z"></path><path d="M19 9a3 3 0 0 1 0 6"></path></svg>';
      } else if (item.id === 'booking' || item.id === 'checkout') {
        icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7v5h-5M4 17v-5h5"></path><path d="M5.5 9a7 7 0 0 1 12-2L20 12M4 12l2.5 5a7 7 0 0 0 12-2"></path></svg>';
      } else {
        icon.textContent = item.icon;
      }
      const content = document.createElement('div');
      content.className = 'notification-item-content';
      const heading = document.createElement('div');
      heading.className = 'notification-item-heading';
      const title = document.createElement('h3');
      title.textContent = item.title;
      const state = document.createElement('span');
      state.className = 'notification-state';
      state.textContent = item.unread ? 'Unread' : 'Read';
      heading.append(title, state);
      const detail = document.createElement('p');
      detail.textContent = item.detail;
      const bottom = document.createElement('div');
      bottom.className = 'notification-item-bottom';
      const actions = document.createElement('div');
      actions.className = 'notification-item-actions';
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.textContent = item.unread ? 'Mark as read' : 'Mark as unread';
      toggle.setAttribute('aria-label', `${toggle.textContent}: ${item.title}`);
      toggle.addEventListener('click', () => { item.unread = !item.unread; saveNotifications(); renderNotifications(); });
      const link = document.createElement('a');
      link.href = item.href || `notifications.php?notice=${encodeURIComponent(item.id)}`;
      link.textContent = item.linkLabel || 'View booking';
      link.setAttribute('aria-label', `${link.textContent}: ${item.title}`);
      link.addEventListener('click', () => { item.unread = false; saveNotifications(); });
      actions.append(toggle, link);
      bottom.append(actions);
      content.append(heading, detail, bottom);
      article.append(icon, content);
      notificationList.append(article);
    });
  }

  clearNotifications.addEventListener('click', () => {
    notifications = [];
    saveNotifications();
    renderNotifications();
  });
  renderNotifications();

})();
