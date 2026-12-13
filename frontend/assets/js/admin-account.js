(() => {
  const trigger = document.getElementById('admin-account-trigger');
  const menu = document.getElementById('admin-account-menu');
  if (!trigger || !menu) return;
  const close = () => { menu.hidden = true; trigger.setAttribute('aria-expanded', 'false'); };
  trigger.addEventListener('click', () => {
    const open = menu.hidden;
    menu.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (event) => { if (!event.target.closest('.admin-account')) close(); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) { close(); trigger.focus(); }
  });
})();
