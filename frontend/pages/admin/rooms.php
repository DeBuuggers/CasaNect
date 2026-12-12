<?php
$adminPage = true;
$adminRole = 'staff';
$activeTab = 'rooms';
require __DIR__ . '/../../includes/header.php';
?>
<div class="rooms-operations" data-rooms-app>
  <section class="admin-page-heading room-page-heading d-flex flex-wrap gap-3"><div><p class="admin-eyebrow">CASA ESKENITA &mdash; PROPERTY OPERATIONS</p><h1>Rooms &amp; <em>Housekeeping</em></h1><p class="admin-page-intro">Eight rooms. Considered care, down to the last detail.</p></div><div class="room-summary" id="room-summary" aria-label="Room readiness summary"></div></section>
  <p class="admin-operations-note">Daily property operations &mdash; Front Desk Desk-01</p>
  <div id="rooms-notice" class="rooms-notice" role="status" aria-live="polite"></div>
  <section class="room-filter-card" aria-label="Find rooms"><div id="room-status-filters" class="room-filter-pills" role="group" aria-label="Filter by physical status"></div><form id="room-filters" class="room-filter-fields"><label>Search rooms<input name="search" type="search" placeholder="Room number, type or active guest" autocomplete="off"></label><label>Room type<select name="room_type"><option value="">All room types</option></select></label><label class="room-switch"><input name="featured_only" type="checkbox"><span>Featured Only</span></label><button type="reset" class="room-text-button">Reset filters</button></form></section>
  <section class="room-legend" aria-label="Physical status meanings" id="room-status-legend"></section>
  <div class="room-grid-heading"><p class="admin-card-kicker">THE ROOM COLLECTION</p><span id="room-result-count" aria-live="polite"></span></div>
  <section class="operations-room-grid" id="room-grid" aria-label="Room status grid"></section>
  <noscript><p class="room-empty">Enable JavaScript to view rooms and housekeeping workflows.</p></noscript>
  <dialog id="room-inspector" class="room-inspector" aria-labelledby="room-inspector-title"><div class="room-dialog-header"><div><p class="admin-card-kicker">CASA ESKENITA &mdash; ROOM INSPECTOR</p><h2 id="room-inspector-title"></h2></div><button type="button" class="room-close" data-room-action="close-inspector" aria-label="Close room inspector">&times;</button></div><div class="room-inspector-tabs" role="tablist" aria-label="Room inspector sections"><button type="button" id="room-tab-overview" role="tab" data-room-tab="overview" aria-controls="room-panel-overview" aria-selected="true">Overview &amp; Facilities</button><button type="button" id="room-tab-history" role="tab" data-room-tab="history" aria-controls="room-panel-history" aria-selected="false" tabindex="-1">Occupancy &amp; Status History</button><button type="button" id="room-tab-edit" role="tab" data-room-tab="edit" aria-controls="room-panel-edit" aria-selected="false" tabindex="-1">Edit Details &amp; Photos</button></div><div id="room-inspector-content"></div><p id="room-inspector-error" role="alert" class="room-form-error"></p></dialog>
  <dialog id="room-workflow" class="room-workflow" aria-labelledby="room-workflow-title"><form id="room-workflow-form"><div class="room-dialog-header"><div><p class="admin-card-kicker">FRONT DESK &mdash; PROPERTY CARE</p><h2 id="room-workflow-title"></h2></div><button type="button" class="room-close" data-room-action="close-workflow" aria-label="Close workflow">&times;</button></div><div id="room-workflow-body"></div><p id="room-workflow-error" role="alert" class="room-form-error"></p><div class="room-dialog-footer"><button type="button" class="room-button secondary" data-room-action="close-workflow">Cancel</button><button type="submit" class="room-button" id="room-workflow-submit">Save</button></div></form></dialog>
</div>
<?php require __DIR__ . '/../../includes/footer.php'; ?>
