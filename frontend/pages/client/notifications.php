<?php
require_once __DIR__.'/../../../backend/helpers/session.php';
start_app_session();
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Notifications</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet">
  <?php include __DIR__.'/../../includes/styles.php'; ?>
</head>
<body>
  <?php $currentPage=''; include __DIR__.'/../../includes/header.php'; ?>
  <main class="page-width notification-detail-page">
    <a class="booking-change" href="rooms.php">&#8592; Back to rooms</a>
    <div class="notification-detail-card"><p class="eyebrow">Stay in the loop</p><h1>Notifications</h1><div id="notification-page-list" aria-live="polite">Loading notifications&hellip;</div></div>
  </main>
  <?php include __DIR__.'/../../includes/footer.php'; ?>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
