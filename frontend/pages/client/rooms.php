<?php
$roomTypes = [
  'Standard Room' => ['numbers' => [102, 104, 201, 202, 203], 'max' => 3, 'rate' => '1,450', 'long_rate' => '1,250', 'promo_rate' => '899', 'image' => 'imgImageStandardQueen.png', 'amenities' => ['Air conditioning', 'Wi-Fi', 'Shared comfort room']],
  'Standard Deluxe' => ['numbers' => [101, 103], 'max' => 5, 'rate' => '1,850', 'long_rate' => '1,650', 'promo_rate' => '999', 'image' => 'imgImageDeluxeTwin.png', 'amenities' => ['Air conditioning', 'Wi-Fi', 'Shared comfort room']],
  'Garden Suite' => ['numbers' => [108], 'max' => 3, 'rate' => '1,950', 'long_rate' => '1,750', 'promo_rate' => '1,200', 'image' => 'imgImageEskenitaSuite.png', 'amenities' => ['Air conditioning', 'Wi-Fi', 'Shared comfort room']],
];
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
    </section>

    <section class="rooms-list" aria-labelledby="rooms-heading">
      <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
        <div>
          <p class="eyebrow">Our rooms</p>
          <h2 id="rooms-heading">Available <em>rooms</em></h2>
        </div>
        <div class="room-filter">
          <label for="room-type" class="form-label">Filter by room type</label>
          <select class="form-select" id="room-type">
            <option value="all">All room types</option>
            <?php foreach ($roomTypes as $type => $details): ?>
              <option value="<?= htmlspecialchars($type, ENT_QUOTES, 'UTF-8') ?>"><?= htmlspecialchars($type, ENT_QUOTES, 'UTF-8') ?></option>
            <?php endforeach; ?>
          </select>
        </div>
      </div>
      <p class="rooms-note mb-4">Availability, amenities, and photos are for illustration. Rates shown are for 1–2 overnight stays.</p>
      <div class="row g-3" id="room-list">
        <?php foreach ($roomTypes as $type => $details): ?>
          <?php foreach ($details['numbers'] as $number): ?>
            <div class="col-sm-6 col-lg-4 room-listing" data-room-type="<?= htmlspecialchars($type, ENT_QUOTES, 'UTF-8') ?>">
              <article class="room listing-card">
                <div class="room-image">
                  <img src="../../assets/img/rooms/<?= htmlspecialchars($details['image'], ENT_QUOTES, 'UTF-8') ?>" alt="Example of a <?= htmlspecialchars($type, ENT_QUOTES, 'UTF-8') ?>">
                  <span>Room <?= $number ?></span>
                </div>
                <div class="room-body d-flex flex-column flex-grow-1">
                  <h3><?= htmlspecialchars($type, ENT_QUOTES, 'UTF-8') ?></h3>
                  <p>Base occupancy: 2 guests · Maximum: <?= $details['max'] ?> guests</p>
                  <div class="tags">
                    <?php foreach ($details['amenities'] as $amenity): ?>
                      <span><?= htmlspecialchars($amenity, ENT_QUOTES, 'UTF-8') ?></span>
                    <?php endforeach; ?>
                  </div>
                  <div class="listing-bottom mt-auto">
                    <div class="room-price"><strong>₱<?= $details['rate'] ?></strong> / night </div>
                    <p class="rate-details">3+ nights: &#8369;<?= $details['long_rate'] ?> / night<br>10-hour promo: &#8369;<?= $details['promo_rate'] ?></p>
                    <a class="pill pill-green booking-button mt-3" href="booking.php?room=<?= $number ?>">Book a Room <span><img src="../../assets/img/icons/arrowdark.svg" alt=""></span></a>
                  </div>
                </div>
              </article>
            </div>
          <?php endforeach; ?>
        <?php endforeach; ?>
      </div>
    </section>

    <section class="comfort-info">
      <p class="eyebrow">Guest facilities</p>
      <h2>Shared comfort <em>rooms</em></h2>
      <p class="section-copy">Separate shared comfort rooms are available for male and female guests. Please contact the front desk for details about their location and facilities.</p>
      <div class="d-flex flex-wrap gap-2 mt-4"><span>Male comfort room</span><span>Female comfort room</span></div>
    </section>
  </main>
  <?php include __DIR__ . '/../../includes/footer.php'; ?>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"></script>
  <script src="../../assets/js/tabs/rooms.js"></script>
</body>

</html>