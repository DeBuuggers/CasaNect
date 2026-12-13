<?php
$adminPage = true;
$activeTab = 'rooms';
require __DIR__ . '/../../includes/header.php';
?>
<div class="rooms-operations" id="rooms-database" data-csrf="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>">
  <section class="admin-page-heading room-page-heading d-flex flex-wrap gap-3"><div><p class="admin-eyebrow">CASA ESKENITA &mdash; PROPERTY OPERATIONS</p><h1>Rooms &amp; <em>Housekeeping</em></h1><p class="admin-page-intro">Considered care, down to the last detail.</p></div><div class="room-summary" id="room-summary" aria-label="Room readiness summary"></div><button type="button" class="admin-find-button" id="room-find">Find a Room</button></section>
  <p id="rooms-db-status" role="status"></p>
  <section class="room-filter-card" aria-label="Find rooms"><form id="room-live-filters" class="room-filter-fields"><label>Search rooms<input name="search" type="search" placeholder="Room number or type"></label><label>Status<select name="status"><option value="">All statuses</option><option>Available</option><option>Occupied</option><option>For Cleaning</option><option>Out of Service</option></select></label><label>Room type<select name="type"><option value="">All room types</option></select></label><label class="room-switch"><input name="featured" type="checkbox"><span>Featured Only</span></label><label class="room-switch"><input name="include_inactive" type="checkbox"><span>Show inactive rooms</span></label><button type="reset" class="room-text-button">Reset filters</button></form></section>
  <div class="room-grid-heading"><div><p class="admin-card-kicker">THE ROOM COLLECTION</p><span id="room-live-count"></span><p>Up to five active rooms appear on the home page. Preferred rooms are shown first; other active rooms fill any remaining spaces.</p></div><div><button id="rooms-db-refresh" type="button" class="room-button secondary">Refresh</button> <button id="rooms-db-create" type="button" class="room-button" hidden>New room</button></div></div><div id="rooms-db-list" class="operations-room-grid"></div>
  <section class="room-filter-card mt-4" id="room-types-section" hidden><h2>Room types &amp; rates</h2><div id="room-types-list"></div></section>
  <dialog id="room-db-dialog" class="room-workflow"><h2 id="room-db-title"></h2><form id="room-db-form"><div id="room-db-fields"></div><p id="room-db-error" role="alert"></p><button class="room-button" type="submit">Save</button><button class="room-button secondary" type="button" id="room-db-close">Close</button></form></dialog>
</div>
<script src="../../assets/js/admin-rooms.js?v=<?= filemtime(__DIR__ . '/../../assets/js/admin-rooms.js') ?>" defer></script>
<?php require __DIR__ . '/../../includes/footer.php'; ?>
