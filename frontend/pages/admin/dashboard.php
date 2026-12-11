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
$requestedTab = $_GET['tab'] ?? 'dashboard';
$activeTab = is_string($requestedTab) && isset($adminTabs[$requestedTab]) ? $requestedTab : 'dashboard';
$pageTitle = $adminTabs[$activeTab];
$rooms = [
  ['101', 'Standard Deluxe', 'Occupied', 'Sample guest', 'Check-in 2:00 PM | Checkout 12:00 NN'],
  ['102', 'Standard Room', 'Available', '', 'Ready for next stay'],
  ['103', 'Standard Deluxe', 'For Cleaning', 'Sample guest', 'Checkout 11:30 AM | Cleaning pending'],
  ['104', 'Standard Room', 'Available', '', 'Ready for next stay'],
  ['108', 'Garden Suite', 'Out of Service', '', 'Sample maintenance hold'],
  ['201', 'Standard Room', 'Occupied', 'Sample guest', 'Check-in 3:15 PM | Checkout 12:00 NN'],
  ['202', 'Standard Room', 'For Cleaning', 'Sample guest', 'Checkout 10:45 AM | Cleaning pending'],
  ['203', 'Standard Room', 'Available', '', 'Ready for next stay'],
];
$iconPaths = [
  'dashboard' => '<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="4" rx="1.2"/><rect x="14" y="10" width="7" height="11" rx="1.4"/><rect x="3" y="13" width="7" height="8" rx="1.4"/>',
  'reservations' => '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M7 14h4M7 17h7"/>',
  'rooms' => '<path d="M3 20V8l9-5 9 5v12M3 12h18M6 20v-5h12v5"/>',
  'inventory' => '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
  'cash-audit' => '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M7 5V3h10v2M3 10h18M8 15h3M16 14v3"/>',
  'guests' => '<path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  'staff' => '<path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M19 8v6M16 11h6"/>',
];
$count = array_count_values(array_column($rooms, 2));
$occupied = $count['Occupied'] ?? 0;
$available = $count['Available'] ?? 0;
$cleaning = $count['For Cleaning'] ?? 0;
$outOfService = $count['Out of Service'] ?? 0;
$roomTotal = count($rooms);
$occupancyRate = (int) round($occupied / max($roomTotal, 1) * 100);
$readinessRate = (int) round($available / max($roomTotal, 1) * 100);
$revenue = ['total' => 12450, 'rooms' => 11850, 'addons' => 600];
$revenueRoomShare = (int) round($revenue['rooms'] / max($revenue['total'], 1) * 100);
$revenueAddonShare = 100 - $revenueRoomShare;
$stockItems = [['Toiletries', 12, 20], ['Room linens', 8, 12], ['Bottled water', 6, 18]];
$notices = [
  ['high', 'Room turnover needs attention', 'Room 103 is marked for cleaning after checkout.', '10 min ago'],
  ['medium', 'Inventory stock is running low', 'Toiletries and room linens are below suggested levels.', '32 min ago'],
  ['low', 'Cash drawer closeout reminder', 'Review the drawer summary before end of shift.', '1 hr ago'],
];
$performance = [['Standard Deluxe', '101, 103', 75, 68], ['Standard Room', '102, 104, 201–203', 60, 54], ['Garden Suite', '108', 50, 42]];
// Preview adapters: replace these arrays with database results when a backend is available.
// Sources: fn_get_occupancy_by_day, fn_get_daily_revenue, fn_get_room_performance.
$trendSets = [
  'daily' => ['labels' => ['8a', '10a', '12p', '2p', '4p', '6p', '8p'], 'counts' => [2, 3, 4, 3, 5, 6, $occupied]],
  'weekly' => ['labels' => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], 'counts' => [3, 4, 3, 5, 6, 7, $occupied]],
  'monthly' => ['labels' => ['Week 1', 'Week 2', 'Week 3', 'Week 4'], 'counts' => [4, 4, 5, $occupied]],
];
foreach ($trendSets as &$trendSet) {
  $trendSet['values'] = array_map(static fn (int $count): float => $count / max($roomTotal, 1) * 100, $trendSet['counts']);
  $trendSet['totalRooms'] = $roomTotal;
}
unset($trendSet);
$formatPeso = static fn (int $amount): string => '₱' . number_format($amount);
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#1f3b2c">
  <title><?= htmlspecialchars($pageTitle, ENT_QUOTES, 'UTF-8') ?> | Casa Eskenita Admin</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="../../assets/css/fonts.css" rel="stylesheet">
  <link href="../../assets/css/global.css" rel="stylesheet">
  <link href="../../assets/css/admin.css" rel="stylesheet">
  <script src="../../assets/js/admin.js" defer></script>
</head>
<body class="admin-portal">
  <div class="admin-app row g-0" data-admin-app>
    <aside class="admin-sidebar d-none d-lg-flex" aria-label="Admin navigation">
      <nav class="admin-nav" aria-label="Admin sections">
        <?php foreach ($adminTabs as $key => $label): ?>
          <a class="admin-nav-link<?= $activeTab === $key ? ' is-active' : '' ?>" href="dashboard.php?tab=<?= rawurlencode($key) ?>"<?= $activeTab === $key ? ' aria-current="page"' : '' ?> title="<?= htmlspecialchars($label, ENT_QUOTES, 'UTF-8') ?>">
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
          <a class="admin-nav-link<?= $activeTab === $key ? ' is-active' : '' ?>" href="dashboard.php?tab=<?= rawurlencode($key) ?>"<?= $activeTab === $key ? ' aria-current="page"' : '' ?> data-bs-dismiss="offcanvas">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><?= $iconPaths[$key] ?></svg><span><?= htmlspecialchars($label, ENT_QUOTES, 'UTF-8') ?></span>
          </a>
        <?php endforeach; ?>
      </nav>
      <div class="admin-sidebar-bottom"><a class="admin-signout" href="admin-login.php" data-bs-dismiss="offcanvas"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></svg><span>Sign out</span></a></div>
    </aside>

    <div class="admin-main-column col-12">
      <header class="admin-topbar">
        <div class="admin-topbar-start">
          <button class="admin-menu-toggle d-lg-none" type="button" data-bs-toggle="offcanvas" data-bs-target="#admin-sidebar" aria-controls="admin-sidebar" aria-label="Open navigation"><span></span><span></span><span></span></button>
          <a class="admin-topbar-brand" href="dashboard.php" aria-label="Casa Eskenita Admin dashboard"><img src="../../assets/img/logo/casaeskenita_icon.png" alt="Casa Eskenita"></a>
        </div>
        <div class="admin-topbar-actions">
          <div class="bento-header-actions"><a class="admin-shortcut" href="dashboard.php?tab=cash-audit#cash-drawer">Cash Drawer</a><a class="admin-shortcut admin-shortcut-primary" href="dashboard.php?tab=cash-audit#expense-submission">Expense Submission</a></div>
          <button class="admin-notification-button" type="button" aria-label="Notifications"><img src="../../assets/img/icons/imgIcon4.svg" alt=""></button>
          <div class="admin-topbar-divider d-none d-sm-block"></div>
          <div class="admin-profile"><span class="admin-avatar">A</span><span class="admin-profile-copy d-none d-sm-inline"><strong>Administrator</strong></span></div>
        </div>
      </header>

      <main class="admin-content" id="main-content">
        <?php if ($activeTab === 'dashboard'): ?>
          <section class="admin-page-heading flex-column flex-md-row align-items-start align-items-md-end">
            <div><p class="admin-eyebrow">CASA ESKENITA</p><h1>Good day, <em>Admin.</em></h1><p class="admin-page-intro">A quick view of today's property activity.</p></div>
            <div class="admin-heading-actions flex-row align-items-center flex-wrap"><span class="admin-sample-label">Preview data</span><div class="admin-date-chip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg><span><?= date('D, M j, Y') ?></span></div></div>
          </section>

          <div class="dashboard-bento">
            <section class="bento-kpis" aria-label="Property key performance indicators">
              <article class="bento-card bento-kpi"><span class="bento-icon" aria-hidden="true"><?= '<svg viewBox="0 0 24 24">' . $iconPaths['rooms'] . '</svg>' ?></span><div><h2>Today's Occupancy</h2><strong><?= $occupancyRate ?>%</strong><p><?= $occupied ?> of <?= $roomTotal ?> rooms occupied</p></div></article>
              <article class="bento-card bento-kpi"><span class="bento-icon" aria-hidden="true">&#8369;</span><div><h2>Daily Revenue</h2><strong><?= $formatPeso($revenue['total']) ?></strong><p>Rooms <?= $formatPeso($revenue['rooms']) ?> | Add-ons <?= $formatPeso($revenue['addons']) ?></p></div></article>
              <article class="bento-card bento-kpi"><span class="bento-icon" aria-hidden="true"><?= '<svg viewBox="0 0 24 24">' . $iconPaths['inventory'] . '</svg>' ?></span><div><h2>Low-Stock Items</h2><strong><?= count($stockItems) ?></strong><p>Items below reorder level</p></div></article>
            </section>

            <section class="bento-room-board" aria-labelledby="room-board-title">
              <div class="bento-heading"><div><p class="admin-card-kicker">AT A GLANCE</p><h2 id="room-board-title">Room status board</h2><p>All <?= $roomTotal ?> rooms | Preview data</p></div><a class="admin-text-link" href="dashboard.php?tab=rooms">View rooms &rarr;</a></div>
              <div class="bento-rooms">
                <?php foreach ($rooms as [$roomNumber, $roomType, $roomStatus, $guest, $stay]): ?>
                  <?php $statusClass = strtolower(str_replace(' ', '-', $roomStatus)); ?>
                  <article class="bento-card bento-room status-<?= htmlspecialchars($statusClass, ENT_QUOTES, 'UTF-8') ?>">
                    <div class="bento-room-heading"><h3>Room <?= htmlspecialchars($roomNumber, ENT_QUOTES, 'UTF-8') ?></h3><p><?= htmlspecialchars($roomType, ENT_QUOTES, 'UTF-8') ?></p></div>
                    <div class="bento-room-center"><strong><?= htmlspecialchars($guest !== '' ? $guest : ($roomStatus === 'Available' ? 'Ready for guests' : 'Maintenance hold'), ENT_QUOTES, 'UTF-8') ?></strong><span class="bento-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><?= $iconPaths[$roomStatus === 'Occupied' ? 'guests' : 'rooms'] ?></svg></span></div>
                    <div class="bento-room-footer"><span class="bento-status"><?= htmlspecialchars($roomStatus, ENT_QUOTES, 'UTF-8') ?></span><p><?= htmlspecialchars($stay, ENT_QUOTES, 'UTF-8') ?></p></div>
                  </article>
                <?php endforeach; ?>
              </div>
            </section>

            <section class="bento-card property-analytics" aria-labelledby="trends-title">
              <div class="bento-heading analytics-heading">
                <div><p class="admin-card-kicker">PROPERTY ANALYTICS</p><h2 id="trends-title">Occupancy &amp; Revenue Trends</h2><p>A considered view of your property | Preview data</p></div>
                <div class="analytics-periods" role="group" aria-label="Occupancy trend period">
                  <?php foreach (['daily', 'weekly', 'monthly'] as $period): ?><button type="button" data-trend-period="<?= $period ?>" class="<?= $period === 'daily' ? 'is-active' : '' ?>" aria-pressed="<?= $period === 'daily' ? 'true' : 'false' ?>"><?= ucfirst($period) ?></button><?php endforeach; ?>
                </div>
              </div>
              <script type="application/json" id="dashboard-trends"><?= json_encode($trendSets, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?></script>
              <div class="analytics-layout">
                <div class="analytics-trend">
                  <div class="analytics-chart-caption"><span>Room occupancy</span><span data-trend-caption>Daily view</span></div>
                  <div class="editorial-chart" data-trend-chart>
                    <div class="editorial-axis" aria-hidden="true"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span></div>
                    <div class="editorial-plot"><div class="editorial-grid" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
                      <div class="editorial-bars" data-chart-bars>
                        <?php foreach ($trendSets['daily']['labels'] as $index => $label): ?>
                          <?php $value = $trendSets['daily']['values'][$index]; $roomCount = $trendSets['daily']['counts'][$index]; ?>
                          <div class="editorial-column"><button class="editorial-bar" type="button" style="height:<?= $value ?>%" aria-label="<?= $label ?>: <?= $value ?>% occupancy, <?= $roomCount ?> of <?= $roomTotal ?> rooms"><span class="editorial-tooltip"><?= $label ?><strong><?= $value ?>% occupancy</strong><?= $roomCount ?> of <?= $roomTotal ?> rooms</span></button><span class="editorial-label"><?= $label ?></span></div>
                        <?php endforeach; ?>
                      </div>
                    </div>
                  </div>
                  <p class="analytics-footnote">Hover, focus or tap a bar to explore occupancy.</p>
                </div>
                <aside class="analytics-breakdown" aria-label="Revenue and room performance">
                  <section aria-labelledby="revenue-split-title">
                    <div class="analytics-panel-heading"><h3 id="revenue-split-title">Revenue split</h3><span>Today</span></div>
                    <strong class="analytics-revenue-total"><?= $formatPeso($revenue['total']) ?></strong>
                    <div class="analytics-split" role="img" aria-label="Room revenue <?= $formatPeso($revenue['rooms']) ?>; add-ons <?= $formatPeso($revenue['addons']) ?>"><span style="width:<?= $revenueRoomShare ?>%"></span></div>
                    <div class="analytics-revenue-labels"><div><span>Room Revenue</span><strong><?= $formatPeso($revenue['rooms']) ?></strong></div><div><span>Add-ons</span><strong><?= $formatPeso($revenue['addons']) ?></strong></div></div>
                  </section>
                  <section class="analytics-ranking" aria-labelledby="performers-title">
                    <div class="analytics-panel-heading"><h3 id="performers-title">Top-performing rooms</h3><span>Occupancy</span></div>
                    <?php foreach ($performance as $index => [$type, $numbers, $rate, $unused]): ?>
                      <article class="analytics-performer"><span class="analytics-rank"><?= sprintf('%02d', $index + 1) ?></span><div class="analytics-performer-copy"><div><h4><?= htmlspecialchars($type, ENT_QUOTES, 'UTF-8') ?></h4><strong><?= $rate ?>%</strong></div><p>Rooms <?= htmlspecialchars($numbers, ENT_QUOTES, 'UTF-8') ?></p><div class="analytics-progress" role="img" aria-label="<?= $rate ?>% occupancy"><span style="width:<?= $rate ?>%"></span></div></div></article>
                    <?php endforeach; ?>
                  </section>
                </aside>
              </div>
            </section>

            <section class="bento-card bento-alerts" aria-labelledby="alerts-title"><div class="bento-heading"><div><p class="admin-card-kicker">FRONT DESK</p><h2 id="alerts-title">Live operational alerts</h2><p>Preview alerts | Actions apply to this page only</p></div><div class="bento-alert-actions"><span class="admin-unread-count" aria-live="polite"></span><button class="admin-text-button" type="button" data-mark-all-read>Mark all read</button></div></div>
              <div data-preview-notices><?php foreach ($notices as [$priority, $title, $message, $time]): ?><article class="bento-alert is-unread" data-admin-notice><div class="admin-notice-copy"><strong><?= htmlspecialchars($title, ENT_QUOTES, 'UTF-8') ?></strong><p><?= htmlspecialchars($message, ENT_QUOTES, 'UTF-8') ?></p><small><?= htmlspecialchars($time, ENT_QUOTES, 'UTF-8') ?></small></div><span class="admin-notice-state">Unread</span><div class="admin-notice-controls"><button type="button" data-notice-read aria-label="Mark alert as read" title="Mark as read">&#10003;</button><button type="button" data-notice-delete aria-label="Delete alert" title="Delete alert">&times;</button></div></article><?php endforeach; ?><p class="admin-empty-state" data-alert-empty hidden>No alerts to show.</p></div>
            </section>

            <section class="bento-card" aria-labelledby="stock-title"><div class="bento-heading"><div><p class="admin-card-kicker">INVENTORY</p><h2 id="stock-title">Low-stock reorder table</h2><p><?= count($stockItems) ?> items need attention | Preview stock levels</p></div><a class="admin-text-link" href="dashboard.php?tab=inventory">View inventory &rarr;</a></div><div class="bento-table-wrap"><table class="bento-table"><caption class="visually-hidden">Items below their reorder level</caption><thead><tr><th scope="col">Item</th><th scope="col">In stock</th><th scope="col">Reorder level</th><th scope="col">Status</th></tr></thead><tbody><?php foreach ($stockItems as [$item, $stock, $threshold]): ?><tr><th scope="row"><?= htmlspecialchars($item, ENT_QUOTES, 'UTF-8') ?></th><td><?= $stock ?></td><td><?= $threshold ?></td><td><span class="bento-status">Reorder</span></td></tr><?php endforeach; ?></tbody></table></div></section>
          </div>
        <?php else: ?>
          <section class="admin-page-heading"><div><p class="admin-eyebrow">CASA ESKENITA</p><h1><?= htmlspecialchars($pageTitle, ENT_QUOTES, 'UTF-8') ?></h1></div></section>
          <section class="admin-card admin-placeholder-compact"><p class="admin-eyebrow">ADMIN PORTAL</p><h2><?= htmlspecialchars($pageTitle, ENT_QUOTES, 'UTF-8') ?></h2><p>This section is not yet available.</p><?php if ($activeTab === 'cash-audit'): ?><div class="admin-shortcut-destinations"><article id="cash-drawer"><p class="admin-card-kicker">CASH DRAWER</p><h3>Cash drawer summary</h3><p>Cash drawer data will appear here when the admin database is connected.</p></article><article id="expense-submission"><p class="admin-card-kicker">EXPENSE SUBMISSION</p><h3>Record an expense</h3><p>Expense submission will be available when the admin workflow is implemented.</p></article></div><?php endif; ?></section>
        <?php endif; ?>
        <footer class="admin-content-footer"><span>Casa Eskenita | Admin portal</span><span>Sample dashboard data</span></footer>
      </main>
    </div>
  </div>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
