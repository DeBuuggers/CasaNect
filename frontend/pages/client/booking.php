<?php
require_once __DIR__ . '/../../../backend/helpers/session.php';
require_once __DIR__ . '/../../../backend/helpers/public_rooms.php';
start_app_session();
$number = $_GET['room'] ?? '';
if (!is_string($number) || trim($number) === '' || mb_strlen($number) > 30) {
  header('Location: rooms.php');
  exit;
}
$number = trim($number);
try {
  [$rooms, $addons] = with_database_role('guest', function (PDO $db) {
    return [
      public_room_catalog($db),
      $db->query('SELECT * FROM casanect.fn_guest_booking_addons()')->fetchAll(PDO::FETCH_ASSOC),
    ];
  });
} catch (Throwable $error) {
  error_log('Room catalog failed: ' . $error->getMessage());
  http_response_code(503);
  exit('Room information is temporarily unavailable.');
}
$physicalReceiptRate = null;
try {
  $rate = database()->query("SELECT casanect.int_lookup_fee('PHYSICAL_RECEIPT_FEE')")->fetchColumn();
  if (is_numeric($rate) && (float) $rate >= 0 && (float) $rate <= 100) $physicalReceiptRate = rtrim(rtrim(number_format((float) $rate, 2, '.', ''), '0'), '.');
} catch (Throwable $error) {
  error_log('Physical receipt fee unavailable: ' . $error->getMessage());
}
$selectedRoom = null;
foreach ($rooms as $item) if ($number === $item['room_number']) { $selectedRoom = $item; break; }
if (!$selectedRoom) {
  header('Location: rooms.php');
  exit;
}
$room = [$selectedRoom['type_name'], (int) $selectedRoom['max_occupancy'], (float) $selectedRoom['rate_1_2_nights']];
$longRate = (float) $selectedRoom['rate_3plus_nights'];
$promoRate = (float) $selectedRoom['rate_10hr_promo'];
$numberHtml = htmlspecialchars($number, ENT_QUOTES, 'UTF-8');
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
  <main class="page-width booking-page" id="booking" data-room-id="<?= (int) $selectedRoom['room_id'] ?>" data-csrf="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>" data-logged-in="<?= (isset($_SESSION['user']) && ($_SESSION['user']['role_name'] ?? '') === 'guest') ? 'true' : 'false' ?>" data-number="<?= $numberHtml ?>" data-type="<?= htmlspecialchars($room[0], ENT_QUOTES, 'UTF-8') ?>" data-max="<?= $room[1] ?>" data-rate="<?= $room[2] ?>" data-long-rate="<?= $longRate ?>" data-promo-rate="<?= $promoRate ?>">
    <?php if (($_GET['payment_expired'] ?? '') === '1'): ?>
      <div class="alert alert-warning" role="alert">The payment window for your previous reservation has expired. Please choose your dates and book again. If you already paid, <a href="contact.php" class="alert-link">contact the hotel</a> before paying again.</div>
    <?php endif; ?>
    <div class="booking-heading">
      <a class="booking-back-link" href="rooms.php">Back to Rooms</a>
      <p class="eyebrow">Your stay at Casa Eskenita</p>
      <h1>Make yourself <br><em>at home</em></h1>
      <p>Explore your selected room and plan a comfortable stay in a few simple steps.</p>
    </div>
    <div class="row g-4 g-lg-5">
      <div class="col-lg-4">
        <aside class="booking-room-card" aria-label="Selected room details">
          <div data-room-gallery>
            <div class="booking-room-image"><img data-room-cover src="<?= public_room_escape(public_room_photo($selectedRoom)) ?>" data-room-fallback="<?= public_room_escape(public_room_fallback($selectedRoom)) ?>" alt="<?= public_room_escape($room[0] . ' in Room ' . $number) ?>"></div>
            <?php if (count($selectedRoom['photos']) > 1): ?>
              <div class="booking-room-thumbnails" role="group" aria-label="Room photos">
                <?php foreach ($selectedRoom['photos'] as $index => $photo): ?>
                  <button type="button" data-room-photo="<?= public_room_escape($photo) ?>" data-photo-alt="<?= public_room_escape('Room ' . $number . ' photo ' . ($index + 1)) ?>" aria-label="View room photo <?= $index + 1 ?>" aria-pressed="<?= $index === 0 ? 'true' : 'false' ?>"><img src="<?= public_room_escape($photo) ?>" data-room-fallback="<?= public_room_escape(public_room_fallback($selectedRoom)) ?>" alt=""></button>
                <?php endforeach; ?>
              </div>
            <?php endif; ?>
          </div>
          <div class="booking-room-copy">
            <p class="eyebrow">Your selected room</p>
            <div class="booking-room-heading"><h2>Room <?= $numberHtml ?></h2><span class="booking-room-type"><?= htmlspecialchars($room[0], ENT_QUOTES, 'UTF-8') ?></span></div>
            <?php if (!empty($selectedRoom['type_description'])): ?><p><?= public_room_escape($selectedRoom['type_description']) ?></p><?php endif; ?>
            <?php if (!empty($selectedRoom['description'])): ?><p><?= public_room_escape($selectedRoom['description']) ?></p><?php endif; ?>
            <div class="tags"><span>Up to <?= $room[1] ?> guests</span><?php foreach ($selectedRoom['amenities'] as $amenity): ?><?php if (stripos($amenity, 'comfort room') !== false): ?><span><?= public_room_escape($amenity) ?></span><?php endif; ?><?php endforeach; ?></div><strong>&#8369;<?= public_room_price($room[2]) ?> <small>/ night</small></strong>
            <div class="booking-room-promos">
              <h3>Promo Rates</h3>
              <div><span>3 or more nights:</span><b>&#8369;<?= public_room_price($longRate) ?> / night</b></div>
              <div><span>10-hour promo:</span><b>&#8369;<?= public_room_price($promoRate) ?></b></div>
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
              <p class="booking-help booking-schedule-note"><em>Checkout follows the fixed time of your selected package. If you arrive late, your checkout time stays the same.</em></p>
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
              <button type="button" class="booking-change" id="change-arrival-date" hidden>Change Arrival Date</button>
              <div class="availability-calendar" aria-label="Select stay dates">
                <div class="calendar-header">
                  <span class="calendar-caption">Room <?= $numberHtml ?> availability</span>
                  <div class="calendar-navigation"><button type="button" id="previous-month" aria-label="Previous month"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg></button><h3 id="calendar-month" aria-live="polite"></h3><button type="button" id="next-month" aria-label="Next month"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"></path></svg></button></div>
                </div>
                <div class="calendar-weekdays" aria-hidden="true"><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span></div>
                <div class="calendar-grid" id="calendar-grid"></div>
                <div class="calendar-legend"><span><i class="legend-booked"></i>Booked</span><span><i class="legend-selected"></i>Selected</span></div>
                <div class="availability-pill" id="calendar-availability-status" data-state="idle" role="status" aria-live="polite"><span class="availability-pill-icon" id="calendar-status-icon" aria-hidden="true">i</span><span id="calendar-status-text">Choose your dates to check availability.</span></div>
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
              <p class="booking-help guest-policy">One additional child aged 5 or below stays free. Other guests beyond the base occupancy are charged at the current extra-guest rate per night or promo stay. All children count toward room capacity.</p>
              <h3 class="guest-extras-title">Optional <em>add-ons</em></h3>
              <p class="booking-help">Selected items reserve stock when you book. Stock is released if the booking is cancelled.</p>
              <div class="booking-extras">
                <?php foreach ($addons as $addon): $code = htmlspecialchars($addon['add_on_code'], ENT_QUOTES, 'UTF-8'); $stock = $addon['available_stock']; ?>
                <div class="booking-extra"><label><input type="checkbox" data-booking-addon="<?= $code ?>" data-addon-name="<?= htmlspecialchars($addon['add_on_name'], ENT_QUOTES, 'UTF-8') ?>" data-addon-price="<?= htmlspecialchars($addon['amount'], ENT_QUOTES, 'UTF-8') ?>" <?= $stock !== null && (int) $stock < 1 ? 'disabled' : '' ?>><span><strong><?= htmlspecialchars($addon['add_on_name'], ENT_QUOTES, 'UTF-8') ?> <b>&#8369;<?= number_format((float) $addon['amount'], 2) ?> each</b></strong><?php if ($stock !== null && (int) $stock < 1): ?><small>Out of stock</small><?php endif; ?></span></label>
                  <?php if ($addon['add_on_code'] !== 'ADD_EXTRA_BED'): ?><div class="extra-quantity"><label for="quantity-<?= $code ?>">Quantity</label><input class="form-control" type="number" id="quantity-<?= $code ?>" data-addon-quantity="<?= $code ?>" min="1" max="<?= $stock === null ? 20 : min(20, (int) $stock) ?>" step="1" value="1" disabled></div><?php endif; ?>
                </div>
                <?php endforeach; ?>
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
                <label><input type="radio" name="payment" value="Maya &amp; GCash" aria-describedby="payment-qr"><span><strong>Maya &amp; GCash</strong><small class="package-description" id="payment-qr" hidden>Reserve first, then scan the QR and upload your payment screenshot within 15 minutes. Staff will verify your payment at the hotel.</small></span></label>
                <label><input type="radio" name="payment" value="Card" aria-describedby="payment-card"><span><strong>Debit or Credit Card</strong><small class="package-description" id="payment-card" hidden>Pay by debit or credit card at check-in. For advance bookings, please arrive 45 minutes before your scheduled check-in time. If you book after check-in begins, settle your payment upon arrival. Your check-out time remains fixed.</small></span></label>
              </div>
            </section>
            <section class="booking-step" data-step="5" hidden>
              <p class="eyebrow">Step 5 of 5</p>
              <h2>Review your <em>stay</em></h2>
              <p class="booking-help booking-schedule-note">Take a moment to check your stay details and charges before continuing.</p>
              <div id="booking-summary" class="booking-summary"></div>
              <div class="receipt-total-row"><label class="receipt-option"><input type="checkbox" id="physical-receipt" <?= $physicalReceiptRate === null ? 'disabled' : '' ?>><span>Physical Receipt (Optional)</span></label><div id="booking-total" class="booking-total"></div></div>
              <ul class="booking-help review-details-note"><li><?= $physicalReceiptRate === null ? 'Physical receipts are currently unavailable. Please ask the front desk.' : 'A physical receipt costs ' . htmlspecialchars($physicalReceiptRate, ENT_QUOTES, 'UTF-8') . '% of the subtotal shown.' ?></li><li>PWD and Senior Citizen discounts are subject to staff verification at check-in and are not deducted from the total shown.</li></ul>
            </section>
            <div id="booking-error" class="alert alert-danger booking-error mt-3 d-none" role="alert"></div>
            <div class="booking-actions"><button type="button" id="back-step" class="btn btn-outline-secondary" hidden>Back</button><button type="button" id="next-step" class="pill pill-green booking-button" aria-disabled="<?= (isset($_SESSION['user']) && ($_SESSION['user']['role_name'] ?? '') === 'guest') ? 'true' : 'false' ?>"><?= (isset($_SESSION['user']) && ($_SESSION['user']['role_name'] ?? '') === 'guest') ? 'Continue' : 'Log In' ?> <span><img src="../../assets/img/icons/arrowdark.svg" alt=""></span></button><button class="pill pill-green booking-button" id="preview-confirm" type="button" hidden>Confirm Booking <span><img src="../../assets/img/icons/arrowdark.svg" alt=""></span></button></div>
          </form>
        </div>
        <section class="booking-amenities" id="booking-amenities" aria-labelledby="booking-amenities-title">
          <h3 id="booking-amenities-title">Free Room Amenities</h3>
          <p class="booking-amenities-description">Enjoy these complimentary amenities for a more comfortable stay!</p>
          <ul>
            <?php foreach ($selectedRoom['amenities'] as $amenity): ?>
              <?php
                $amenityName = mb_strtolower($amenity);
                if (str_contains($amenityName, 'comfort room') || in_array(trim($amenityName), ['standard bedding & comforter', 'garden view patio'], true)) continue;
                $icon = str_contains($amenityName, 'wi-fi') || str_contains($amenityName, 'wifi') ? 'wifi.svg' : null;
              ?>
              <li><span class="amenity-icon" aria-hidden="true">
                <?php if ($icon): ?><img src="../../assets/img/icons/<?= $icon ?>" alt="">
                <?php elseif (str_contains($amenityName, 'air')): ?><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="10" rx="2"></rect><path d="M7 18c1-1 1-2 0-3m5 5c1-1 1-2 0-3m5 1c1-1 1-2 0-3M7 11h10"></path></svg>
                <?php elseif (str_contains($amenityName, 'tv') || str_contains($amenityName, 'television')): ?><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="13" rx="2"></rect><path d="M8 21h8m-4-3v3"></path></svg>
                <?php elseif (str_contains($amenityName, 'toiletr')): ?><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6m-5 0v3m4-3v3M8 6h8l1 3v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9l1-3Zm2 7h4m-2-2v4"></path></svg>
                <?php elseif (str_contains($amenityName, 'safety box') || str_contains($amenityName, 'safe box')): ?><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"></rect><circle cx="10" cy="12" r="3"></circle><path d="M10 9v6m-3-3h6m4-4h.01M17 11h.01M17 14h.01M7 20v1m10-1v1"></path></svg>
                <?php else: ?>&#10003;<?php endif; ?>
              </span><span><?= public_room_escape($amenity) ?></span></li>
            <?php endforeach; ?>
          </ul>
        </section>
      </div>
    </div>
  </main>
  <dialog class="booking-confirmation" id="booking-confirmation" aria-labelledby="confirmation-title">
    <div class="confirmation-content">
      <div class="confirmation-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l4 4L19 6"></path></svg></div>
      <h2 id="confirmation-title">Booking <em>received</em></h2>
      <div class="confirmation-reference"><strong>Booking Reference</strong><span id="confirmation-reference"></span></div>
      <p class="confirmation-notice text-center" id="confirmation-notice" role="status"></p>
      <div id="confirmation-summary" class="booking-summary"></div>
      <button type="button" class="pill pill-green" id="confirmation-pay-qr" hidden>Proceed to QR Code Payment</button>
      <div class="confirmation-actions"><a href="../../../index.php">Back to Home</a><a href="../../../index.php?view=bookings">View My Bookings</a></div>
    </div>
  </dialog>
  <?php include __DIR__ . '/../../includes/footer.php'; ?>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"></script>
  <script src="../../assets/js/public-room-images.js" defer></script>
  <script src="../../assets/js/tabs/booking.js?v=<?= filemtime(__DIR__ . '/../../assets/js/tabs/booking.js') ?>"></script>
</body>

</html>
