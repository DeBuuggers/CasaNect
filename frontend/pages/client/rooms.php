<?php
require_once __DIR__ . '/../../../backend/helpers/session.php';
require_once __DIR__ . '/../../../backend/config/connect.php';
start_app_session();
try {
  $catalog = with_database_role('guest', fn(PDO $db) => $db->query('SELECT * FROM casanect.fn_get_rooms(NULL::bigint, false)')->fetchAll(PDO::FETCH_ASSOC));
} catch (Throwable $error) {
  error_log('Room catalog failed: ' . $error->getMessage());
  http_response_code(503);
  exit('Room information is temporarily unavailable.');
}
$images = ['Standard Room' => 'imgImageStandardQueen.png', 'Standard Deluxe' => 'imgImageDeluxeTwin.png', 'Garden Suite' => 'imgImageEskenitaSuite.png'];
$roomTypes = [];
foreach ($catalog as $item) {
  $type = $item['type_name'];
  if (!isset($roomTypes[$type])) {
    $roomTypes[$type] = ['numbers' => [], 'max' => $item['max_occupancy'], 'rate' => number_format((float) $item['rate_1_2_nights']), 'long_rate' => number_format((float) $item['rate_3plus_nights']), 'promo_rate' => number_format((float) $item['rate_10hr_promo']), 'image' => $images[$type] ?? 'imgImageStandardQueen.png', 'comfort_room' => $type === 'Garden Suite' ? 'Private Comfort Room' : 'Shared Comfort Room'];
  }
  $roomTypes[$type]['numbers'][] = $item['room_number'];
}
?>
<!doctype html>
<html lang="en">

<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Rooms</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet">
  <?php include __DIR__ . '/../../includes/styles.php'; ?>
</head>

<body>
  <?php $currentPage = 'rooms';
  include __DIR__ . '/../../includes/header.php'; ?>
  <main class="page-width rooms-page">
    <section class="rooms-intro">
      <p class="eyebrow">Stay with us</p>
      <h1>Find your <em>room</em></h1>
      <p class="section-copy">Explore our rooms and find a comfortable place to stay at Casa Eskenita.</p>
      <a class="pill pill-light rooms-intro-button" href="#available-rooms">See Available Rooms <span><img src="../../assets/img/icons/arrow.svg" alt=""></span></a>
    </section>

    <section class="rooms-list" id="available-rooms" aria-labelledby="rooms-heading">
      <form id="room-availability-search" class="row g-3 mb-4">
        <label class="col-sm-6 col-lg-2">Stay package<select name="package" class="form-control"><option value="overnight">Overnight</option><option value="day">10-hour day</option><option value="night">10-hour night</option></select></label>
        <label class="col-sm-6 col-lg-2">Check-in date<input name="date" type="date" class="form-control" required></label>
        <label class="col-sm-6 col-lg-2">Nights<input name="nights" type="number" class="form-control" min="1" max="60" value="1" required></label>
        <label class="col-sm-6 col-lg-2">Adults<input name="adults" type="number" class="form-control" min="1" max="20" value="2" required></label>
        <label class="col-sm-6 col-lg-2">Child ages in years<input name="ages" class="form-control" placeholder="e.g. 3, 8"></label>
        <div class="col-sm-6 col-lg-2 d-flex align-items-end gap-2"><button class="pill pill-green" type="submit">Check</button><button type="reset" class="btn btn-outline-secondary">Reset</button></div>
        <p id="room-availability-status" role="status"></p>
      </form>
      <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <p class="eyebrow">Our rooms</p>
          <h2 id="rooms-heading">Available <em>rooms</em></h2>
          <p class="rooms-note mb-0">Delve into our rooms and find your perfect place to stay with us.</p>
        </div>
        <div class="room-filter">
          <span class="room-filter-label" id="room-filter-label">Filter by room type</span>
          <div class="dropdown">
            <button class="room-filter-toggle" id="room-type" type="button" data-bs-toggle="dropdown" aria-expanded="false" aria-labelledby="room-filter-label room-filter-value">
              <span id="room-filter-value">All Rooms</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m6 9 6 6 6-6"></path>
              </svg>
            </button>
            <div class="dropdown-menu room-filter-menu" aria-labelledby="room-type">
              <button class="dropdown-item active" type="button" data-room-filter="all" aria-pressed="true">All Rooms</button>
              <?php foreach ($roomTypes as $type => $details): ?>
                <button class="dropdown-item" type="button" data-room-filter="<?= htmlspecialchars($type, ENT_QUOTES, 'UTF-8') ?>" aria-pressed="false"><?= htmlspecialchars($type, ENT_QUOTES, 'UTF-8') ?></button>
              <?php endforeach; ?>
            </div>
          </div>
        </div>
      </div>
      <div class="row g-3" id="room-list">
        <?php foreach ($roomTypes as $type => $details): ?>
          <?php foreach ($details['numbers'] as $number): ?>
            <div class="col-sm-6 col-lg-4 room-listing" data-room-number="<?= htmlspecialchars($number, ENT_QUOTES, 'UTF-8') ?>" data-room-type="<?= htmlspecialchars($type, ENT_QUOTES, 'UTF-8') ?>">
              <article class="room listing-card featured-room-card">
                <div class="room-image">
                  <img src="../../assets/img/rooms/<?= htmlspecialchars($details['image'], ENT_QUOTES, 'UTF-8') ?>" alt="Example of a <?= htmlspecialchars($type, ENT_QUOTES, 'UTF-8') ?>">
                  <span><?= htmlspecialchars($type, ENT_QUOTES, 'UTF-8') ?></span>
                </div>
                <div class="room-body d-flex flex-column flex-grow-1">
                  <h3>Room <?= htmlspecialchars($number, ENT_QUOTES, 'UTF-8') ?></h3>
                  <div class="tags">
                    <span>Up to <?= $details['max'] ?> guests</span>
                    <span>Free Amenities</span>
                    <span><?= htmlspecialchars($details['comfort_room'], ENT_QUOTES, 'UTF-8') ?></span>
                  </div>
                  <div class="listing-bottom mt-auto">
                    <div class="room-price"><strong>&#8369;<?= $details['rate'] ?></strong> / night <a href="booking.php?room=<?= rawurlencode($number) ?>" aria-label="Book room <?= htmlspecialchars($number, ENT_QUOTES, 'UTF-8') ?>">Book</a></div>
                    <div class="rate-details listing-rates"><span><strong>3+ nights:</strong> &#8369;<?= $details['long_rate'] ?> / night</span><span><strong>10-hour promo:</strong> &#8369;<?= $details['promo_rate'] ?></span></div>
                  </div>
                </div>
              </article>
            </div>
          <?php endforeach; ?>
        <?php endforeach; ?>
      </div>
    </section>

    <section class="comfort-info">
      <div class="comfort-info-content">
        <p class="eyebrow">Guest facilities</p>
        <h2>Shared comfort <em>rooms</em></h2>
        <p class="section-copy">Standard Room and Standard Deluxe guests have access to separate shared comfort rooms for male and female guests. Meanwhile, the Garden Suite has its own private comfort room. Our shared comfort rooms are also LGBTQ+ friendly, so LGBTQ+ guests may use which ever comfort room they feel most comfortable with.</p>
        <div class="d-flex flex-wrap gap-2 mt-4"><span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M16 3h5v5"></path>
              <path d="m21 3-6.75 6.75"></path>
              <circle cx="10" cy="14" r="6"></circle>
            </svg>Male Comfort Room</span><span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 15v7"></path>
              <path d="M9 19h6"></path>
              <circle cx="12" cy="9" r="6"></circle>
            </svg>Female Comfort Room</span></div>
      </div>
    </section>
  </main>
  <?php include __DIR__ . '/../../includes/footer.php'; ?>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"></script>
  <script src="../../assets/js/tabs/rooms.js"></script>
</body>

</html>
