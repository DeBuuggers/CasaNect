<?php
$rooms = [
  102 => ['Standard Room', 3, 1450, 'imgImageStandardQueen.png'],
  104 => ['Standard Room', 3, 1450, 'imgImageStandardQueen.png'],
  201 => ['Standard Room', 3, 1450, 'imgImageStandardQueen.png'],
  202 => ['Standard Room', 3, 1450, 'imgImageStandardQueen.png'],
  203 => ['Standard Room', 3, 1450, 'imgImageStandardQueen.png'],
  101 => ['Standard Deluxe', 5, 1850, 'imgImageDeluxeTwin.png'],
  103 => ['Standard Deluxe', 5, 1850, 'imgImageDeluxeTwin.png'],
  108 => ['Garden Suite', 3, 1950, 'imgImageEskenitaSuite.png'],
];
$number = filter_input(INPUT_GET, 'room', FILTER_VALIDATE_INT);
if (!$number || !isset($rooms[$number])) {
  header('Location: rooms.php');
  exit;
}
$room = $rooms[$number];
$longRate = $room[0] === 'Standard Room' ? 1250 : ($room[0] === 'Standard Deluxe' ? 1650 : 1750);
$promoRate = $room[0] === 'Standard Room' ? 899 : ($room[0] === 'Standard Deluxe' ? 999 : 1200);
$roomDescriptions = [
  'Standard Room' => 'A cozy room with one queen-size bed for a comfortable stay.',
  'Standard Deluxe' => 'A comfortable room with two queen-size beds, ideal for staying together.',
  'Garden Suite' => 'A suite with one queen-size bed and separate living, dining, and kitchen areas.',
];
?>
<!doctype html>
<html lang="en">

<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Book a Room</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet">
  <?php include __DIR__ . '/../../includes/styles.php'; ?>
</head>

<body>
  <?php $currentPage = 'rooms';
  include __DIR__ . '/../../includes/header.php'; ?>
  <main class="page-width booking-page" id="booking" data-number="<?= $number ?>" data-type="<?= htmlspecialchars($room[0], ENT_QUOTES, 'UTF-8') ?>" data-max="<?= $room[1] ?>" data-rate="<?= $room[2] ?>" data-long-rate="<?= $longRate ?>" data-promo-rate="<?= $promoRate ?>">
    <div class="booking-heading">
      <a class="booking-back-link" href="rooms.php">Back to Rooms</a>
      <p class="eyebrow">Your stay at Casa Eskenita</p>
      <h1>Make yourself <br><em>at home</em></h1>
      <p>Explore your selected room and plan a comfortable stay in a few simple steps.</p>
    </div>
    <div class="row g-4 g-lg-5">
      <div class="col-lg-4">
        <aside class="booking-room-card" aria-label="Selected room details">
          <div class="booking-room-image"><img src="../../assets/img/rooms/<?= $room[3] ?>" alt="Example of <?= htmlspecialchars($room[0], ENT_QUOTES, 'UTF-8') ?>"></div>
          <div class="booking-room-copy">
            <p class="eyebrow">Your selected room</p>
            <div class="booking-room-heading"><h2>Room <?= $number ?></h2><span class="booking-room-type"><?= htmlspecialchars($room[0], ENT_QUOTES, 'UTF-8') ?></span></div>
            <p><?= htmlspecialchars($roomDescriptions[$room[0]], ENT_QUOTES, 'UTF-8') ?></p>
            <div class="tags"><span>Up to <?= $room[1] ?> guests</span><span><?= $number === 108 ? 'Private Comfort Room' : 'Shared Comfort Room' ?></span></div><strong>&#8369;<?= number_format($room[2]) ?> <small>/ night</small></strong>
            <div class="booking-room-promos">
              <h3>Promo Rates</h3>
              <div><span>3 or more nights:</span><b>&#8369;<?= number_format($longRate) ?> / night</b></div>
              <div><span>10-hour promo:</span><b>&#8369;<?= number_format($promoRate) ?></b></div>
            </div>
          </div>
        </aside>
      </div>
      <div class="col-lg-8">
        <div class="booking-panel">
          <div class="booking-progress" aria-label="Booking progress">
            <span data-progress="1"><b>1</b><small>Package</small></span>
            <span data-progress="2"><b>2</b><small>Dates</small></span>
            <span data-progress="3"><b>3</b><small>Guests</small></span>
            <span data-progress="4"><b>4</b><small>Payment</small></span>
            <span data-progress="5"><b>5</b><small>Review</small></span>
          </div>
          <form id="booking-form" novalidate>
            <section class="booking-step" data-step="1">
              <p class="eyebrow">Step 1 of 5</p>
              <h2>Choose your <em>stay</em></h2>
              <p class="booking-help booking-schedule-note">Checkout follows the fixed time of your selected package. If you arrive late, your checkout time stays the same.</p>
              <div class="package-options">
                <label><input type="radio" name="package" value="overnight" aria-describedby="package-overnight"><span><strong>Overnight</strong><small class="package-description" id="package-overnight" hidden>Check in from 2:00 PM and check out at 12:00 NN on your selected checkout date. Checkout remains at 12:00 NN even if you arrive late. Stays of three nights or more receive a lower nightly rate.</small></span></label>
                <label><input type="radio" name="package" value="day" aria-describedby="package-day"><span><strong>10-Hour Day Promo</strong><small class="package-description" id="package-day" hidden>Enjoy a daytime stay from 7:00 AM until 5:00 PM on the same day. Checkout remains at 5:00 PM even if you arrive late.</small></span></label>
                <label><input type="radio" name="package" value="night" aria-describedby="package-night"><span><strong>10-Hour Night Promo</strong><small class="package-description" id="package-night" hidden>Stay from 7:00 PM until 5:00 AM the next day. Checkout remains at 5:00 AM even if you arrive late.</small></span></label>
              </div>
            </section>
            <section class="booking-step" data-step="2" hidden>
              <p class="eyebrow">Step 2 of 5</p>
              <h2>Select your <em>date</em></h2>
              <p class="booking-help calendar-instruction"><span id="calendar-instruction">Choose your check-in date on the calendar to start planning your stay.</span></p>
              <div class="availability-calendar" aria-label="Sample room availability calendar">
                <div class="calendar-header">
                  <span class="calendar-caption">Room <?= $number ?> availability</span>
                  <div class="calendar-navigation"><button type="button" id="previous-month" aria-label="Previous month"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg></button><h3 id="calendar-month" aria-live="polite"></h3><button type="button" id="next-month" aria-label="Next month"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"></path></svg></button></div>
                </div>
                <div class="calendar-weekdays" aria-hidden="true"><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span></div>
                <div class="calendar-grid" id="calendar-grid"></div>
                <div class="calendar-legend"><span><i class="legend-available"></i>Available</span><span><i class="legend-booked"></i>Booked</span><span><i class="legend-selected"></i>Selected</span></div>
              </div>
              <div id="calendar-error" class="alert alert-danger booking-error mt-3 d-none" role="alert"></div>
              <div class="booking-date-fields">
                <div class="booking-date-field"><label class="form-label" for="stay-date">Selected Arrival Date</label><div class="booking-date-input"><div class="date-input-display"><input class="form-control" type="date" id="stay-date" required><span aria-hidden="true">MM/DD/YYYY</span></div><button class="date-picker-toggle" type="button" aria-label="Choose arrival date" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M7 3v4m10-4v4M3 10h18"></path></svg></button></div><div class="date-picker" hidden></div></div>
                <div class="booking-date-field" id="overnight-dates"><label class="form-label" for="checkout-date">Check-Out Date</label><div class="booking-date-input"><div class="date-input-display"><input class="form-control" type="date" id="checkout-date"><span aria-hidden="true">MM/DD/YYYY</span></div><button class="date-picker-toggle" type="button" aria-label="Choose check-out date" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M7 3v4m10-4v4M3 10h18"></path></svg></button></div><div class="date-picker" hidden></div>
                  <p class="booking-help" id="night-count">Choose a checkout date after your arrival.</p>
                </div>
              </div>
            </section>
            <section class="booking-step" data-step="3" hidden>
              <p class="eyebrow">Step 3 of 5</p>
              <h2>Guests &amp; <em>Extras</em></h2>
              <p class="booking-help guest-intro">The base rate covers two guests of any age. Every guest counts toward the <?= $room[1] ?>-person room limit; extra beds do not increase capacity.</p>
              <div class="row g-3 guest-counts">
                <div class="col-sm-6"><div class="guest-field guest-count-field"><label class="form-label" for="adults">Adults</label><div class="guest-counter"><button type="button" data-counter="adults" data-change="-1" aria-label="Remove one adult">−</button><input class="form-control" type="number" id="adults" min="1" max="<?= $room[1] ?>" step="1" value="2" required><button type="button" data-counter="adults" data-change="1" aria-label="Add one adult">+</button></div></div></div>
                <div class="col-sm-6"><div class="guest-field guest-count-field"><label class="form-label" for="children">Children</label><div class="guest-counter"><button type="button" data-counter="children" data-change="-1" aria-label="Remove one child">−</button><input class="form-control" type="number" id="children" min="0" max="<?= $room[1] ?>" step="1" value="0" required><button type="button" data-counter="children" data-change="1" aria-label="Add one child">+</button></div></div></div>
              </div>
              <div class="child-ages-panel" id="child-ages-panel" hidden><h3>Children’s ages</h3><p>Select each child’s age to calculate accommodation charges.</p><div id="child-ages" class="child-ages-grid"></div></div>
              <p class="booking-help guest-policy">One additional child aged 5 or below stays free. Other additional guests cost ₱350 each.</p>
              <h3 class="guest-extras-title">Optional <em>add-ons</em></h3>
              <div class="booking-extras">
                <div class="booking-extra"><label><input type="checkbox" id="extra-bed"><span><strong>Extra Bed <b>₱350</b></strong><small><em>Foldable bed with blanket or comforter</em></small></span></label></div>
                <div class="booking-extra"><label><input type="checkbox" id="toiletries"><span><strong>Toothbrush and Toothpaste <b>₱20 each</b></strong></span></label><div class="extra-quantity"><label for="toiletries-quantity">Quantity</label><input class="form-control" type="number" id="toiletries-quantity" min="1" step="1" value="1" required disabled></div></div>
                <div class="booking-extra"><label><input type="checkbox" id="slippers"><span><strong>Slippers <b>₱20 each</b></strong></span></label><div class="extra-quantity"><label for="slippers-quantity">Quantity</label><input class="form-control" type="number" id="slippers-quantity" min="1" step="1" value="1" required disabled></div></div>
              </div>
              <section class="discount-card" aria-labelledby="discount-card-title">
                <div class="discount-heading"><div><span class="discount-kicker">Optional</span><h3 id="discount-card-title">PWD or Senior Citizen <em>Discount</em></h3></div></div>
                <p>Present only one PWD or Senior Citizen card at check-in for staff verification. The amount shown remains at the regular rate until the discount is confirmed.</p>
                <p class="discount-note">If approved at check-in, any eligible difference already paid will be returned.</p>
              </section>
              <div class="booking-charge" aria-live="polite"><span class="guest-charge-title">Additional Guest Charge</span><div id="guest-charge"></div></div>
            </section>
            <section class="booking-step" data-step="4" hidden>
              <p class="eyebrow">Step 4 of 5</p>
              <h2>Payment <em>method</em></h2>
              <p class="booking-help booking-schedule-note">Choose how you would like to settle your stay. Select a payment method to see its details.</p>
              <div class="package-options payment-options">
                <label><input type="radio" name="payment" value="Cash" aria-describedby="payment-cash"><span><strong>Cash</strong><small class="package-description" id="payment-cash" hidden>Pay in cash at check-in. Our staff will assist you with your payment when you arrive.</small></span></label>
                <label><input type="radio" name="payment" value="Maya &amp; GCash" aria-describedby="payment-qr"><span><strong>Maya &amp; GCash</strong><small class="package-description" id="payment-qr" hidden>Choose Maya or GCash, then provide a payment screenshot for staff verification. The 15-minute payment window starts when you select this option.</small></span></label>
                <label><input type="radio" name="payment" value="Card" aria-describedby="payment-card"><span><strong>Debit or Credit Card</strong><small class="package-description" id="payment-card" hidden>Pay by debit or credit card at check-in. Please arrive 45 minutes before your scheduled check-in time so our staff can help settle your card payment.</small></span></label>
              </div>
              <p class="qr-reminder" id="payment-expired" role="status" hidden>The payment window has ended. Please choose a payment method again.</p>
              <section class="qr-payment" id="qr-payment" aria-labelledby="qr-payment-title" hidden>
                <div class="qr-payment-heading"><div><h3 id="qr-payment-title">Maya &amp; GCash <em>Payment</em></h3></div><span class="qr-timer" id="qr-timer">15:00</span></div>
                <p class="qr-copy">Choose your preferred payment method and provide a screenshot for staff verification.</p>
                <div class="wallet-options" role="group" aria-label="Choose a payment app"><label><input type="radio" name="wallet" value="Maya"><span>Maya</span></label><label><input type="radio" name="wallet" value="GCash"><span>GCash</span></label></div>
                <div class="qr-placeholder" id="wallet-placeholder"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect><path d="M14 14h3v3h-3zM20 14v3m-6 3h3m3-1v2"></path></svg><span id="wallet-placeholder-text">Select Maya or GCash to view payment details.</span></div>
                <p class="qr-reminder" id="qr-reminder" role="status" hidden></p>
                <div id="qr-details" class="qr-details"><label class="form-label" for="qr-proof">Payment Screenshot</label><input class="form-control" id="qr-proof" type="file" accept="image/*"></div>
              </section>
            </section>
            <section class="booking-step" data-step="5" hidden>
              <p class="eyebrow">Step 5 of 5</p>
              <h2>Review your <em>stay</em></h2>
              <p class="booking-help booking-schedule-note">Take a moment to check your stay details and charges before continuing.</p>
              <div id="booking-summary" class="booking-summary"></div>
              <div class="receipt-total-row"><label class="receipt-option"><input type="checkbox" id="physical-receipt"><span>Physical Receipt (Optional)</span></label><div id="booking-total" class="booking-total"></div></div>
              <ul class="booking-help review-details-note"><li>A physical receipt costs 3.5% of the subtotal shown. A digital receipt is free when an email address is provided.</li><li>PWD and Senior Citizen discounts are subject to staff verification at check-in and are not deducted from the total shown.</li><li>Cancellation and no-refund terms will be provided before bookings open.</li></ul>
            </section>
            <div id="booking-error" class="alert alert-danger booking-error mt-3 d-none" role="alert"></div>
            <div class="booking-actions"><button type="button" id="back-step" class="btn btn-outline-secondary" hidden>Back</button><button type="button" id="next-step" class="pill pill-green booking-button" aria-disabled="true">Continue <span><img src="../../assets/img/icons/arrowdark.svg" alt=""></span></button><button class="pill pill-green booking-button" id="preview-confirm" type="button" hidden>Confirm Booking <span><img src="../../assets/img/icons/arrowdark.svg" alt=""></span></button></div>
          </form>
        </div>
        <section class="booking-amenities" id="booking-amenities" aria-labelledby="booking-amenities-title">
          <h3 id="booking-amenities-title">Free Room Amenities</h3>
          <p class="booking-amenities-description">Enjoy these complimentary amenities for a more comfortable stay!</p>
          <ul>
            <li><span class="amenity-icon"><img src="../../assets/img/icons/wifi.svg" alt=""></span><span>Free Wi-Fi</span></li>
            <li><span class="amenity-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="10" rx="2"></rect><path d="M7 18c1-1 1-2 0-3m5 5c1-1 1-2 0-3m5 1c1-1 1-2 0-3M7 11h10"></path></svg></span><span>Air-conditioned Rooms</span></li>
            <li><span class="amenity-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="13" rx="2"></rect><path d="M8 21h8m-4-3v3"></path></svg></span><span>LED TV with Cable Channels</span></li>
            <li><span class="amenity-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6m-5 0v3m4-3v3M8 6h8l1 3v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9l1-3Zm2 7h4m-2-2v4"></path></svg></span><span>Toiletries <small>Shower Gel, Shampoo with Conditioner, Liquid Soap, Tissue, Bath Towels</small></span></li>
            <li><span class="amenity-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"></rect><circle cx="10" cy="12" r="3"></circle><path d="M10 9v6m-3-3h6m4-4h.01M17 11h.01M17 14h.01M7 20v1m10-1v1"></path></svg></span><span>Digital Safety Box</span></li>
          </ul>
        </section>
      </div>
    </div>
  </main>
  <dialog class="booking-confirmation" id="booking-confirmation" aria-labelledby="confirmation-title">
    <div class="confirmation-content">
      <div class="confirmation-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l4 4L19 6"></path></svg></div>
      <h2 id="confirmation-title">Booking <em>Confirmed!</em></h2>
      <div id="confirmation-summary" class="booking-summary"></div>
      <div class="confirmation-actions"><a href="../../../index.php">Back to Home</a><a href="../../../index.php">View My Bookings</a></div>
    </div>
  </dialog>
  <?php include __DIR__ . '/../../includes/footer.php'; ?>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"></script>
  <script src="../../assets/js/tabs/booking.js?v=<?= filemtime(__DIR__ . '/../../assets/js/tabs/booking.js') ?>"></script>
</body>

</html>
