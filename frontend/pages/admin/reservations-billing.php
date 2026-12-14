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
        <h2 id="live-reservations-title">Reservations queue</h2>
      </div><button type="button" class="rb-button secondary" id="live-reservations-refresh">Refresh</button>
    </div>
    <p id="live-reservations-status" role="status">Loading reservations…</p>
    <form id="live-reservation-filters" class="rb-filters"><div class="rb-filter-primary"><label class="rb-search"><span class="visually-hidden">Search bookings</span><input name="search" type="search" placeholder="Search guest, booking reference, or room"></label><label>View<select name="view"><option value="">All bookings</option><option value="arrivals">Arrivals today</option><option value="inhouse">In-house</option></select></label><label>Stay status<select name="status"><option value="">All statuses</option><option>Pending</option><option>Confirmed</option><option>Checked-In</option><option>To Be Reviewed</option><option>Completed</option><option>Cancelled</option></select></label><button type="reset" class="rb-button secondary">Reset filters</button></div></form>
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
    <button type="button" class="rb-button secondary" id="qr-payments-more" hidden>Load older payments</button>
  </section>
  <dialog id="live-walkin-dialog" aria-labelledby="live-walkin-title">
    <header class="rb-dialog-header"><div><p class="admin-card-kicker">FRONT DESK</p><h2 id="live-walkin-title">New Reservation</h2></div><button type="button" class="rb-close" id="walkin-close" aria-label="Close">&times;</button></header>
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
      <div class="rb-walkin-actions"><button type="submit" class="rb-button">Create reservation</button></div>
    </form>
    <p id="live-walkin-status" role="status"></p>
  </dialog>
  <section class="rb-card mt-4" id="discount-catalog" aria-labelledby="discount-catalog-title" hidden>
    <div class="rb-section-heading"><div><p class="admin-card-kicker">RATES AND OFFERS</p><h2 id="discount-catalog-title">Discount catalog</h2></div></div>
    <form id="discount-catalog-form" class="rb-form-grid mt-3">
      <label>Existing discount<select name="discount_id">
          <option value="">Create a discount</option>
        </select></label>
      <label>Code<input name="code" required maxlength="50" pattern="[A-Za-z0-9_-]+"></label>
      <label>Name<input name="name" required maxlength="100"></label>
      <label>Percentage<input name="percent" type="number" min="0" max="100" step="0.01" value="0" required></label>
      <label>Fixed amount<input name="fixed" type="number" min="0" step="0.01" value="0" required></label>
      <div class="rb-discount-actions">
        <label class="rb-discount-active"><input name="is_active" type="checkbox" checked> <span>Active discount</span></label>
        <button type="submit" class="rb-button">Save discount</button>
      </div>
    </form>
    <p id="discount-catalog-status" role="status">Enter either a percentage or fixed amount.</p>
  </section>
</div>
<script src="../../assets/js/admin-bookings.js?v=<?= filemtime(__DIR__ . '/../../assets/js/admin-bookings.js') ?>" defer></script>
<script src="../../assets/js/admin-discounts.js" defer></script>

<?php require __DIR__ . '/../../includes/footer.php'; ?>
