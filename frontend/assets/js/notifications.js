const sampleNotifications = [
  { id: 'confirmed', title: 'Booking Confirmed', detail: 'Your sample reservation has been confirmed.', time: 'Today', unread: true, icon: '\u2713' },
  { id: 'reminder', title: 'Check-In Reminder', detail: 'Your sample check-in is coming up in 24 hours.', time: 'Today', unread: true, icon: '\u25f7' },
  { id: 'promo', title: 'Promo Alert', detail: 'For night promo arrivals after 7 PM, checkout remains at 5 AM.', time: 'Yesterday', unread: true, icon: '\u263e' },
  { id: 'receipt', title: 'Receipt Ready', detail: 'Your sample receipt is ready to view.', time: 'Yesterday', unread: false, icon: '\u25a4' },
  { id: 'cancelled', title: 'Cancellation Confirmed', detail: 'Your sample cancellation has been confirmed.', time: 'Earlier', unread: false, icon: '\u00d7' },
  { id: 'booking', title: 'Booking Status Update', detail: 'There is an update to your sample booking.', time: 'Earlier', unread: false, icon: '\u2197' },
  { id: 'checkout', title: 'Checkout Status Update', detail: 'Your sample early checkout request has a status update.', time: 'Earlier', unread: false, icon: '\u2197' }
];
const notificationList = document.querySelector('#notification-list');
const notificationCount = document.querySelector('#notification-count');
const clearNotifications = document.querySelector('#clear-notifications');
const bell = document.querySelector('#notification-bell');
const storageKey = 'casa-notification-samples-v1';
let notifications = sampleNotifications.map((item) => ({ ...item }));

try {
  const saved = sessionStorage.getItem(storageKey);
  if (saved !== null) {
    const stored = JSON.parse(saved);
    if (Array.isArray(stored)) notifications = stored;
  }
} catch (error) {
  notifications = sampleNotifications.map((item) => ({ ...item }));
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
