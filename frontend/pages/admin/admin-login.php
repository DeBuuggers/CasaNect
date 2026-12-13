<?php require_once __DIR__ . '/../../../backend/helpers/session.php'; start_app_session(); ?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Admin Login</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="../../assets/css/fonts.css?v=<?= filemtime(__DIR__ . '/../../assets/css/fonts.css') ?>" rel="stylesheet">
  <link href="../../assets/css/auth.css?v=<?= filemtime(__DIR__ . '/../../assets/css/auth.css') ?>" rel="stylesheet">
  <script src="../../assets/js/auth.js?v=<?= filemtime(__DIR__ . '/../../assets/js/auth.js') ?>" defer></script>
</head>
<body class="auth-body user-auth admin-auth">
  <header class="auth-header d-flex align-items-center justify-content-end gap-3">
    <a class="auth-header-link" href="../client/login.php">Back to User Login</a>
  </header>
  <main class="auth-main container-fluid">
    <div class="auth-shell admin-shell">
      <div class="auth-mobile-welcome d-lg-none">
        <a href="../../../index.php" class="auth-brand-logo"><img src="../../assets/img/logo/casaeskenita_icon.png" alt="Casa Eskenita home"></a>
        <p>Welcome to <em>Casa Eskenita.</em></p>
      </div>
      <div class="row g-0 align-items-stretch">
        <div class="col-lg-6 order-lg-2 auth-form-column d-flex align-items-center">
          <div class="auth-form-wrap admin-form-wrap">
            <p class="auth-eyebrow">For authorized personnel</p>
            <h1>Admin <em>Login</em></h1>
            <p class="auth-intro">Sign in to access the administrative workspace.</p>
            <form id="admin-login-form" class="auth-form" novalidate>
              <input type="hidden" name="csrf" value="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>">
              <div class="auth-field">
                <label for="admin-username">Email or Phone Number</label>
                <input id="admin-username" name="identifier" class="form-control" autocomplete="username" placeholder="Your email or 11-digit phone number" required>
                <div class="auth-error" id="admin-username-error"></div>
              </div>
              <div class="auth-field">
                <label for="admin-password">Password</label>
                <div class="auth-password">
                  <input id="admin-password" name="password" class="form-control" type="password" autocomplete="current-password" placeholder="Enter your password" required>
                  <button type="button" data-password-toggle="admin-password" aria-label="Show password" aria-pressed="false"><svg class="auth-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"></path><circle cx="12" cy="12" r="3"></circle><path class="auth-eye-slash" d="M4 4l16 16"></path></svg></button>
                </div>
                <div class="auth-error" id="admin-password-error"></div>
              </div>
              <button class="auth-submit" type="submit">Log In</button>
              <p class="auth-result" role="status"></p>
            </form>
          </div>
        </div>
        <div class="col-lg-6 d-none d-lg-flex admin-welcome">
          <div class="auth-welcome-content">
            <a href="../../../index.php" class="auth-brand-logo"><img src="../../assets/img/logo/casaeskenita_icon.png" alt="Casa Eskenita home"></a>
            <h2 class="auth-welcome-heading"><span>The heart</span><span>behind</span><em>every stay.</em></h2>
          </div>
        </div>
      </div>
    </div>
  </main>
</body>
</html>
