const sampleNotifications = [
  { id: 'announcement', title: 'Property Announcement', detail: 'Explore the guesthouse facilities and the spaces available to guests.', time: 'Today', unread: true, icon: 'i', href: 'about.php', linkLabel: 'View property' },
  { id: 'inquiry', title: 'Inquiry Update', detail: 'This is an example of an update about a message sent to the property.', time: 'Earlier', unread: false, icon: 'i', href: 'contact.php', linkLabel: 'Contact us' },
  { id: 'confirmed', title: 'Booking Confirmed', detail: 'Your sample reservation has been confirmed by our team.', time: 'Today', unread: true, icon: '✓' },
  { id: 'reminder', title: 'Check-In Reminder', detail: 'Your sample check-in is coming up in 24 hours.', time: 'Yesterday', unread: true, icon: '◷' },
  { id: 'promo', title: 'Promo Alert', detail: 'Arriving after 7 PM? Your night promo checkout remains at 5 AM.', time: 'Yesterday', unread: true, icon: '☾' },
  { id: 'receipt', title: 'Receipt Ready', detail: 'Your sample checkout receipt is ready to view.', time: 'Earlier', unread: false, icon: '▤' },
  { id: 'cancelled', title: 'Cancellation Confirmed', detail: 'Your sample cancellation has been confirmed.', time: 'Earlier', unread: false, icon: '×' },
  { id: 'booking', title: 'Booking Status Update', detail: 'There is an update to your sample booking status.', time: 'Earlier', unread: false, icon: '↗' },
  { id: 'checkout', title: 'Checkout Status Update', detail: 'Your sample early checkout request has a status update.', time: 'Earlier', unread: false, icon: '↗' }
];
const notificationList = document.querySelector('#notification-list');
const notificationCount = document.querySelector('#notification-count');
const clearNotifications = document.querySelector('#clear-notifications');
const bell = document.querySelector('#notification-bell');
const storageKey = 'casa-notification-preview-v1';
let notifications = sampleNotifications.map((item) => ({ ...item }));

try {
  const saved = sessionStorage.getItem(storageKey);
  if (saved !== null) {
    notifications = JSON.parse(saved);
    if (notifications.length && !notifications.some((item) => item.id === 'announcement')) {
      notifications.unshift(...sampleNotifications.filter((item) => item.id === 'announcement' || item.id === 'inquiry'));
    }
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
    empty.innerHTML = '<div class="notification-empty-icon" aria-hidden="true">✓</div><h3>All caught up</h3><p>No notifications to show right now.</p>';
    notificationList.append(empty);
    return;
  }
  notifications.forEach((item) => {
    const article = document.createElement('article');
    article.className = `notification-item${item.unread ? ' is-unread' : ''}`;
    const icon = document.createElement('span');
    icon.className = 'notification-item-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = item.icon;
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
    const time = document.createElement('span');
    time.textContent = item.time;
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
    bottom.append(time, actions);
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
