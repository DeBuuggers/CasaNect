<?php
$adminTabs = [
  'dashboard' => 'Dashboard',
  'reservations' => 'Reservations & Billing',
  'rooms' => 'Rooms',
  'guests' => 'Guests',
  'inventory' => 'Inventory',
  'cash-audit' => 'Cash & Audit Trails',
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
  <?php endif; ?>
  <?php // Load service adapters in dependency order. Each controller guards its own page root.
  foreach (['reservations-billing', 'rooms', 'guests', 'inventory', 'staff-access', 'cash-audit'] as $module): ?>
  <script src="../../assets/js/<?= $module ?>.js?v=<?= filemtime(__DIR__ . '/../assets/js/' . $module . '.js') ?>" defer></script>
  <?php endforeach; ?>
  <script src="../../assets/js/admin-account.js?v=<?= filemtime(__DIR__ . '/../assets/js/admin-account.js') ?>" defer></script>
  <script src="../../assets/js/notifications.js?v=<?= filemtime(__DIR__ . '/../assets/js/notifications.js') ?>" defer></script>
</head>
<body class="admin-portal">
  <div class="admin-app" data-admin-app>
    <aside class="admin-sidebar" aria-label="Admin navigation">
      <a class="admin-sidebar-brand" href="dashboard.php" aria-label="CasaEskenita dashboard"><img src="../../assets/img/logo/casaeskenita_icon.png" alt="CasaEskenita" height="34"></a>
      <nav class="admin-nav" aria-label="Admin sections">
        <?php foreach ($adminTabs as $key => $label): ?>
          <a class="admin-nav-link<?= $activeTab === $key ? ' is-active' : '' ?>" href="<?= $adminRoutes[$key] ?? 'dashboard.php?tab=' . rawurlencode($key) ?>"<?= $activeTab === $key ? ' aria-current="page"' : '' ?> title="<?= htmlspecialchars($label, ENT_QUOTES, 'UTF-8') ?>">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><?= $iconPaths[$key] ?></svg><span><?= htmlspecialchars(['reservations'=>'Reservations', 'cash-audit'=>'Cash & Audit', 'staff'=>'Staff & Access'][$key] ?? $label, ENT_QUOTES, 'UTF-8') ?></span>
          </a>
        <?php endforeach; ?>
      </nav>
      <div class="admin-sidebar-bottom"><a class="admin-signout" data-admin-logout href="admin-login.php" title="Logout"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></svg><span>Logout</span></a></div>
    </aside>

    <div class="admin-main-column">
      <header class="admin-topbar">
        <div class="admin-topbar-start">
          <h1 class="admin-topbar-title"><?= htmlspecialchars($pageTitle, ENT_QUOTES, 'UTF-8') ?></h1>
        </div>
        <div class="admin-topbar-actions">
          <form class="admin-global-search d-none d-lg-flex" action="reservations-billing.php" role="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg><input type="search" name="search" aria-label="Search room, guest or booking" placeholder="Search room, guest, booking..."></form>
          <button type="button" class="admin-notification-button" id="admin-notification-bell" aria-controls="admin-notifications" aria-expanded="false" aria-haspopup="dialog" aria-label="Notifications"><img src="../../assets/img/icons/bell.svg" alt=""><span id="admin-notification-badge" hidden></span></button>
          <div class="admin-topbar-divider d-none d-sm-block"></div>
          <div class="admin-account">
            <button type="button" class="admin-profile" id="admin-account-trigger" aria-expanded="false" aria-controls="admin-account-menu" aria-label="Account and staff handover"><span class="admin-avatar">MS</span><span class="admin-profile-copy d-none d-sm-inline"><strong>Maria Santos</strong><small data-admin-profile-role>Front Desk Staff</small></span><svg class="admin-account-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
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
        <div class="notification-drawer-toolbar"><div class="notification-segments" role="group" aria-label="Notification status"><button type="button" data-notification-view="unread" aria-pressed="true">Unread</button><button type="button" data-notification-view="all" aria-pressed="false">All</button></div><button type="button" data-notification-read-all>Mark All Read</button></div>
        <div class="notification-categories" id="admin-notification-categories" role="group" aria-label="Notification categories"></div>
        <p id="admin-notification-error" role="alert" hidden></p>
        <div class="notification-drawer-list" id="admin-notification-list" aria-label="Operational notifications"></div>
      </dialog>
      <main class="admin-content" id="main-content">
        <div class="admin-toast-stack" id="admin-toast-stack" aria-live="polite" aria-atomic="false"></div>
        <?php
        $quickGuides = [
          'reservations' => ['Billing, inspection and receipts', 'Verify payment evidence before confirming funds. A checkout needs a completed room inspection and a fully settled balance. Record missing items and a transfer reason before applying changes. Digital receipts have no receipt fee; physical receipts add the configured receipt fee shown in the folio. Review the itemized charges and discount before collecting payment.'],
          'rooms' => ['Room status and turnover', 'A checkout returns the room to For Cleaning. Complete every essential turnover checklist item before releasing it as Available. Out of Service requires a maintenance reason. Physical status changes do not check guests in or out; use Reservations for guest movements.'],
          'cash-audit' => ['Cash handover and end-of-day checks', 'Each staff member can have one open cash shift. Count physical cash only; card and QRPh payments do not belong in the drawer. If the count differs from the expected cash, enter a discrepancy reason. Close every shift and review pending expenses for the selected business date before locking it. Only a Super Admin can begin a recorded lock override, with a reason.'],
          'staff' => ['Staff permissions and account care', 'Front Desk Staff can manage daily operations and their own contact details and password. Managers can review cash exceptions and expenses. Owners and Super Admins manage personnel and view audit history. Only a Super Admin can administer another Super Admin account. The last active Super Admin cannot be deactivated or demoted.'],
        ];
        if (isset($quickGuides[$activeTab])): ?>
        <details class="admin-quick-guide"><summary>Quick Guide <span><?= htmlspecialchars($quickGuides[$activeTab][0], ENT_QUOTES, 'UTF-8') ?></span></summary><p><?= htmlspecialchars($quickGuides[$activeTab][1], ENT_QUOTES, 'UTF-8') ?></p></details>
        <?php endif; ?>
<?php
return ['activeTab' => $activeTab, 'pageTitle' => $pageTitle, 'iconPaths' => $iconPaths];
?>
