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
$activeTab = $_GET['tab'] ?? 'dashboard';

$adminContext = require __DIR__ . '/../../includes/header.php';
$activeTab = $adminContext['activeTab'];
$pageTitle = $adminContext['pageTitle'];
?>
<div class="dashboard-bento dashboard-workspace" data-dashboard-live>
  <header class="dash-welcome">
    <div><p class="admin-card-kicker">YOUR PROPERTY AT A GLANCE</p><h1 id="dash-greeting">Welcome back, <em><?= htmlspecialchars($adminContext['firstName'], ENT_QUOTES, 'UTF-8') ?></em>!</h1></div>
    <div class="dash-heading-tools"><time id="dash-date" class="dash-heading-date"></time></div>
  </header>
  <div id="dash-notice" role="status" aria-live="polite"></div>
  <div class="dash-board-grid">
    <div class="dash-primary-column">
      <section class="dash-overview-strip" aria-label="Daily overview">
        <div class="dash-quick-actions">
          <a class="dash-task-tile dash-task-checkin" href="reservations-billing.php?view=arrivals"><strong>Check-In</strong><span class="dash-task-count" id="dash-arrival-count">0</span><small>Arrivals today</small></a>
          <a class="dash-task-tile dash-task-checkout" href="reservations-billing.php?view=inhouse"><strong>Check-Out</strong><span class="dash-task-count" id="dash-departure-count">0</span><small>Departures today</small></a>
        </div>
        <div class="dash-summary-strip" id="dash-kpis" aria-label="Property summary" aria-live="polite"></div>
      </section>
      <section class="dash-panel dash-bookings-panel" aria-labelledby="dash-bookings-title">
        <header class="dash-panel-header"><div><h2 id="dash-bookings-title">Bookings</h2></div><div class="dash-booking-filter dropdown"><select id="dash-booking-view" hidden aria-hidden="true" tabindex="-1"><option value="active">Active</option><option value="today">Arrivals today</option><option value="all">All bookings</option></select><button type="button" class="dash-filter-trigger" id="dash-booking-filter-button" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Booking view: Active"><span>Active</span><span class="dash-filter-chevron" aria-hidden="true"></span></button><div class="dropdown-menu dropdown-menu-end dash-filter-menu" aria-labelledby="dash-booking-filter-button"><button type="button" class="dropdown-item active" data-booking-view="active" aria-current="true">Active</button><button type="button" class="dropdown-item" data-booking-view="today">Arrivals today</button><button type="button" class="dropdown-item" data-booking-view="all">All bookings</button></div></div></header>
        <div class="dash-booking-scroll"><table class="dash-booking-table"><caption class="visually-hidden">Guest reservations. Open a booking to manage the guest bill and stay.</caption><thead><tr><th>Booking</th><th>Guest</th><th>Room</th><th>Check in</th><th>Check out</th><th>Status</th><th><span class="visually-hidden">Actions</span></th></tr></thead><tbody id="dash-booking-rows"></tbody></table></div>
        <footer class="dash-bookings-footer"><span id="dash-booking-count"></span><a class="dash-quiet-link" href="reservations-billing.php">View All Bookings</a></footer>
      </section>
      <section class="dash-panel dash-analytics-panel" aria-labelledby="dash-analytics-title"><header class="dash-panel-header"><div><h2 id="dash-analytics-title">Booking Status Overview</h2><p class="dash-section-note">Based on the latest 200 bookings</p></div></header><div id="dash-booking-analytics" class="dash-analytics-layout" aria-live="polite"></div></section>
      <section class="dash-panel dash-calendar-card" aria-labelledby="calendar-title">
        <div class="dash-calendar-content"><div class="dash-panel-header"><h2 id="calendar-title">Calendar</h2><div class="analytics-periods" role="group" aria-label="Calendar view"><button type="button" data-calendar-view="monthly" class="is-active" aria-pressed="true">Month</button><button type="button" data-calendar-view="weekly" aria-pressed="false">Week</button></div></div>
          <div class="dash-calendar-filters">
            <div class="dash-calendar-filter"><span id="dash-calendar-room-label">Room</span><div class="dropdown"><select id="dash-calendar-room" hidden aria-hidden="true" tabindex="-1"><option value="">All rooms</option></select><button type="button" class="dash-filter-trigger" id="dash-calendar-room-trigger" data-bs-toggle="dropdown" aria-expanded="false" aria-labelledby="dash-calendar-room-label dash-calendar-room-value"><span id="dash-calendar-room-value">All rooms</span><span class="dash-filter-chevron" aria-hidden="true"></span></button><div class="dropdown-menu dash-filter-menu" id="dash-calendar-room-menu" aria-labelledby="dash-calendar-room-trigger"></div></div></div>
            <div class="dash-calendar-filter"><span id="dash-calendar-package-label">Package</span><div class="dropdown"><select id="dash-calendar-package" hidden aria-hidden="true" tabindex="-1"><option value="overnight">Overnight</option><option value="day">10-Hour Day Promo</option><option value="night">10-Hour Night Promo</option></select><button type="button" class="dash-filter-trigger" id="dash-calendar-package-trigger" data-bs-toggle="dropdown" aria-expanded="false" aria-labelledby="dash-calendar-package-label dash-calendar-package-value"><span id="dash-calendar-package-value">Overnight</span><span class="dash-filter-chevron" aria-hidden="true"></span></button><div class="dropdown-menu dash-filter-menu" id="dash-calendar-package-menu" aria-labelledby="dash-calendar-package-trigger"></div></div></div>
            <label>Number of nights<input id="dash-calendar-nights" type="number" min="1" max="60" step="1" value="1"></label>
          </div>
          <p class="dash-section-note" id="dash-calendar-availability" role="status">Select a room to see booked dates.</p>
          <div class="dash-status-legend" aria-label="Booking status colors"><span data-status="pending">Pending</span><span data-status="confirmed">Confirmed</span><span data-status="checked-in">Checked-In</span><span data-status="review">For Review</span><span data-status="completed">Completed Check-Out</span></div>
          <div class="dash-calendar-toolbar"><button type="button" data-calendar-nav="previous" class="dash-calendar-arrow" aria-label="Previous calendar period"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg></button><h3 id="dash-calendar-range" aria-live="polite"></h3><button type="button" data-calendar-nav="next" class="dash-calendar-arrow" aria-label="Next calendar period"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"></path></svg></button><button type="button" data-calendar-nav="today" class="dash-calendar-today">Today</button></div><div class="dash-calendar-scroll"><div class="dash-calendar" id="dash-calendar" aria-label="Bookings calendar"></div></div></div>
      </section>
    </div>
    <aside class="dash-insights-column" aria-label="Property insights">
      <section class="dash-panel dash-revenue-panel" aria-labelledby="dash-revenue-title">
        <header class="dash-panel-header"><div><h2 id="dash-revenue-title">Total Revenue</h2></div><div class="analytics-periods" role="group" aria-label="Revenue timeframe"><?php foreach (['daily'=>'Day','weekly'=>'Week','monthly'=>'Month'] as $period => $label): ?><button type="button" data-dash-period="<?= $period ?>" aria-pressed="<?= $period === 'daily' ? 'true' : 'false' ?>" class="<?= $period === 'daily' ? 'is-active' : '' ?>"><?= $label ?></button><?php endforeach; ?></div></header>
        <div id="dash-chart" class="dash-chart" aria-label="Revenue trend"></div>
        <section class="dash-breakdown-card" aria-labelledby="dash-breakdown-title"><h3 id="dash-breakdown-title">Revenue Breakdown</h3><div id="dash-breakdown"></div></section>
      </section>
      <section class="dash-panel dash-category-panel" aria-labelledby="dash-category-title"><header class="dash-panel-header"><div><h2 id="dash-category-title">Top Room Types</h2><p class="dash-section-note" id="dash-category-period">Bookings this day</p></div></header><div id="dash-categories" class="dash-category-figure" aria-live="polite"></div></section>
      <section class="dash-panel dash-room-panel"><header class="dash-section-header"><h2>Room Status</h2><span id="dash-readiness"></span></header><p class="dash-room-updated" id="dash-room-updated" aria-live="polite"></p><div id="dash-availability" hidden></div><div id="dash-rooms"></div></section>
    </aside>
  </div>
</div>
<script src="../../assets/js/admin-dashboard-live.js?v=<?= filemtime(__DIR__ . '/../../assets/js/admin-dashboard-live.js') ?>" defer></script>

<?php require __DIR__ . '/../../includes/footer.php'; ?>
