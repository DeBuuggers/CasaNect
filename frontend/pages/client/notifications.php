<?php
require_once __DIR__ . '/../../../backend/helpers/session.php';
start_app_session();
$notices = [
  'confirmed' => ['Booking Confirmed', 'The sample reservation has been confirmed by staff.'],
  'reminder' => ['Check-In Reminder', 'This is an example of a reminder sent 24 hours before arrival.'],
  'promo' => ['Promo Alert', 'For a night promo arrival after 7 PM, checkout remains at 5 AM.'],
  'receipt' => ['Receipt Ready', 'This is an example of a receipt-ready update after checkout.'],
  'cancelled' => ['Cancellation Confirmed', 'This is an example of a successful cancellation update.'],
  'booking' => ['Booking Status Update', 'This is an example of a reservation status change.'],
  'checkout' => ['Checkout Status Update', 'This is an example of an early checkout request update.'],
];
$id = $_GET['notice'] ?? '';
if (!is_string($id) || !isset($notices[$id])) {
  header('Location: rooms.php');
  exit;
}
$notice = $notices[$id];
?>
<!doctype html>
<html lang="en">

<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Notifications</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet">
  <?php include __DIR__ . '/../../includes/styles.php'; ?>
</head>

<body>
  <?php $currentPage = '';
  include __DIR__ . '/../../includes/header.php'; ?>
  <main class="page-width notification-detail-page">
    <a class="booking-change" href="rooms.php">&#8592; Back to rooms</a>
    <div class="notification-detail-card">
      <p class="eyebrow">Sample booking update</p>
      <h1><?= htmlspecialchars($notice[0], ENT_QUOTES, 'UTF-8') ?></h1>
      <p><?= htmlspecialchars($notice[1], ENT_QUOTES, 'UTF-8') ?></p>
      <div class="notification-detail-note"><strong>Preview only</strong><br>This is an example notification. Booking details and receipts will appear here when accounts and reservations are connected.</div>
      <a class="pill pill-green" href="rooms.php">Explore rooms <span><img src="../../assets/img/icons/arrowdark.svg" alt=""></span></a>
    </div>
  </main>
  <?php include __DIR__ . '/../../includes/footer.php'; ?>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"></script>
</body>

</html>