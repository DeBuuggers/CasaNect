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
      <a class="booking-back-link" href="rooms.php">&#8592; Back to rooms</a>
      <p class="eyebrow">Your stay at Casa Eskenita</p>
      <h1>Make yourself <em>at home</em></h1>
      <p>Get to know your room, then plan your stay in a few simple steps.</p>
    </div>
    <div class="alert alert-light booking-notice" role="note">Preview only: availability and photos are illustrative. Payments and reservations are not yet available.</div>
    <div class="row g-4 g-lg-5">
      <div class="col-lg-4">
        <aside class="booking-room-card" aria-label="Selected room details">
          <img src="../../assets/img/rooms/<?= $room[3] ?>" alt="Example of <?= htmlspecialchars($room[0], ENT_QUOTES, 'UTF-8') ?>">
          <div class="booking-room-copy">
            <p class="eyebrow">Your selected room</p>
            <h2><?= htmlspecialchars($room[0], ENT_QUOTES, 'UTF-8') ?></h2>
            <p>Room <?= $number ?> · Up to <?= $room[1] ?> guests</p>
            <p>A comfortable space with air conditioning, Wi-Fi, and access to shared male and female comfort rooms.</p>
            <div class="tags"><span>2 guests included</span><span>Wi-Fi</span><span>Air conditioning</span></div><strong>₱<?= number_format($room[2]) ?> <small>/ night for 1–2 nights</small></strong>
            <p>3+ nights: &#8369;<?= number_format($longRate) ?> / night<br>10-hour promo: &#8369;<?= number_format($promoRate) ?></p><a class="booking-change" href="rooms.php">Choose another room →</a>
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
              <p class="booking-help">Checkout stays fixed even if you arrive late, unless an authorized extension is granted.</p>
              <div class="package-options"><label><input type="radio" name="package" value="overnight" checked><span><strong>Overnight</strong><small>2:00 PM check-in · 12:00 NN checkout</small></span></label><label><input type="radio" name="package" value="day"><span><strong>10-Hour Day Promo</strong><small>7:00 AM – 5:00 PM · 10 hours</small></span></label><label><input type="radio" name="package" value="night"><span><strong>10-Hour Night Promo</strong><small>7:00 PM – 5:00 AM next day · 10 hours</small></span></label></div>
              <p class="booking-help">For the night promo, checkout remains at 5:00 AM even if you arrive after 7:00 PM.</p>
            </section>
            <section class="booking-step" data-step="2" hidden>
              <p class="eyebrow">Step 2 of 5</p>
              <h2>Select your <em>date</em></h2>
              <p class="booking-help"><span id="calendar-instruction">Select your check-in date on the calendar.</span></p>
              <div class="availability-calendar" aria-label="Sample room availability calendar">
                <div class="calendar-header">
                  <div><span class="calendar-caption">Room <?= $number ?> availability</span>
                    <h3 id="calendar-month" aria-live="polite"></h3>
                  </div>
                  <div class="calendar-navigation"><button type="button" id="previous-month" aria-label="Previous month">&#8592;</button><button type="button" id="next-month" aria-label="Next month">&#8594;</button></div>
                </div>
                <div class="calendar-weekdays" aria-hidden="true"><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span></div>
                <div class="calendar-grid" id="calendar-grid"></div>
                <div class="calendar-legend"><span><i class="legend-available"></i>Available</span><span><i class="legend-booked"></i>Booked</span><span><i class="legend-selected"></i>Selected</span></div>
              </div>
              <label class="form-label mt-4" for="stay-date">Selected arrival date</label><input class="form-control" type="date" id="stay-date" required>
              <div id="overnight-dates" class="mt-4"><label class="form-label" for="checkout-date">Overnight checkout date</label><input class="form-control" type="date" id="checkout-date">
                <p class="booking-help" id="night-count">Choose a checkout date after your arrival.</p>
              </div>
              <p class="booking-help" id="availability-note"></p><a class="booking-change" href="rooms.php">Choose a different room</a>
            </section>
            <section class="booking-step" data-step="3" hidden>
              <p class="eyebrow">Step 3 of 5</p>
              <h2>Guests &amp; <em>extras</em></h2>
              <p class="booking-help">The base rate covers two guests of any age. Every guest counts toward the <?= $room[1] ?>-person room limit; extra beds do not increase capacity.</p>
              <div class="row g-3">
                <div class="col-sm-6"><label class="form-label" for="adults">Adults</label><input class="form-control" type="number" id="adults" min="1" max="<?= $room[1] ?>" value="2" required></div>
                <div class="col-sm-6"><label class="form-label" for="children">Children</label><input class="form-control" type="number" id="children" min="0" max="<?= $room[1] ?>" value="0" required></div>
              </div>
              <div id="child-ages" class="row g-3 mt-1"></div>
              <p class="booking-help">One additional child aged 5 or below stays free. Other additional guests cost ₱350 each.</p>
              <div class="booking-extras"><label><input type="checkbox" id="extra-bed"> Extra bed · ₱350 <small>Foldable bed with blanket or comforter</small></label><label><input type="checkbox" id="toiletries"> Toothbrush and toothpaste · ₱20</label><label><input type="checkbox" id="slippers"> Slippers · ₱20</label></div>
              <p class="booking-help">Towels are free subject to stock. Shampoo and body wash are included.</p>
              <p id="guest-charge" class="booking-charge"></p>
            </section>
            <section class="booking-step" data-step="4" hidden>
              <p class="eyebrow">Step 4 of 5</p>
              <h2>Payment <em>method</em></h2>
              <div class="package-options"><label><input type="radio" name="payment" value="Cash" checked><span><strong>Cash</strong><small>Pay on check-in; staff verifies payment.</small></span></label><label><input type="radio" name="payment" value="QRPh"><span><strong>QRPh</strong><small>Payment proof will be required for staff verification when booking is available.</small></span></label><label><input type="radio" name="payment" value="Card"><span><strong>Debit or credit card</strong><small>A secure payment gateway will be used when available.</small></span></label></div>
              <p class="booking-help">This preview does not collect payment details or proof.</p>
            </section>
            <section class="booking-step" data-step="5" hidden>
              <p class="eyebrow">Step 5 of 5</p>
              <h2>Review your <em>stay</em></h2>
              <div id="booking-summary" class="booking-summary"></div><label class="receipt-option"><input type="checkbox" id="physical-receipt"> Physical receipt <small>3.5% of discounted subtotal; digital receipt is free</small></label>
              <div id="booking-total" class="booking-total"></div>
              <p class="booking-help">Discounts are not configured in this preview. Cancellation and no-refund terms will be provided before real bookings open.</p>
              <div class="alert alert-light booking-notice">This is a preview. No reservation, payment, hold, receipt, or notification will be created.</div><button class="pill pill-green booking-button" id="preview-confirm" type="button">Confirm preview <span><img src="../../assets/img/icons/arrowdark.svg" alt=""></span></button>
              <div id="preview-result" class="alert alert-light booking-notice mt-3" role="status" hidden>Preview complete. No booking or payment was submitted.</div>
            </section>
            <div id="booking-error" class="alert alert-danger mt-3 d-none" role="alert"></div>
            <div class="booking-actions"><button type="button" id="back-step" class="btn btn-outline-secondary" hidden>Back</button><button type="button" id="next-step" class="pill pill-green booking-button">Continue <span><img src="../../assets/img/icons/arrowdark.svg" alt=""></span></button></div>
          </form>
        </div>
      </div>
    </div>
  </main>
  <?php include __DIR__ . '/../../includes/footer.php'; ?>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"></script>
  <script src="../../assets/js/tabs/booking.js"></script>
</body>

</html>