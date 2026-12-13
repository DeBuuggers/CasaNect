<?php
$adminPage = true;
$activeTab = 'reservations';
require __DIR__ . '/../../includes/header.php';
?>
<div id="reservations-app" data-reservations-app>
  <section class="admin-page-heading rb-heading d-flex flex-wrap gap-3">
    <div><p class="admin-eyebrow">FRONT DESK OPERATIONS</p><h1>Reservations &amp; <em>Billing</em></h1><p class="admin-page-intro">Manage arrivals, in-house stays, payment verification, and guest bills.</p></div>
    <div class="rb-actions"><button type="button" class="rb-button secondary" data-action="expire">Clear Expired Holds</button><button type="button" class="rb-button" data-action="walkin">+ New Reservation</button></div>
  </section>
  <div id="rb-notice" role="status" aria-live="polite"></div>
  <section class="row g-3 mb-4" id="rb-kpis" aria-label="Front desk summary" aria-live="polite"></section>
  <section class="rb-card rb-queue" aria-labelledby="queue-title">
    <div class="rb-section-heading"><div><p class="admin-card-kicker">THE RESERVATIONS BOOK</p><h2 id="queue-title">Reservations queue</h2></div><span id="rb-count" class="rb-muted"></span></div>
    <form id="rb-filters" class="rb-filters" data-function="fn_get_reservations">
      <div class="rb-filter-primary"><nav class="rb-segments" id="rb-segments" aria-label="Reservation quick views"></nav><label class="rb-search"><span class="visually-hidden">Search reservations</span><input name="search" type="search" placeholder="Search guest name, booking ID, or room..."></label></div>
      <div class="rb-filter-secondary">
        <label>Check-In From<input name="date_from" type="date"></label><label>Check-Out To<input name="date_to" type="date"></label>
        <label>Room Type<select name="room_type" id="rb-room-types"><option value="">All room types</option></select></label>
        <label>Payment Status<select name="payment_status"><option value="">All payments</option><option value="unpaid">Unpaid</option><option value="partial">Partial</option><option value="paid">Paid</option></select></label>
        <label>Stay Status<select name="status"><option value="">All statuses</option><?php foreach (['Pending','Confirmed','Checked-In','To Be Reviewed','Completed','Cancelled'] as $status): ?><option value="<?= $status ?>"><?= $status === 'Completed' ? 'Checked-Out' : ($status === 'To Be Reviewed' ? 'Checkout Review' : $status) ?></option><?php endforeach; ?></select></label>
        <button type="reset" class="rb-button secondary">Reset Filters</button>
      </div>
    </form>
    <div class="rb-table-scroll table-responsive"><table class="rb-table"><caption class="visually-hidden">Select a booking to view its guest, guest bill and available actions.</caption><thead><tr><th>Room</th><th>Booking &mdash; Guest</th><th>Stay dates</th><th>Total &mdash; Remaining</th><th>Payment</th><th>Status</th><th>Action</th></tr></thead><tbody id="rb-rows"></tbody></table></div>
    <div class="rb-pagination"><span id="rb-showing" class="rb-muted" aria-live="polite"></span><div class="rb-pagination-controls"><label>Rows per page <select name="page_size" id="rb-page-size"><option>10</option><option>15</option><option>25</option></select></label><button type="button" class="rb-button secondary" data-action="previous">Previous</button><span id="rb-page-label" aria-live="polite"></span><button type="button" class="rb-button secondary" data-action="next">Next</button></div></div>
  </section>
  <dialog id="rb-folio-dialog" aria-labelledby="rb-folio-title"><header class="rb-folio-modal-heading"><div><p class="admin-card-kicker">GUEST &amp; STAY DETAILS</p><h2 id="rb-folio-title">Guest Bill &amp; Stay</h2><div id="rb-folio-meta" class="rb-folio-meta"></div></div><button type="button" class="rb-close" data-folio-close aria-label="Close guest bill">&times;</button></header><section class="rb-card rb-spotlight" id="rb-spotlight" aria-label="Selected guest and booking"></section><footer id="rb-folio-footer" class="rb-folio-modal-footer"></footer></dialog>
  <template id="rb-addon-card-template">
    <article class="rb-addon-card">
      <div class="rb-addon-info"><strong data-item-name></strong><div class="rb-addon-meta"><span data-item-price></span><span class="rb-stock-pill" data-stock-label></span></div></div>
      <div class="rb-quantity-stepper" role="group"><button type="button" data-step="-1" aria-label="Decrease quantity">&minus;</button><output aria-live="polite">0</output><button type="button" data-step="1" aria-label="Increase quantity">+</button><input type="hidden" data-add-on></div>
    </article>
  </template>
  <template id="rb-walkin-guest-template">
    <section class="rb-walkin-guest" aria-label="Guest profile">
      <p class="admin-card-kicker">GUEST PROFILE</p>
      <div class="rb-guest-mode" role="group" aria-label="Guest profile mode">
        <label><input type="radio" name="guest_mode" value="existing"><span>Search Registered Account</span></label>
        <label><input type="radio" name="guest_mode" value="new" checked><span>Assist Sign-Up</span></label>
      </div>
      <fieldset id="rb-existing-guest" class="rb-form-grid" hidden disabled>
        <legend class="visually-hidden">Returning guest</legend>
        <label class="wide">Find a guest<input type="search" name="guest_search" placeholder="Search name, guest ID, phone or email" autocomplete="off"></label>
        <label class="wide">Guest<select name="guest_id" required><option value="">Select a returning guest</option></select></label>
        <p class="rb-form-help wide" id="rb-guest-search-status" role="status"></p>
      </fieldset>
      <fieldset id="rb-new-guest" class="rb-form-grid">
        <legend class="visually-hidden">New guest details</legend>
        <label>First name<input name="first_name" required maxlength="100" autocomplete="given-name"></label>
        <label>Last name<input name="last_name" required maxlength="100" autocomplete="family-name"></label>
        <label>Contact number<input name="phone" type="tel" required maxlength="30" autocomplete="tel"></label>
        <label>Email (optional)<input name="email" type="email" maxlength="150" autocomplete="email"></label>
      </fieldset>
      <p class="rb-form-help">Government identification is collected during check-in.</p>
    </section>
  </template>
  <dialog id="rb-dialog" aria-labelledby="rb-dialog-title"><form id="rb-workflow"><header class="rb-dialog-header"><div><p class="admin-card-kicker">CASA ESKENITA &mdash; FRONT DESK</p><h2 id="rb-dialog-title"></h2></div><button type="button" class="rb-close" data-action="close" aria-label="Close dialog">&times;</button></header><div id="rb-dialog-body"></div><p id="rb-form-error" role="alert"></p><footer class="rb-dialog-footer"><button type="button" class="rb-button secondary" data-action="close">Close</button><button type="submit" class="rb-button" id="rb-submit">Save</button></footer></form></dialog>
</div>

<?php require __DIR__ . '/../../includes/footer.php'; ?>
