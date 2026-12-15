<?php
$adminPage = true;
$activeTab = 'reservations';
require __DIR__ . '/../../includes/header.php';
?>
<div id="reservations-app">
  <section class="admin-page-heading rb-heading d-flex flex-wrap gap-3"><div><p class="admin-eyebrow">FRONT DESK OPERATIONS</p><h1>Reservations &amp; <em>Billing</em></h1><p class="admin-page-intro">Manage arrivals, in-house stays, payment verification, and guest bills.</p></div><div class="rb-actions"><button type="button" class="rb-button" id="walkin-open">+ New Reservation</button></div></section>
  <section class="row g-3 mb-4" id="live-reservation-kpis" aria-label="Front desk summary"></section>
  <section class="rb-card rb-queue" aria-labelledby="live-reservations-title">
    <div class="rb-section-heading">
      <div>
        <p class="admin-card-kicker">THE RESERVATIONS BOOK</p>
        <h2 id="live-reservations-title">Reservations Queue</h2>
      </div><button type="button" class="rb-button secondary" id="live-reservations-refresh">Refresh</button>
    </div>
    <p id="live-reservations-status" role="status">Loading reservations…</p>
    <form id="live-reservation-filters" class="rb-filters">
      <p class="rb-filter-heading"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4"></path></svg> Filter Reservations</p>
      <div class="rb-filter-primary">
        <label class="rb-search"><span>Search Reservations</span><span class="rb-search-input"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m16 16 4 4"></path></svg><input name="search" type="search" placeholder="Guest, booking reference, or room"><button type="button" id="reservation-search-clear" aria-label="Clear search" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg></button></span></label>
        <label><span>View</span><select name="view"><option value="">All Bookings</option><option value="arrivals">Arrivals Today</option><option value="inhouse">In-House</option></select></label>
        <label><span>Status</span><select name="status"><option value="">All Statuses</option><option>Pending</option><option>Confirmed</option><option>Checked-In</option><option>To Be Reviewed</option><option>Completed</option><option>Cancelled</option></select></label>
        <button type="reset" class="rb-button secondary">Reset Filters</button>
      </div>
    </form>
    <div class="rb-booking-list" tabindex="0" aria-label="Reservations table; scroll horizontally for more columns">
      <table class="rb-table rb-booking-table">
        <thead>
          <tr>
            <th>Reference ID</th>
            <th>Guest</th>
            <th>Room</th>
            <th>Check-In</th>
            <th>Check-Out</th>
            <th>Payment</th>
            <th>Total</th>
            <th>Balance</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="live-reservations-rows"></tbody>
      </table>
    </div>
    <div id="reservation-empty" class="rb-booking-empty" role="status" hidden>No Matching Reservations</div>
    <nav id="reservation-pagination" class="rb-booking-pagination" aria-label="Reservation pages"><span id="reservation-page-info" aria-live="polite"></span><div><button type="button" id="reservation-page-prev">Previous</button><span id="reservation-page-number"></span><button type="button" id="reservation-page-next">Next</button></div></nav>
  </section>
  <section class="rb-card rb-queue rb-payments mt-4" aria-labelledby="qr-payments-title" data-qr-payments data-csrf="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>">
    <div class="rb-section-heading">
      <div>
        <p class="admin-card-kicker">PAYMENT VERIFICATION</p>
        <h2 id="qr-payments-title">Payments</h2>
      </div><button type="button" class="rb-button secondary" id="qr-payments-refresh">Refresh</button>
    </div>
    <p id="qr-payments-status" role="status">Loading payments…</p>
    <div class="rb-table-scroll table-responsive" id="qr-payments-table" tabindex="0" aria-label="Payments table; scroll horizontally for more columns">
      <table class="rb-table rb-payments-table">
        <thead>
          <tr>
            <th>Booking ID</th>
            <th>Guest</th>
            <th>Method</th>
            <th>Amount</th>
            <th>Transaction Number</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="qr-payments-rows"></tbody>
      </table>
    </div>
    <div id="qr-payments-empty" class="rb-booking-empty" hidden>No Payments to Show</div>
    <button type="button" class="rb-button secondary" id="qr-payments-more" hidden>Load Older Payments</button>
  </section>
  <dialog id="live-walkin-dialog" aria-labelledby="live-walkin-title">
    <div class="rb-walkin-scroll">
    <header class="rb-dialog-header"><div><p class="admin-card-kicker">FRONT DESK</p><h2 id="live-walkin-title">New Reservation</h2><p class="rb-walkin-intro">Enter the guest and stay details to create a reservation.</p></div><button type="button" class="rb-close" id="walkin-close" aria-label="Close">&times;</button></header>
    <form id="live-walkin-form" class="rb-form-grid mt-3">
      <fieldset class="rb-walkin-section"><legend>Guest Information</legend><div class="rb-walkin-section-fields">
      <label>Existing Guest (Optional)<select name="guest_id" id="live-walkin-guest">
          <option value="">New Guest</option>
        </select></label>
      <label>First Name<input name="first_name" maxlength="100"></label><label>Last Name<input name="last_name" maxlength="100"></label>
      <label>Phone Number<input name="phone" type="tel" inputmode="numeric" autocomplete="tel" pattern="[0-9]{11}" maxlength="11" aria-describedby="walkin-phone-error"><small id="walkin-phone-error" class="rb-walkin-field-error" aria-live="polite"></small></label><label>Email (Optional)<input name="email" type="email" autocomplete="email" maxlength="254" aria-describedby="walkin-email-error"><small id="walkin-email-error" class="rb-walkin-field-error" aria-live="polite"></small></label>
      </div></fieldset>
      <fieldset class="rb-walkin-section"><legend>Stay Details</legend><div class="rb-walkin-section-fields">
      <label>Room<select name="room_id" id="live-walkin-room" required><option value="">Select a Room</option></select></label>
      <label>Package<select name="package">
          <option value="overnight">Overnight</option>
          <option value="day">10-Hour Day</option>
          <option value="night">10-Hour Night</option>
        </select></label>
      <div class="rb-walkin-date-field"><span id="walkin-checkin-label">Check-In Date</span><input type="hidden" name="date"><button type="button" class="rb-walkin-date-trigger" data-date-trigger="date" aria-labelledby="walkin-checkin-label walkin-checkin-value" aria-expanded="false"><span id="walkin-checkin-value">MM/DD/YYYY</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M7 3v4m10-4v4M3 10h18"></path></svg></button><div class="rb-walkin-calendar" data-calendar="date" hidden></div></div>
      <div class="rb-walkin-date-field" id="walkin-checkout-field"><span id="walkin-checkout-label">Check-Out Date</span><input type="hidden" name="checkout_date"><button type="button" class="rb-walkin-date-trigger" data-date-trigger="checkout_date" aria-labelledby="walkin-checkout-label walkin-checkout-value" aria-expanded="false"><span id="walkin-checkout-value">MM/DD/YYYY</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M7 3v4m10-4v4M3 10h18"></path></svg></button><div class="rb-walkin-calendar" data-calendar="checkout_date" hidden></div></div>
      <input type="hidden" name="nights" value="1"><p class="rb-walkin-nights" id="walkin-nights" aria-live="polite">Select check-in and check-out dates.</p>
      <p class="rb-walkin-nights" id="walkin-capacity" aria-live="polite">Select a room to see its guest capacity.</p>
      <label>Adults<input name="adults" type="number" min="1" max="20" step="1" value="2" required disabled></label><label>Children<input name="children_count" type="number" min="0" max="20" step="1" value="0" required disabled></label>
      <div id="walkin-child-ages" class="rb-walkin-child-ages" hidden></div>
      </div></fieldset>
      <fieldset class="rb-walkin-section"><legend>Payment Details</legend><div class="rb-walkin-section-fields">
      <label>Payment Option<select name="payment">
          <option value="cash">Cash</option>
          <option value="card_debit">Credit/Debit Card</option>
        </select></label>
      </div></fieldset>
      <div class="rb-walkin-actions"><button type="submit" class="rb-button">Create Reservation</button></div>
    </form>
    <p id="live-walkin-status" role="status"></p>
    </div>
  </dialog>
</div>
<script src="../../assets/js/admin-bookings.js?v=<?= filemtime(__DIR__ . '/../../assets/js/admin-bookings.js') ?>" defer></script>

<?php require __DIR__ . '/../../includes/footer.php'; ?>
