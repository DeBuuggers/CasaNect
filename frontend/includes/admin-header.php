<?php
$adminTabs = [
  'dashboard' => 'Dashboard',
  'reservations' => 'Reservations & Billing',
  'rooms' => 'Rooms',
  'inventory' => 'Inventory',
  'cash-audit' => 'Cash & Audit Trails',
  'guests' => 'Guests',
  'staff' => 'Staff & Access Control',
];
if (($adminRole ?? 'admin') === 'staff') {
  $adminTabs['cash-audit'] = 'Cash & Expenses';
  unset($adminTabs['staff']);
}
$activeTab = $activeTab ?? 'dashboard';
if (!is_string($activeTab) || !isset($adminTabs[$activeTab])) {
  $activeTab = 'dashboard';
}
$pageTitle = $adminTabs[$activeTab];
$adminRoutes = ['dashboard' => 'dashboard.php', 'reservations' => 'reservations-billing.php', 'rooms' => 'rooms.php', 'guests' => 'guests.php'];
$iconPaths = [
  'dashboard' => '<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="4" rx="1.2"/><rect x="14" y="10" width="7" height="11" rx="1.4"/><rect x="3" y="13" width="7" height="8" rx="1.4"/>',
  'reservations' => '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M7 14h4M7 17h7"/>',
  'rooms' => '<path d="M3 20V8l9-5 9 5v12M3 12h18M6 20v-5h12v5"/>',
  'inventory' => '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
  'cash-audit' => '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M7 5V3h10v2M3 10h18M8 15h3M16 14v3"/>',
  'guests' => '<path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  'staff' => '<path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M19 8v6M16 11h6"/>',
];
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#1f3b2c">
  <title><?= htmlspecialchars($pageTitle, ENT_QUOTES, 'UTF-8') ?> | Casa Eskenita Admin</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet">
  <?php require __DIR__ . '/styles.php'; ?>
  <script src="../../assets/js/admin.js?v=<?= filemtime(__DIR__ . '/../assets/js/admin.js') ?>" defer></script>
  <?php if ($activeTab === 'reservations'): ?>
  <link href="../../assets/css/reservations-billing.css?v=<?= filemtime(__DIR__ . '/../assets/css/reservations-billing.css') ?>" rel="stylesheet">
  <script src="../../assets/js/reservations-billing.js?v=<?= filemtime(__DIR__ . '/../assets/js/reservations-billing.js') ?>" defer></script>
  <?php endif; ?>
  <?php if ($activeTab === 'rooms'): ?>
  <script src="../../assets/js/rooms.js?v=<?= filemtime(__DIR__ . '/../assets/js/rooms.js') ?>" defer></script>
  <?php endif; ?>
  <?php if ($activeTab === 'guests'): ?>
  <script src="../../assets/js/guests.js?v=<?= filemtime(__DIR__ . '/../assets/js/guests.js') ?>" defer></script>
  <?php endif; ?>
</head>
<body class="admin-portal">
  <div class="admin-app row g-0" data-admin-app>
    <aside class="admin-sidebar d-none d-lg-flex" aria-label="Admin navigation">
      <nav class="admin-nav" aria-label="Admin sections">
        <?php foreach ($adminTabs as $key => $label): ?>
          <a class="admin-nav-link<?= $activeTab === $key ? ' is-active' : '' ?>" href="<?= $adminRoutes[$key] ?? 'dashboard.php?tab=' . rawurlencode($key) ?>"<?= $activeTab === $key ? ' aria-current="page"' : '' ?> title="<?= htmlspecialchars($label, ENT_QUOTES, 'UTF-8') ?>">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><?= $iconPaths[$key] ?></svg><span class="visually-hidden"><?= htmlspecialchars($label, ENT_QUOTES, 'UTF-8') ?></span>
          </a>
        <?php endforeach; ?>
      </nav>
      <div class="admin-sidebar-bottom"><a class="admin-signout" href="admin-login.php" title="Sign out"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></svg><span class="visually-hidden">Sign out</span></a></div>
    </aside>

    <aside class="admin-mobile-sidebar offcanvas offcanvas-start d-lg-none" id="admin-sidebar" tabindex="-1" aria-labelledby="admin-sidebar-title">
      <div class="offcanvas-header">
        <h2 class="offcanvas-title" id="admin-sidebar-title">Casa Eskenita</h2>
        <button class="btn-close" type="button" data-bs-dismiss="offcanvas" aria-label="Close navigation"></button>
      </div>
      <nav class="admin-nav" aria-label="Admin sections">
        <?php foreach ($adminTabs as $key => $label): ?>
          <a class="admin-nav-link<?= $activeTab === $key ? ' is-active' : '' ?>" href="<?= $adminRoutes[$key] ?? 'dashboard.php?tab=' . rawurlencode($key) ?>"<?= $activeTab === $key ? ' aria-current="page"' : '' ?>>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><?= $iconPaths[$key] ?></svg><span><?= htmlspecialchars($label, ENT_QUOTES, 'UTF-8') ?></span>
          </a>
        <?php endforeach; ?>
      </nav>
      <div class="admin-sidebar-bottom"><a class="admin-signout" href="admin-login.php"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></svg><span>Sign out</span></a></div>
    </aside>

    <div class="admin-main-column col-12">
      <header class="admin-topbar">
        <div class="admin-topbar-start">
          <button class="admin-menu-toggle d-lg-none" type="button" data-bs-toggle="offcanvas" data-bs-target="#admin-sidebar" aria-controls="admin-sidebar" aria-label="Open navigation"><span></span><span></span><span></span></button>
          <a class="admin-topbar-brand" href="dashboard.php" aria-label="Casa Eskenita Admin dashboard"><img src="../../assets/img/logo/casaeskenita_icon.png" alt="Casa Eskenita"></a>
        </div>
        <div class="admin-topbar-actions">
          <div class="bento-header-actions"><a class="admin-shortcut" href="dashboard.php?tab=cash-audit#cash-drawer">Cash Drawer &amp; Balance</a><a class="admin-shortcut admin-shortcut-primary" href="dashboard.php?tab=cash-audit#expense-submission">Expense Records</a><a class="admin-shortcut" href="dashboard.php?tab=inventory#stock-records">Inventory Records</a></div>
          <button class="admin-notification-button" type="button" aria-label="Notifications"><img src="../../assets/img/icons/bell.svg" alt=""></button>
          <div class="admin-topbar-divider d-none d-sm-block"></div>
          <div class="admin-profile"><span class="admin-avatar">A</span><span class="admin-profile-copy d-none d-sm-inline"><strong><?= ($adminRole ?? 'admin') === 'staff' ? 'Front Desk Staff' : 'Administrator' ?></strong></span></div>
        </div>
      </header>

      <main class="admin-content" id="main-content">
<?php
return ['activeTab' => $activeTab, 'pageTitle' => $pageTitle, 'iconPaths' => $iconPaths];
?>
