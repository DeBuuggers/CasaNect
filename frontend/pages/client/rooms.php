<?php
require_once __DIR__ . '/../../../backend/helpers/session.php';
require_once __DIR__ . '/../../../backend/helpers/public_rooms.php';
start_app_session();
try {
  $catalog = with_database_role('guest', 'public_room_catalog');
  $catalog = array_values(array_filter($catalog, static fn(array $room): bool => trim((string) $room['room_number']) !== '405'));
} catch (Throwable $error) {
  error_log('Room catalog failed: ' . $error->getMessage());
  http_response_code(503);
  exit('Room information is temporarily unavailable.');
}
$roomTypes = [];
foreach ($catalog as $item) {
  $roomTypes[$item['type_name']] = true;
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
              <?php foreach ($roomTypes as $type => $_): ?>
                <button class="dropdown-item" type="button" data-room-filter="<?= htmlspecialchars($type, ENT_QUOTES, 'UTF-8') ?>" aria-pressed="false"><?= htmlspecialchars($type, ENT_QUOTES, 'UTF-8') ?></button>
              <?php endforeach; ?>
            </div>
          </div>
        </div>
      </div>
      <div class="row g-3" id="room-list">
        <?php foreach ($catalog as $item): ?>
          <?php $type = $item['type_name']; $number = $item['room_number']; ?>
            <div class="col-sm-6 col-lg-4 room-listing" data-room-number="<?= htmlspecialchars($number, ENT_QUOTES, 'UTF-8') ?>" data-room-type="<?= htmlspecialchars($type, ENT_QUOTES, 'UTF-8') ?>">
              <article class="room listing-card featured-room-card">
                <div class="room-image">
                  <img src="<?= public_room_escape(public_room_photo($item)) ?>" data-room-fallback="<?= public_room_escape(public_room_fallback($item)) ?>" alt="<?= public_room_escape($type . ' in Room ' . $number) ?>">
                  <span><?= htmlspecialchars($type, ENT_QUOTES, 'UTF-8') ?></span>
                </div>
                <div class="room-body d-flex flex-column flex-grow-1">
                  <h3>Room <?= htmlspecialchars($number, ENT_QUOTES, 'UTF-8') ?></h3>
                  <div class="tags">
                    <span>Up to <?= (int) $item['max_occupancy'] ?> guests</span>
                    <?php if ($item['amenities']): ?><span>Free Amenities</span><?php endif; ?>
                    <?php foreach ($item['amenities'] as $amenity): ?>
                      <?php if (stripos($amenity, 'comfort room') !== false): ?><span><?= public_room_escape($amenity) ?></span><?php endif; ?>
                    <?php endforeach; ?>
                  </div>
                  <?php if (!empty($item['type_description'])): ?><p><?= public_room_escape($item['type_description']) ?></p><?php endif; ?>
                  <?php if (!empty($item['description'])): ?><p><?= public_room_escape($item['description']) ?></p><?php endif; ?>
                  <div class="listing-bottom mt-auto">
                    <div class="room-price"><strong>&#8369;<?= public_room_price($item['rate_1_2_nights']) ?></strong> / night <a href="booking.php?room=<?= rawurlencode($number) ?>" aria-label="Book room <?= htmlspecialchars($number, ENT_QUOTES, 'UTF-8') ?>">Book</a></div>
                    <div class="rate-details listing-rates"><span><strong>3+ nights:</strong> &#8369;<?= public_room_price($item['rate_3plus_nights']) ?> / night</span><span><strong>10-hour promo:</strong> &#8369;<?= public_room_price($item['rate_10hr_promo']) ?></span></div>
                  </div>
                </div>
              </article>
            </div>
        <?php endforeach; ?>
      </div>
    </section>

    <section class="comfort-info">
      <div class="comfort-info-content">
        <p class="eyebrow">Guest facilities</p>
        <h2>Shared comfort <em>rooms</em></h2>
        <p class="section-copy">Guests staying in rooms with shared facilities have access to separate comfort rooms for male and female guests. Our shared comfort rooms are also LGBTQ+ friendly, so guests may use whichever comfort room they feel most comfortable with. Please see each room's details for its facilities.</p>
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
  <script src="../../assets/js/public-room-images.js" defer></script>
  <script src="../../assets/js/tabs/rooms.js?v=<?= filemtime(__DIR__ . '/../../assets/js/tabs/rooms.js') ?>"></script>
</body>

</html>
