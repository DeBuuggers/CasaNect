(() => {
  const bar = document.querySelector('.admin-horizontal-header');
  const navigation = document.getElementById('admin-navigation');
  const toggle = bar?.querySelector('.admin-nav-toggle');
  if (!bar || !navigation || !toggle) return;

  const mobile = window.matchMedia('(max-width: 991.98px)');
  const update = () => {
    bar.classList.toggle('admin-mobile-layout', mobile.matches);
    toggle.hidden = !mobile.matches;
    if (!mobile.matches) {
      navigation.classList.remove('show');
      toggle.setAttribute('aria-expanded', 'false');
    }
  };
  update();
  mobile.addEventListener('change', update);
})();
