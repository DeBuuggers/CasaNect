<?php
require_once __DIR__ . '/../../backend/helpers/session.php';
require_once __DIR__ . '/../../backend/config/connect.php';
start_app_session();
header('Cache-Control: no-store, private');
$adminUser = $_SESSION['user'] ?? null;
if (!is_array($adminUser) || !isset($adminUser['user_id']) || !in_array($adminUser['role_name'] ?? '', ['staff', 'manager', 'owner', 'super_admin'], true)) {
  header('Location: admin-login.php');
  exit;
}
try {
  $adminUser = with_database_role($adminUser['role_name'], function (PDO $db) use ($adminUser) {
    $stmt = $db->prepare('SELECT * FROM casanect.fn_get_user_profile(CAST(? AS bigint), NULL)');
    $stmt->execute([$adminUser['user_id']]);
    return $stmt->fetch(PDO::FETCH_ASSOC);
  });
  if (!$adminUser) throw new UnexpectedValueException('Account not found');
  $_SESSION['user'] = $adminUser;
} catch (PDOException $e) {
  if ($e->getCode() !== '42501') {
    error_log('Admin session check failed: ' . $e->getMessage());
    http_response_code(503);
    exit('The admin portal is temporarily unavailable.');
  }
  clear_app_session();
  header('Location: admin-login.php');
  exit;
} catch (UnexpectedValueException $e) {
  clear_app_session();
  header('Location: admin-login.php');
  exit;
} catch (Throwable $e) {
  error_log('Admin session check failed: ' . $e->getMessage());
  http_response_code(503);
  exit('The admin portal is temporarily unavailable.');
}
$adminRole = $adminUser['role_name'];
if (($activeTab ?? '') === 'staff' && $adminRole !== 'super_admin') {
  http_response_code(403);
  exit('You do not have access to staff management.');
}
$adminName = trim($adminUser['first_name'] . ' ' . $adminUser['last_name']);
$roleLabels = ['staff' => 'Front Desk Staff', 'manager' => 'Manager', 'owner' => 'Owner', 'super_admin' => 'Super Admin'];
$adminTabs = [
  'dashboard' => 'Dashboard',
  'reservations' => 'Reservations & Billing',
  'rooms' => 'Rooms',
  'guests' => 'Guests',
  'inventory' => 'Inventory',
  'cash-audit' => 'Cash Drawer & Activity Log',
  'staff' => 'Staff & Access Control',
];
if ($adminRole !== 'super_admin') unset($adminTabs['staff']);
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
  <link href="../../assets/css/admin-client-theme.css?v=<?= filemtime(__DIR__ . '/../assets/css/admin-client-theme.css') ?>" rel="stylesheet">
  <?php
  foreach (['reservations-billing', 'rooms', 'guests', 'inventory', 'staff-access', 'cash-audit'] as $module): ?>
    <script src="../../assets/js/<?= $module ?>.js?v=<?= filemtime(__DIR__ . '/../assets/js/' . $module . '.js') ?>" defer></script>
  <?php endforeach; ?>
  <script src="../../assets/js/admin-account.js?v=<?= filemtime(__DIR__ . '/../assets/js/admin-account.js') ?>" defer></script>
  <script src="../../assets/js/admin-navbar.js?v=<?= filemtime(__DIR__ . '/../assets/js/admin-navbar.js') ?>" defer></script>
  <script src="../../assets/js/logout.js?v=<?= filemtime(__DIR__ . '/../assets/js/logout.js') ?>" defer></script>
  <script src="../../assets/js/account.js?v=<?= filemtime(__DIR__ . '/../assets/js/account.js') ?>" defer></script>
  <script src="../../assets/js/notifications.js?v=<?= filemtime(__DIR__ . '/../assets/js/notifications.js') ?>" defer></script>
</head>

<body class="admin-portal<?= $activeTab === 'dashboard' ? ' admin-dashboard-page' : '' ?>">
  <div class="admin-app" data-admin-app>
    <div class="admin-main-column">
      <header class="admin-topbar admin-horizontal-header">
        <a class="admin-horizontal-brand" href="dashboard.php" aria-label="CasaNect dashboard"><span class="admin-brand-mark"><img src="../../assets/img/logo/CasaNect.png" alt="CasaNect"></span></a>
        <button class="admin-nav-toggle d-lg-none" type="button" data-bs-toggle="collapse" data-bs-target="#admin-navigation" aria-controls="admin-navigation" aria-expanded="false" aria-label="Toggle navigation" hidden><span></span><span></span><span></span></button>
        <nav class="admin-nav admin-horizontal-nav collapse d-lg-flex" id="admin-navigation" aria-label="Admin sections">
          <?php foreach ($adminTabs as $key => $label): ?>
            <a class="admin-nav-link<?= $activeTab === $key ? ' is-active' : '' ?>" href="<?= $adminRoutes[$key] ?? 'dashboard.php?tab=' . rawurlencode($key) ?>" <?= $activeTab === $key ? ' aria-current="page"' : '' ?> title="<?= htmlspecialchars($label, ENT_QUOTES, 'UTF-8') ?>">
              <span><?= htmlspecialchars(['reservations' => 'Reservations', 'cash-audit' => 'Cash & Expenses', 'staff' => 'Staff Access'][$key] ?? $label, ENT_QUOTES, 'UTF-8') ?></span>
            </a>
          <?php endforeach; ?>
        </nav>
        <div class="admin-topbar-actions">
          <form class="admin-global-search" action="reservations-billing.php" role="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
              <circle cx="10" cy="10" r="6" />
              <path d="m15 15 5 5" />
            </svg><input type="search" name="search" aria-label="Search room, guest or booking" placeholder="Search"></form>
          <button type="button" class="admin-notification-button" id="admin-notification-bell" aria-controls="admin-notifications" aria-expanded="false" aria-haspopup="dialog" aria-label="Notifications"><span class="admin-icon icon-bell" aria-hidden="true"></span><span>Notifications</span><span id="admin-notification-badge" hidden></span></button>
          <div class="admin-account">
            <button type="button" class="admin-profile" id="admin-account-trigger" aria-expanded="false" aria-controls="admin-account-menu" aria-label="Account menu"><span class="admin-profile-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"></circle><path d="M5 21v-2a7 7 0 0 1 14 0v2"></path></svg></span><span class="admin-profile-copy d-none d-sm-inline"><strong><?= htmlspecialchars($adminName, ENT_QUOTES, 'UTF-8') ?></strong><small data-admin-profile-role><?= htmlspecialchars($roleLabels[$adminRole], ENT_QUOTES, 'UTF-8') ?></small></span></button>
            <div class="admin-account-menu" id="admin-account-menu" aria-label="Account and staff handover" hidden>
              <div class="admin-account-summary"><span class="admin-account-avatar" aria-hidden="true"><?= htmlspecialchars(mb_strtoupper(mb_substr($adminName, 0, 1)), ENT_QUOTES, 'UTF-8') ?></span><div class="admin-account-summary-copy"><strong><?= htmlspecialchars($adminName, ENT_QUOTES, 'UTF-8') ?></strong><small><?= htmlspecialchars($adminUser['email'] ?? $adminUser['phone'] ?? '', ENT_QUOTES, 'UTF-8') ?></small>
                <div class="d-flex flex-wrap gap-2 mt-2"><span class="admin-account-pill"><?= htmlspecialchars($roleLabels[$adminRole], ENT_QUOTES, 'UTF-8') ?></span></div>
              </div></div>
              <div class="admin-account-links"><button type="button" data-account-open="profile"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg>My Profile</button><button type="button" data-account-open="password"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3"/></svg>Change Password</button></div>
              <div class="admin-account-footer">
                <form class="logout-form" method="post" action="../../../backend/api/auth.php"><input type="hidden" name="action" value="logout"><input type="hidden" name="csrf" value="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>"><button type="submit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 17v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2M14 16l4-4-4-4M18 12H8"/></svg>Log Out</button></form>
              </div>
              <p id="admin-account-error" role="alert" hidden></p>
            </div>
          </div>
        </div>
      </header>

      <dialog id="account-dialog" aria-labelledby="account-dialog-title" class="p-4 rounded border-0">
        <h2 id="account-dialog-title">My account</h2>
        <section data-account-section="profile" hidden>
          <h3>My Profile</h3>
          <form data-account-profile>
            <input type="hidden" name="csrf" value="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>">
            <label class="form-label">First name<input class="form-control" name="first_name" maxlength="100" required></label>
            <label class="form-label">Last name<input class="form-control" name="last_name" maxlength="100" required></label>
            <label class="form-label">Email address (optional)<input class="form-control" type="email" name="email"></label>
            <label class="form-label">Phone number<input class="form-control" name="phone" type="tel" inputmode="numeric" pattern="[0-9]{11}" maxlength="11" required></label>
            <p role="status"></p><button type="submit" class="btn btn-success">Save changes</button>
          </form>
        </section>
        <section data-account-section="password" hidden>
          <h3>Change Password</h3>
          <p>Use at least 8 characters, one uppercase letter, and one special character.</p>
          <form data-account-password>
            <input type="hidden" name="csrf" value="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>">
            <label class="form-label">Current password<input class="form-control" name="current_password" type="password" autocomplete="current-password" required></label>
            <label class="form-label">New password<input class="form-control" name="new_password" type="password" autocomplete="new-password" required></label>
            <label class="form-label">Confirm password<input class="form-control" name="confirm_password" type="password" autocomplete="new-password" required></label>
            <p role="status"></p><button type="submit" class="btn btn-success">Change password</button>
          </form>
        </section>
        <button type="button" class="btn btn-outline-secondary mt-3" data-account-close>Close</button>
      </dialog>

      <dialog class="admin-notifications" id="admin-notifications" data-user-id="<?= htmlspecialchars((string) $adminUser['user_id'], ENT_QUOTES, 'UTF-8') ?>" data-csrf="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>" aria-labelledby="admin-notifications-title">
        <div class="notification-drawer-heading">
          <div>
            <p class="notification-eyebrow">STAY IN THE LOOP</p>
            <h2 id="admin-notifications-title">Notifications</h2>
          </div><button type="button" data-notification-close aria-label="Close notifications">&times;</button>
        </div>
        <div class="notification-drawer-toolbar">
          <span id="admin-notification-summary" role="status"></span><div class="admin-notification-toolbar-actions"><button type="button" data-notification-read-all>Mark All Read</button><button type="button" data-notification-delete-all>Delete All</button></div>
        </div>
        <div class="notification-categories" id="admin-notification-categories" role="group" aria-label="Notification categories"></div>
        <p id="admin-notification-error" role="alert" hidden></p>
        <div class="notification-drawer-list" id="admin-notification-list" aria-label="Operational notifications"></div>
      </dialog>
      <main class="admin-content" id="main-content">
        <div class="admin-toast-stack" id="admin-toast-stack" aria-live="polite" aria-atomic="false"></div>
        <?php
        return ['activeTab' => $activeTab, 'pageTitle' => $pageTitle, 'firstName' => $adminUser['first_name']];
        ?>
