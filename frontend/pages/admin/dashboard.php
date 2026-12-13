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
  <div class="dash-welcome d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4"><div><p class="admin-card-kicker">YOUR PROPERTY AT A GLANCE</p><h2>A fresh view of the day.</h2></div><time class="admin-date-chip" id="dash-date"></time></div>
  <div id="dash-notice" role="status" aria-live="polite"></div>
  <section class="row g-3 mb-4 dash-kpis" aria-label="Property summary" id="dash-kpis" aria-live="polite"></section>
  <div class="row g-4 mb-4">
    <div class="col-12 col-xl-8"><div class="row g-3 mb-3">
      <div class="col-12 col-md-5"><section class="bento-card h-100"><div class="bento-heading"><h2>Room Availability</h2><a href="rooms.php" class="admin-text-link" aria-label="View rooms">&rarr;</a></div><div id="dash-availability"></div></section></div>
      <div class="col-12 col-md-7"><section class="bento-card h-100"><div class="bento-heading flex-wrap gap-2"><h2>Revenue</h2><div class="analytics-periods" role="group" aria-label="Revenue timeframe"><?php foreach (['daily','weekly','monthly'] as $period): ?><button type="button" data-dash-period="<?= $period ?>" aria-pressed="<?= $period === 'daily' ? 'true' : 'false' ?>" class="<?= $period === 'daily' ? 'is-active' : '' ?>"><?= ucfirst($period) ?></button><?php endforeach; ?></div></div><div id="dash-chart" class="dash-chart" aria-label="Revenue trend"></div></section></div>
    </div>
      <section class="bento-card dash-breakdown-card mb-3"><div class="bento-heading"><h2>Revenue Breakdown</h2></div><div id="dash-breakdown"></div></section>
      <section class="bento-card dash-calendar-card" aria-labelledby="calendar-title"><div class="bento-heading"><div><p class="admin-card-kicker">THE PROPERTY DIARY</p><h2 id="calendar-title">Reservations &amp; Property Calendar</h2><p>Reservations, arrivals and room turnover in one place.</p></div><div class="analytics-periods" role="group" aria-label="Calendar view"><button type="button" data-calendar-view="monthly" class="is-active" aria-pressed="true">Monthly View</button><button type="button" data-calendar-view="weekly" aria-pressed="false">Weekly View</button></div></div><div class="dash-calendar-toolbar"><div><button type="button" data-calendar-nav="previous" class="dash-button secondary" aria-label="Previous calendar period">&larr; Previous</button><button type="button" data-calendar-nav="today" class="dash-button secondary">Today</button><button type="button" data-calendar-nav="next" class="dash-button secondary" aria-label="Next calendar period">Next &rarr;</button></div><h3 id="dash-calendar-range" aria-live="polite"></h3></div><div class="dash-calendar-legend" aria-label="Calendar status legend"><span class="dash-status confirmed">Confirmed</span><span class="dash-status pending">Pending</span><span class="dash-status occupied">Occupied</span><span class="dash-status for-cleaning">For Cleaning</span><span class="dash-fully-booked">Fully Booked</span></div><div class="dash-calendar-scroll table-responsive"><div class="dash-calendar" id="dash-calendar" aria-label="Reservations calendar"></div></div></section>
    </div>
    <aside class="col-12 col-xl-4"><section class="bento-card mb-3"><div class="bento-heading"><div><p class="admin-card-kicker">LIVE ROOM STATUS</p><h2 id="dash-readiness">Property readiness</h2></div><a href="rooms.php" class="admin-text-link">View rooms &rarr;</a></div><div id="dash-rooms"></div></section><section class="bento-card mb-3"><div class="bento-heading"><h2>Operational Shortcuts</h2></div><nav aria-label="Staff operational shortcuts" id="dash-shortcuts"></nav></section><section id="dash-calendar-details" class="bento-card dash-day-details" aria-labelledby="dash-day-title" tabindex="-1"></section></aside>
  </div>

</div>

<?php require __DIR__ . '/../../includes/footer.php'; ?>
