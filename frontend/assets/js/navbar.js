const siteHeader = document.querySelector('#site-header');
const topbar = siteHeader.querySelector('.topbar');
const bellButton = document.querySelector('#notification-bell');
const notificationPanel = document.querySelector('#notification-panel');

function updateNavigation() {
  siteHeader.style.setProperty('--topbar-height', `${topbar.offsetHeight}px`);
  siteHeader.classList.toggle('is-scrolled', window.scrollY > 24);
}

window.addEventListener('scroll', updateNavigation, { passive: true });
window.addEventListener('resize', updateNavigation);
if ('ResizeObserver' in window) new ResizeObserver(updateNavigation).observe(topbar);
notificationPanel.addEventListener('show.bs.offcanvas', () => bellButton.classList.add('is-open'));
notificationPanel.addEventListener('hidden.bs.offcanvas', () => bellButton.classList.remove('is-open'));
updateNavigation();


document.addEventListener('click', (event) => {
  const link = event.target.closest('[data-home-link]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const destination = new URL(link.href, window.location.href);
  if (destination.pathname !== window.location.pathname && !(window.location.pathname.endsWith('/') && destination.pathname === `${window.location.pathname}index.php`)) return;
  event.preventDefault();
  const navigation = document.querySelector('#navigation');
  if (navigation.classList.contains('show') && window.bootstrap) bootstrap.Collapse.getOrCreateInstance(navigation, { toggle: false }).hide();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
});
