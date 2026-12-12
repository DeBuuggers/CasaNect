<?php
if (($_GET['tab'] ?? null) === 'reservations') {
  require __DIR__ . '/reservations-billing.php';
  exit;
}
if (($_GET['tab'] ?? null) === 'rooms') {
  require __DIR__ . '/rooms.php';
  exit;
}
if (($_GET['tab'] ?? null) === 'guests') {
  require __DIR__ . '/guests.php';
  exit;
}
if (($_GET['tab'] ?? null) === 'inventory') {
  require __DIR__ . '/inventory.php';
  exit;
}
if (($_GET['tab'] ?? null) === 'cash-audit') {
  require __DIR__ . '/cash-audit.php';
  exit;
}
if (in_array($_GET['tab'] ?? null, ['staff', 'staff-access'], true)) {
  require __DIR__ . '/staff-access.php';
  exit;
}
$adminPage = true;
// Staff session; replace with the authenticated session role when connecting PHP.
$adminRole = 'staff';
$activeTab = $_GET['tab'] ?? 'dashboard';
/** @var array{activeTab: string, pageTitle: string, iconPaths: array<string, string>} $adminContext */
$adminContext = require __DIR__ . '/../../includes/header.php';
$activeTab = $adminContext['activeTab'];
$pageTitle = $adminContext['pageTitle'];
?>
<div class="dashboard-bento" data-dashboard>
  <section class="admin-page-heading dash-page-heading d-flex flex-wrap gap-3"><div><p class="admin-eyebrow">CASA ESKENITA &mdash; FRONT DESK</p><h1>Good day, <em>Team.</em></h1><p class="admin-page-intro">A considered view of your property, and the day ahead.</p></div><div class="admin-heading-actions"><span class="admin-property-label">Live Operations</span><time class="admin-date-chip" id="dash-date"></time></div></section>
  <p class="admin-operations-note">Daily property operations &mdash; Front Desk Desk-01</p>
  <div id="dash-notice" role="status" aria-live="polite"></div>
  <nav class="dash-shortcuts" aria-label="Staff operational shortcuts" id="dash-shortcuts"></nav>
  <section class="bento-kpis dash-kpis" aria-label="Property summary" id="dash-kpis" aria-live="polite"></section>
  <section class="bento-room-board" aria-labelledby="room-board-title"><div class="bento-heading"><div><p class="admin-card-kicker">AT A GLANCE</p><h2 id="room-board-title">Live room status</h2><p>Eight rooms. Every detail in view.</p></div><a class="admin-text-link" href="rooms.php">View rooms &rarr;</a></div><div class="bento-rooms" id="dash-rooms"></div></section>
  <section class="bento-card property-analytics" aria-labelledby="analytics-title"><div class="bento-heading analytics-heading"><div><p class="admin-card-kicker">PROPERTY ANALYTICS</p><h2 id="analytics-title">Occupancy &amp; Revenue</h2><p>Two perspectives on a well-run property.</p></div><div class="analytics-periods" role="group" aria-label="Analytics timeframe"><?php foreach (['daily', 'weekly', 'monthly'] as $period): ?><button type="button" data-dash-period="<?= $period ?>" aria-pressed="<?= $period === 'daily' ? 'true' : 'false' ?>" class="<?= $period === 'daily' ? 'is-active' : '' ?>"><?= ucfirst($period) ?></button><?php endforeach; ?></div></div>
  <div class="analytics-layout"><div class="dash-trend"><div class="dash-chart-key"><span class="dash-key-occupancy">Occupancy (%)</span><span class="dash-key-revenue">Revenue (&#8369;)</span><span id="dash-trend-caption"></span></div><div id="dash-chart" class="dash-chart" aria-label="Occupancy and revenue trend"></div><p class="analytics-footnote">Hover, focus or tap a column to inspect occupancy and revenue. Revenue uses the right-hand scale.</p></div><aside class="analytics-breakdown" id="dash-breakdown" aria-label="Revenue breakdown and performance"></aside></div></section>
  <section class="bento-card dash-calendar-card" aria-labelledby="calendar-title"><div class="bento-heading"><div><p class="admin-card-kicker">THE PROPERTY DIARY</p><h2 id="calendar-title">Reservations &amp; Property Calendar</h2><p>Reservations, arrivals and room turnover in one place.</p></div><div class="analytics-periods" role="group" aria-label="Calendar view"><button type="button" data-calendar-view="monthly" class="is-active" aria-pressed="true">Monthly View</button><button type="button" data-calendar-view="weekly" aria-pressed="false">Weekly View</button></div></div><div class="dash-calendar-toolbar"><div><button type="button" data-calendar-nav="previous" class="dash-button secondary" aria-label="Previous calendar period">&larr; Previous</button><button type="button" data-calendar-nav="today" class="dash-button secondary">Today</button><button type="button" data-calendar-nav="next" class="dash-button secondary" aria-label="Next calendar period">Next &rarr;</button></div><h3 id="dash-calendar-range" aria-live="polite"></h3></div><div class="dash-calendar-legend" aria-label="Calendar status legend"><span class="dash-status confirmed">Confirmed</span><span class="dash-status pending">Pending</span><span class="dash-status occupied">Occupied</span><span class="dash-status for-cleaning">For Cleaning</span><span class="dash-fully-booked">Fully Booked</span></div><div class="dash-calendar-scroll table-responsive"><div class="dash-calendar" id="dash-calendar" aria-label="Reservations calendar"></div></div><section id="dash-calendar-details" class="dash-day-details" aria-labelledby="dash-day-title" tabindex="-1"></section></section>
  <section class="bento-card" id="alerts-panel" aria-labelledby="alerts-title"><div class="bento-heading"><div><p class="admin-card-kicker">FRONT DESK</p><h2 id="alerts-title">Real-Time Alerts</h2><p>Follow the details that need your attention.</p></div><div class="dash-alert-tools"><span id="dash-unread" aria-live="polite"></span><button type="button" class="admin-text-button" data-dash-mark-all>Mark all read</button><button type="button" class="admin-text-button" data-dash-refresh>Refresh</button></div></div><div class="dash-alert-filters" id="dash-alert-filters" role="group" aria-label="Filter alerts by category"></div><div id="dash-alerts" aria-live="polite"></div></section>
</div>
<?php require __DIR__ . '/../../includes/footer.php'; ?>
