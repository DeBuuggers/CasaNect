<?php
$adminPage = true;
$activeTab = 'rooms';
require __DIR__ . '/../../includes/header.php';
?>
<div class="rooms-operations" id="rooms-database" data-csrf="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>">
  <section class="admin-page-heading"><p class="admin-eyebrow">CASA ESKENITA — PROPERTY OPERATIONS</p><h1>Rooms &amp; <em>Housekeeping</em></h1><p class="admin-page-intro">Manage room details, status, and cleaning.</p></section>
  <p id="rooms-db-status" role="status"></p>
  <section class="room-filter-card"><div class="room-grid-heading"><h2>Rooms</h2><button id="rooms-db-refresh" type="button" class="room-button secondary">Refresh</button><button id="rooms-db-create" type="button" class="room-button" hidden>New room</button></div><div id="rooms-db-list" class="operations-room-grid"></div></section>
  <section class="room-filter-card mt-4" id="room-types-section" hidden><h2>Room types &amp; rates</h2><div id="room-types-list"></div></section>
  <dialog id="room-db-dialog" class="room-workflow"><h2 id="room-db-title"></h2><form id="room-db-form"><div id="room-db-fields"></div><p id="room-db-error" role="alert"></p><button class="room-button" type="submit">Save</button><button class="room-button secondary" type="button" id="room-db-close">Close</button></form></dialog>
</div>
<script src="../../assets/js/admin-rooms.js?v=<?= filemtime(__DIR__ . '/../../assets/js/admin-rooms.js') ?>" defer></script>
<?php require __DIR__ . '/../../includes/footer.php'; ?>
