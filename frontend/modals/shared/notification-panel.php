    <div class="dropdown-menu dropdown-menu-lg-end notification-panel" id="notification-panel" data-authenticated="<?= !empty($clientUser) ? 'true' : 'false' ?>" data-csrf="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>" aria-labelledby="notification-title">
      <div class="notification-header">
        <div class="d-flex justify-content-between align-items-start gap-3">
          <div>
            <p class="eyebrow">Stay in the loop</p>
            <h2 id="notification-title">Notifications</h2>
          </div>
        </div>
        <div class="notification-toolbar flex-wrap"><span id="notification-count" aria-live="polite"></span><button type="button" id="clear-notifications">Mark All Read</button></div>
        <p class="notification-error" id="notification-error" role="alert" hidden></p>
      </div>
      <div class="notification-scroll" id="notification-list" aria-label="Notification list"></div>
    </div>
    <script src="../../assets/js/navbar.js" defer></script>
    <script src="../../assets/js/notifications.js?v=<?= filemtime(__DIR__ . '/../../assets/js/notifications.js') ?>" defer></script>

