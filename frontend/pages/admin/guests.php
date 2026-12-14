<?php
$adminPage = true;
$activeTab = 'guests';
require __DIR__ . '/../../includes/header.php';
?>
<div class="guests-operations" id="guests-database" data-csrf="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>">
  <section class="admin-page-heading d-flex flex-wrap gap-3"><div><p class="admin-eyebrow">CASA ESKENITA &mdash; GUEST RECORDS</p><h1>Guests &amp; <em>Directory</em></h1><p class="admin-page-intro">Search guest profiles, review stay history, and manage archive status.</p></div><button type="button" class="admin-find-button" id="guest-find">Find a Guest</button></section>
  <p id="guests-status" role="status"></p>
  <section id="guest-live-kpis" class="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3 mb-4" aria-label="Guest directory summary"></section>
  <section class="guest-directory-card"><div class="guest-directory-heading d-flex flex-wrap gap-3"><div><p class="admin-card-kicker">THE GUEST BOOK</p><h2>Guest directory</h2><p class="guest-help">Find guest details and manage records in one place.</p></div><span id="guest-result-count" class="guest-pill eligible" aria-live="polite" hidden></span></div><form id="guests-search" class="guest-toolbar"><label class="guest-search">Search<input name="search" type="search" maxlength="100" placeholder="Name, email or phone"></label><label class="guest-toggle"><input type="checkbox" name="include_archived"> Include archived</label><label class="guest-toggle"><input type="checkbox" name="flagged_only"> Flagged only</label><button class="guest-button" type="submit">Search</button></form>
    <div class="table-responsive guest-table-scroll" id="guest-table-container"><table class="guest-directory-table"><thead><tr><th>Guest</th><th>Contact</th><th>Bookings</th><th>Flag</th><th>Status</th><th>Actions</th></tr></thead><tbody id="guests-rows"></tbody></table></div>
    <div class="guest-empty" id="guest-live-empty" role="status" hidden><span class="guest-empty-icon" aria-hidden="true">⌕</span><h3>No guests found</h3><p class="text-center">Try another name, email, or phone number, or adjust your filters.</p><button type="button" class="guest-button secondary" id="guest-clear-filters">Clear filters</button></div>
  </section>
  <dialog id="guest-history-dialog" aria-labelledby="guest-history-title"><h2 id="guest-history-title">Booking history</h2><div id="guest-history-content" class="guest-booking-history"></div><button type="button" class="guest-button secondary" id="guest-history-close">Close</button></dialog>
</div>
<script src="../../assets/js/admin-guests.js?v=<?= filemtime(__DIR__ . '/../../assets/js/admin-guests.js') ?>" defer></script>
<?php require __DIR__ . '/../../includes/footer.php'; ?>
