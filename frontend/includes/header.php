    <header class="site-header" id="site-header">
      <div class="topbar">
        <div class="container-fluid d-flex flex-wrap justify-content-between gap-2">
          <span>
            <img src="../../assets/img/icons/imgIcon.svg" alt=""> Brgy. San Rafael, Sto. Tomas City, Batangas</span>
          <span>
            <img src="../../assets/img/icons/imgIcon2.svg" alt=""> +63 995 170 1271 <span class="ms-3">
              <img src="../../assets/img/icons/imgIcon3.svg" alt=""> eskenitacasa@gmail.com</span>
          </span>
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
              <button class="icon-button notification" id="notification-bell" type="button" aria-label="Notifications" data-bs-toggle="offcanvas" data-bs-target="#notification-panel" aria-controls="notification-panel">
                <img src="../../assets/img/icons/imgIcon4.svg" alt="">
              </button>
              <div class="dropdown profile-dropdown">
                <button class="icon-button" type="button" aria-label="Profile menu" data-bs-toggle="dropdown" aria-expanded="false">
                  <img src="../../assets/img/icons/imgIcon5.svg" alt="">
                </button>
                <div class="dropdown-menu dropdown-menu-end profile-dropdown-menu">
                  <div class="profile-dropdown-heading"><strong>Welcome, guest</strong><span>Account preview</span></div>
                  <button class="dropdown-item" type="button" data-profile-dropdown="profile">My Profile</button>
                  <button class="dropdown-item" type="button" data-profile-dropdown="bookings">My Bookings</button>
                  <button class="dropdown-item" type="button" data-profile-dropdown="password">Change Password</button>
                  <a class="dropdown-item" href="login.php">Login / Sign up</a>
                  <div class="profile-dropdown-divider"></div>
                  <button class="dropdown-item" type="button" data-profile-dropdown="logout">Logout</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </nav>
    </header>

    <?php include __DIR__ . '/../modals/shared/notification-panel.php'; ?>
    <?php include __DIR__ . '/../modals/shared/profile-panel.php'; ?>
