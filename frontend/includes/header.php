<?php
if ($adminPage ?? false) {
  return require __DIR__ . '/admin-header.php';
}
require_once __DIR__ . '/../../backend/helpers/session.php';
$clientUser = $_SESSION['user'] ?? null;
$clientUser = is_array($clientUser) && ($clientUser['role_name'] ?? '') === 'guest' ? $clientUser : null;
?>
<header class="site-header" id="site-header">
  <div class="topbar">
    <div class="container-fluid">
      <div class="row gy-2 align-items-center text-center text-md-start">
        <div class="col-12 col-md-auto"><img src="../../assets/img/icons/pin.svg" alt=""> Brgy. San Rafael, Sto. Tomas City, Batangas</div>
        <div class="col-12 col-md text-md-end"><img src="../../assets/img/icons/phone.svg" alt=""> +63 995 170 1271 <span class="d-inline-block ms-3"><img src="../../assets/img/icons/email.svg" alt=""> eskenitacasa@gmail.com</span></div>
      </div>
    </div>
  </div>
  <nav class="navbar navbar-expand-lg site-navbar" aria-label="Main navigation">
    <div class="container-fluid page-width">
      <a class="navbar-brand" href="../../../index.php" data-home-link>
        <img src="../../assets/img/logo/casaeskenita_icon.png" alt="Casa Eskenita">
      </a>
      <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navigation" aria-controls="navigation" aria-expanded="false" aria-label="Toggle navigation">
        <span class="navbar-toggler-icon"></span>
      </button>
      <div class="collapse navbar-collapse" id="navigation">
        <div class="navbar-nav mx-auto align-items-lg-center">
          <a class="nav-link <?= $currentPage === 'home' ? 'active' : '' ?>" <?= $currentPage === 'home' ? 'aria-current="page"' : '' ?> href="../../../index.php" data-home-link>Home</a>
          <a class="nav-link <?= $currentPage === 'rooms' ? 'active' : '' ?>" <?= $currentPage === 'rooms' ? 'aria-current="page"' : '' ?> href="rooms.php">Rooms</a>
          <a class="nav-link <?= $currentPage === 'about' ? 'active' : '' ?>" <?= $currentPage === 'about' ? 'aria-current="page"' : '' ?> href="about.php">About Us</a>
          <a class="nav-link <?= $currentPage === 'contact' ? 'active' : '' ?>" <?= $currentPage === 'contact' ? 'aria-current="page"' : '' ?> href="contact.php">Contact Us</a>
        </div>
        <div class="d-flex gap-2 py-2">
          <div class="dropdown notification-dropdown">
            <button class="icon-button notification" id="notification-bell" type="button" aria-label="Notifications" data-bs-toggle="dropdown" data-bs-auto-close="outside" aria-expanded="false" aria-controls="notification-panel">
              <img src="../../assets/img/icons/bell.svg" alt="">
              <span id="client-notification-badge" class="notification-badge" hidden></span>
            </button>
            <?php include __DIR__ . '/../modals/shared/notification-panel.php'; ?>
          </div>
          <?php if ($clientUser): ?>
          <div class="dropdown profile-dropdown">
            <button class="icon-button" type="button" aria-label="Profile menu" data-bs-toggle="dropdown" aria-expanded="false">
              <img src="../../assets/img/icons/profile.svg" alt="">
            </button>
            <div class="dropdown-menu dropdown-menu-lg-end profile-dropdown-menu">
              <div class="profile-dropdown-heading"><span class="profile-dropdown-avatar" aria-hidden="true"><?= htmlspecialchars($clientUser ? mb_substr($clientUser['first_name'], 0, 1) : 'G', ENT_QUOTES, 'UTF-8') ?></span><strong>Welcome, <?= htmlspecialchars($clientUser['first_name'] ?? 'Guest', ENT_QUOTES, 'UTF-8') ?>!</strong></div>
                <button class="dropdown-item" type="button" data-profile-dropdown="profile"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="8" r="4"></circle>
                    <path d="M5 21v-2a7 7 0 0 1 14 0v2"></path>
                  </svg><span>My Profile</span></button>
                <button class="dropdown-item" type="button" data-profile-dropdown="bookings"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="16" rx="2"></rect>
                    <path d="M7 3v4M17 3v4M3 10h18M8 15h3"></path>
                  </svg><span>My Bookings</span></button>
                <button class="dropdown-item" type="button" data-profile-dropdown="password"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <rect x="5" y="10" width="14" height="11" rx="2"></rect>
                    <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"></path>
                  </svg><span>Change Password</span></button>
                <div class="profile-dropdown-divider"></div>
                <form class="logout-form" method="post" action="../../../backend/api/auth.php"><input type="hidden" name="action" value="logout"><input type="hidden" name="csrf" value="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>"><button class="dropdown-item" type="submit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 17v3H5V4h5v3M14 8l4 4-4 4M8 12h10"></path></svg><span>Logout</span></button></form>
            </div>
          </div>
          <?php else: ?>
            <a class="navbar-login" href="login.php">Log In</a>
          <?php endif; ?>
        </div>
      </div>
    </div>
  </nav>
</header>

<?php include __DIR__ . '/../modals/shared/profile-panel.php'; ?>
<script src="../../assets/js/logout.js?v=<?= filemtime(__DIR__ . '/../assets/js/logout.js') ?>" defer></script>
