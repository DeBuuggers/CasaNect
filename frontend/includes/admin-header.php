<?php
$adminTabs = [
  'dashboard' => 'Dashboard',
  'reservations' => 'Reservations & Billing',
  'rooms' => 'Rooms',
  'guests' => 'Guests',
  'inventory' => 'Inventory',
  'cash-audit' => 'Cash Drawer & Activity Log',
  'staff' => 'Staff & Access Control',
];
if (($adminRole ?? 'admin') === 'staff') {
  $adminTabs['cash-audit'] = 'Cash & Expenses';
}
$activeTab = $activeTab ?? 'dashboard';
if (!is_string($activeTab) || !isset($adminTabs[$activeTab])) {
  $activeTab = 'dashboard';
}
$pageTitle = $adminTabs[$activeTab];
$adminRoutes = ['dashboard' => 'dashboard.php', 'reservations' => 'reservations-billing.php', 'rooms' => 'rooms.php', 'guests' => 'guests.php', 'inventory' => 'inventory.php', 'cash-audit' => 'cash-audit.php', 'staff' => 'staff-access.php'];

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
  <?php endif; ?>
  <?php if ($activeTab === 'dashboard'): ?>
  <link href="../../assets/css/admin-dashboard.css?v=<?= filemtime(__DIR__ . '/../assets/css/admin-dashboard.css') ?>" rel="stylesheet">
  <?php endif; ?>
  <?php // Load service adapters in dependency order. Each controller guards its own page root.
  foreach (['reservations-billing', 'rooms', 'guests', 'inventory', 'staff-access', 'cash-audit'] as $module): ?>
  <script src="../../assets/js/<?= $module ?>.js?v=<?= filemtime(__DIR__ . '/../assets/js/' . $module . '.js') ?>" defer></script>
  <?php endforeach; ?>
  <script src="../../assets/js/admin-account.js?v=<?= filemtime(__DIR__ . '/../assets/js/admin-account.js') ?>" defer></script>
  <script src="../../assets/js/notifications.js?v=<?= filemtime(__DIR__ . '/../assets/js/notifications.js') ?>" defer></script>
</head>
<body class="admin-portal<?= $activeTab === 'dashboard' ? ' admin-dashboard-page' : '' ?>">
  <div class="admin-app" data-admin-app>
    <div class="admin-main-column">
      <header class="admin-topbar admin-horizontal-header">
        <a class="admin-horizontal-brand" href="dashboard.php" aria-label="CasaEskenita dashboard"><span class="admin-brand-mark"><img src="../../assets/img/logo/casaeskenita_icon.png" alt="CasaEskenita" height="34"></span></a>
      <nav class="admin-nav admin-horizontal-nav" aria-label="Admin sections">
        <?php foreach ($adminTabs as $key => $label): ?>
          <a class="admin-nav-link<?= $activeTab === $key ? ' is-active' : '' ?>" href="<?= $adminRoutes[$key] ?? 'dashboard.php?tab=' . rawurlencode($key) ?>"<?= $activeTab === $key ? ' aria-current="page"' : '' ?> title="<?= htmlspecialchars($label, ENT_QUOTES, 'UTF-8') ?>">
            <span><?= htmlspecialchars(['reservations'=>'Reservations', 'cash-audit'=>'Cash & Expenses', 'staff'=>'Staff Access'][$key] ?? $label, ENT_QUOTES, 'UTF-8') ?></span>
          </a>
        <?php endforeach; ?>
      </nav>
        <div class="admin-topbar-actions">
          <form class="admin-global-search" action="reservations-billing.php" role="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg><input type="search" name="search" aria-label="Search room, guest or booking" placeholder="Search..."></form>
          <button type="button" class="admin-notification-button" id="admin-notification-bell" aria-controls="admin-notifications" aria-expanded="false" aria-haspopup="dialog" aria-label="Notifications"><span class="admin-icon icon-bell" aria-hidden="true"></span><span>Notifications</span><span id="admin-notification-badge" hidden></span></button>
          <div class="admin-topbar-divider d-none d-sm-block"></div>
          <div class="admin-account">
            <button type="button" class="admin-profile" id="admin-account-trigger" aria-expanded="false" aria-controls="admin-account-menu" aria-label="Account and staff handover"><span class="admin-avatar">MS</span><span class="admin-profile-copy d-none d-sm-inline"><strong>Maria Santos</strong><small data-admin-profile-role>Front Desk Staff</small></span></button>
            <div class="admin-account-menu" id="admin-account-menu" aria-label="Account and staff handover" hidden>
              <div class="admin-account-summary"><strong id="admin-account-name"></strong><small id="admin-account-email"></small><div class="d-flex flex-wrap gap-2 mt-2"><span class="admin-account-pill" id="admin-account-role"></span><span class="admin-account-pill" id="admin-account-shift"></span></div></div>
              <p class="admin-account-label" id="admin-account-switch-label">SWITCH ACTIVE STAFF</p>
              <div id="admin-account-staff" role="group" aria-labelledby="admin-account-switch-label"></div>
              <div class="admin-account-links"><a href="staff-access.php?account=profile">My Profile &amp; Contact</a><a href="staff-access.php?account=password">Change Password</a><a href="cash-audit.php#cash-drawer">Cash Drawer Handover</a></div>
              <div class="admin-account-footer"><button type="button" data-admin-logout>Log Out</button></div>
              <p id="admin-account-error" role="alert" hidden></p>
            </div>
          </div>
        </div>
      </header>

      <dialog id="admin-logout-dialog" aria-labelledby="admin-logout-title"><h2 id="admin-logout-title">Your cash drawer is still open</h2><p>Review and close your cash shift before handing over to the next staff member.</p><div class="d-flex flex-wrap gap-2"><a class="admin-account-primary" href="cash-audit.php#cash-drawer">Go to Cash Drawer</a><button type="button" id="admin-logout-anyway">Log Out Anyway</button><button type="button" id="admin-logout-cancel">Cancel</button></div></dialog>
      <dialog class="admin-notifications" id="admin-notifications" aria-labelledby="admin-notifications-title">
        <div class="notification-drawer-heading"><div><p class="notification-eyebrow">PROPERTY UPDATES</p><h2 id="admin-notifications-title">Notifications</h2><p id="admin-notification-summary" role="status"></p></div><button type="button" data-notification-close aria-label="Close notifications">&times;</button></div>
        <div class="notification-drawer-toolbar"><div class="notification-segments" role="group" aria-label="Notification status"><button type="button" data-notification-view="unread" aria-pressed="true">Unread</button><button type="button" data-notification-view="all" aria-pressed="false">All</button></div><button type="button" data-notification-read-all>Mark All as Read</button></div>
        <div class="notification-categories" id="admin-notification-categories" role="group" aria-label="Notification categories"></div>
        <p id="admin-notification-error" role="alert" hidden></p>
        <div class="notification-drawer-list" id="admin-notification-list" aria-label="Operational notifications"></div>
      </dialog>
      <main class="admin-content" id="main-content">
        <div class="admin-toast-stack" id="admin-toast-stack" aria-live="polite" aria-atomic="false"></div>
<?php
return ['activeTab' => $activeTab, 'pageTitle' => $pageTitle];
?>
