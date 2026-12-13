<?php
$adminPage = true;
$activeTab = 'reservations';
require __DIR__ . '/../../includes/header.php';
?>
<div id="reservations-app" data-reservations-app>
  <section class="rb-card rb-queue" aria-labelledby="live-reservations-title">
    <div class="rb-section-heading">
      <div>
        <p class="admin-card-kicker">DATABASE RESERVATIONS</p>
        <h2 id="live-reservations-title">Guest bookings</h2>
      </div><button type="button" class="rb-button secondary" id="live-reservations-refresh">Refresh</button>
    </div>
    <p id="live-reservations-status" role="status">Loading reservations…</p>
    <div class="rb-table-scroll table-responsive">
      <table class="rb-table">
        <thead>
          <tr>
            <th>Reference</th>
            <th>Guest</th>
            <th>Room</th>
            <th>Stay</th>
            <th>Payment</th>
            <th>Total / Balance</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="live-reservations-rows"></tbody>
      </table>
    </div>
  </section>
  <section class="rb-card rb-queue mt-4" aria-labelledby="qr-payments-title" data-qr-payments data-csrf="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>">
    <div class="rb-section-heading">
      <div>
        <p class="admin-card-kicker">PAYMENT VERIFICATION</p>
        <h2 id="qr-payments-title">Payments</h2>
      </div><button type="button" class="rb-button secondary" id="qr-payments-refresh">Refresh</button>
    </div>
    <p id="qr-payments-status" role="status">Loading payments…</p>
    <div class="rb-table-scroll table-responsive">
      <table class="rb-table">
        <thead>
          <tr>
            <th>Booking</th>
            <th>Guest</th>
            <th>Method</th>
            <th>Amount</th>
            <th>Transaction reference</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="qr-payments-rows"></tbody>
      </table>
    </div>
  </section>
  <details class="rb-card mt-4">
    <summary>Create a walk-in reservation</summary>
    <form id="live-walkin-form" class="rb-form-grid mt-3">
      <label>Existing guest (optional)<select name="guest_id" id="live-walkin-guest">
          <option value="">New guest</option>
        </select></label>
      <label>First name<input name="first_name" maxlength="100"></label><label>Last name<input name="last_name" maxlength="100"></label>
      <label>Phone<input name="phone" type="tel" pattern="[0-9]{11}" maxlength="11"></label><label>Email (optional)<input name="email" type="email"></label>
      <label>Room<select name="room_id" id="live-walkin-room" required></select></label>
      <label>Package<select name="package">
          <option value="overnight">Overnight</option>
          <option value="day">10-hour day</option>
          <option value="night">10-hour night</option>
        </select></label>
      <label>Check-in date<input name="date" type="date" required></label><label>Nights<input name="nights" type="number" min="1" max="60" value="1" required></label>
      <label>Adults<input name="adults" type="number" min="1" max="20" value="2" required></label><label>Child ages in years<input name="child_ages" placeholder="e.g. 3, 8"></label>
      <label>Payment option<select name="payment">
          <option value="cash">Cash at hotel</option>
          <option value="card_debit">Card at hotel</option>
        </select></label>
      <button type="submit" class="rb-button">Create reservation</button>
    </form>
    <p id="live-walkin-status" role="status"></p>
  </details>
  <details class="rb-card mt-4" id="discount-catalog" hidden>
    <summary>Discount catalog</summary>
    <form id="discount-catalog-form" class="rb-form-grid mt-3">
      <label>Existing discount<select name="discount_id">
          <option value="">Create a discount</option>
        </select></label>
      <label>Code<input name="code" required maxlength="50" pattern="[A-Za-z0-9_-]+"></label>
      <label>Name<input name="name" required maxlength="100"></label>
      <label>Percentage<input name="percent" type="number" min="0" max="100" step="0.01" value="0" required></label>
      <label>Fixed amount<input name="fixed" type="number" min="0" step="0.01" value="0" required></label>
      <label><input name="is_active" type="checkbox" checked> Active</label>
      <button type="submit" class="rb-button">Save discount</button>
    </form>
    <p id="discount-catalog-status" role="status">Enter either a percentage or fixed amount.</p>
  </details>
  <details class="mt-4">
    <summary>Other reservation operations (preview)</summary>
    <section class="admin-page-heading rb-heading d-flex flex-wrap gap-3">
      <div>
        <p class="admin-eyebrow">FRONT DESK OPERATIONS</p>
        <h1>Reservations &amp; <em>Billing</em></h1>
        <p class="admin-page-intro">Manage arrivals, in-house stays, payment verification, and guest bills.</p>
      </div>
      <div class="rb-actions"><button type="button" class="rb-button secondary" data-action="expire">Clear Expired Holds</button><button type="button" class="rb-button" data-action="walkin">+ New Reservation</button></div>
    </section>
    <div id="rb-notice" role="status" aria-live="polite"></div>
    <section class="row g-3 mb-4" id="rb-kpis" aria-label="Front desk summary" aria-live="polite"></section>
    <section class="rb-card rb-queue" aria-labelledby="queue-title">
      <div class="rb-section-heading">
        <div>
          <p class="admin-card-kicker">THE RESERVATIONS BOOK</p>
          <h2 id="queue-title">Reservations queue</h2>
        </div><span id="rb-count" class="rb-muted"></span>
      </div>
      <form id="rb-filters" class="rb-filters" data-function="fn_get_reservations">
        <div class="rb-filter-primary">
          <nav class="rb-segments" id="rb-segments" aria-label="Reservation quick views"></nav><label class="rb-search"><span class="visually-hidden">Search reservations</span><input name="search" type="search" placeholder="Search guest name, booking ID, or room..."></label>
        </div>
        <div class="rb-filter-secondary">
          <label>Check-In From<input name="date_from" type="date"></label><label>Check-Out To<input name="date_to" type="date"></label>
          <label>Room Type<select name="room_type" id="rb-room-types">
              <option value="">All room types</option>
            </select></label>
          <label>Payment Status<select name="payment_status">
              <option value="">All payments</option>
              <option value="unpaid">Unpaid</option>
              <option value="partial">Partial</option>
              <option value="paid">Paid</option>
            </select></label>
          <label>Stay Status<select name="status">
              <option value="">All statuses</option><?php foreach (['Pending', 'Confirmed', 'Checked-In', 'To Be Reviewed', 'Completed', 'Cancelled'] as $status): ?><option value="<?= $status ?>"><?= $status === 'Completed' ? 'Checked-Out' : ($status === 'To Be Reviewed' ? 'Checkout Review' : $status) ?></option><?php endforeach; ?>
            </select></label>
          <button type="reset" class="rb-button secondary">Reset Filters</button>
        </div>
      </form>
      <div class="rb-table-scroll table-responsive">
        <table class="rb-table">
          <caption class="visually-hidden">Select a booking to view its guest, guest bill and available actions.</caption>
          <thead>
            <tr>
              <th>Room</th>
              <th>Booking &mdash; Guest</th>
              <th>Stay dates</th>
              <th>Total &mdash; Remaining</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody id="rb-rows"></tbody>
        </table>
      </div>
      <div class="rb-pagination"><span id="rb-showing" class="rb-muted" aria-live="polite"></span>
        <div class="rb-pagination-controls"><label>Rows per page <select name="page_size" id="rb-page-size">
              <option>10</option>
              <option>15</option>
              <option>25</option>
            </select></label><button type="button" class="rb-button secondary" data-action="previous">Previous</button><span id="rb-page-label" aria-live="polite"></span><button type="button" class="rb-button secondary" data-action="next">Next</button></div>
      </div>
    </section>
    <dialog id="rb-folio-dialog" aria-labelledby="rb-folio-title">
      <header class="rb-folio-modal-heading">
        <div>
          <p class="admin-card-kicker">GUEST &amp; STAY DETAILS</p>
          <h2 id="rb-folio-title">Guest Bill &amp; Stay</h2>
          <div id="rb-folio-meta" class="rb-folio-meta"></div>
        </div><button type="button" class="rb-close" data-folio-close aria-label="Close guest bill">&times;</button>
      </header>
      <section class="rb-card rb-spotlight" id="rb-spotlight" aria-label="Selected guest and booking"></section>
      <footer id="rb-folio-footer" class="rb-folio-modal-footer"></footer>
    </dialog>
    <template id="rb-addon-card-template">
      <article class="rb-addon-card">
        <div class="rb-addon-info"><strong data-item-name></strong>
          <div class="rb-addon-meta"><span data-item-price></span><span class="rb-stock-pill" data-stock-label></span></div>
        </div>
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
          <label class="wide">Guest<select name="guest_id" required>
              <option value="">Select a returning guest</option>
            </select></label>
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
    <dialog id="rb-dialog" aria-labelledby="rb-dialog-title">
      <form id="rb-workflow">
        <header class="rb-dialog-header">
          <div>
            <p class="admin-card-kicker">CASA ESKENITA &mdash; FRONT DESK</p>
            <h2 id="rb-dialog-title"></h2>
          </div><button type="button" class="rb-close" data-action="close" aria-label="Close dialog">&times;</button>
        </header>
        <div id="rb-dialog-body"></div>
        <p id="rb-form-error" role="alert"></p>
        <footer class="rb-dialog-footer"><button type="button" class="rb-button secondary" data-action="close">Close</button><button type="submit" class="rb-button" id="rb-submit">Save</button></footer>
      </form>
    </dialog>
  </details>
</div>
<script src="../../assets/js/admin-bookings.js?v=<?= filemtime(__DIR__ . '/../../assets/js/admin-bookings.js') ?>" defer></script>
<script src="../../assets/js/admin-discounts.js" defer></script>

<?php require __DIR__ . '/../../includes/footer.php'; ?>
