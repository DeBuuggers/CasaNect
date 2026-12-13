<?php require_once __DIR__ . '/../../../backend/helpers/session.php'; start_app_session(); ?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Login</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="../../assets/css/fonts.css" rel="stylesheet">
  <link href="../../assets/css/auth.css" rel="stylesheet">
  <script src="../../assets/js/auth.js" defer></script>
</head>
<body class="auth-body user-auth">
  <header class="auth-header d-flex align-items-center justify-content-end gap-3">
    <a class="auth-header-link" href="../admin/admin-login.php">Admin Login</a>
  </header>
  <main class="auth-main container-fluid">
    <div class="auth-shell" id="auth-shell">
      <div class="auth-mobile-welcome d-lg-none">
        <a href="../../../index.php" class="auth-brand-logo"><img src="../../assets/img/logo/casaeskenita_icon.png" alt="Casa Eskenita home"></a>
        <p>A little closer to <em>home.</em></p>
      </div>
      <div class="row g-0 align-items-stretch">
        <div class="col-lg-6 auth-form-column d-flex align-items-center" id="auth-form-column">
          <div class="auth-form-wrap" id="auth-form-wrap">
            <section id="login-view" aria-labelledby="login-heading">
              <p class="auth-eyebrow">Your stay starts here</p>
              <h1 id="login-heading">Welcome <em>back!</em></h1>
              <p class="auth-intro">Sign in to manage your stays at Casa Eskenita.</p>
              <form id="user-login-form" class="auth-form" novalidate>
                <input type="hidden" name="csrf" value="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>">
                <div class="auth-field"><label for="user-identifier">Email or phone number</label><input id="user-identifier" name="identifier" class="form-control" autocomplete="username" placeholder="Your email or 11-digit phone number" required><div class="auth-error" id="user-identifier-error"></div></div>
                <div class="auth-field"><label for="user-password">Password</label><div class="auth-password"><input id="user-password" name="password" class="form-control" type="password" autocomplete="current-password" placeholder="Enter your password" required><button type="button" data-password-toggle="user-password" aria-label="Show password" aria-pressed="false"><svg class="auth-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"></path><circle cx="12" cy="12" r="3"></circle><path class="auth-eye-slash" d="M4 4l16 16"></path></svg></button></div><div class="auth-error" id="user-password-error"></div></div>
                <button class="auth-submit" type="submit">Log In</button>
                <p class="auth-result" role="status"></p>
              </form>
              <p class="auth-switch-inline">New to Casa Eskenita?  <button type="button" data-switch="signup">Create an account</button></p>
            </section>
            <section id="signup-view" aria-labelledby="signup-heading" hidden inert>
              <p class="auth-eyebrow">Make yourself at home</p>
              <h1 id="signup-heading">Create your <em>account</em></h1>
              <p class="auth-intro">A few details to make your future stays feel like home.</p>
              <form id="signup-form" class="auth-form" novalidate>
                <input type="hidden" name="csrf" value="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>">
                <fieldset class="signup-section">
                  <legend>Personal Information</legend>
                  <div class="row g-3">
                    <div class="col-sm-6 auth-field"><label for="first-name">First name</label><input id="first-name" name="first_name" class="form-control" autocomplete="given-name" maxlength="100" required><div class="auth-error" id="first-name-error"></div></div>
                    <div class="col-sm-6 auth-field"><label for="last-name">Last name</label><input id="last-name" name="last_name" class="form-control" autocomplete="family-name" maxlength="100" required><div class="auth-error" id="last-name-error"></div></div>
                    <div class="col-sm-6 auth-field"><label for="signup-phone">Phone number</label><input id="signup-phone" name="phone" type="tel" inputmode="numeric" class="form-control" autocomplete="tel" pattern="[0-9]{11}" maxlength="11" required><div class="auth-error" id="signup-phone-error"></div></div>
                    <div class="col-sm-6 auth-field"><label for="signup-email">Email address (optional)</label><input id="signup-email" name="email" type="email" class="form-control" autocomplete="email"><div class="auth-error" id="signup-email-error"></div></div>
                  </div>
                </fieldset>
                <fieldset class="signup-section">
                  <legend>Address</legend>
                  <div class="row g-3">
                    <div class="col-sm-6 auth-field"><label for="signup-municipality">City / Municipality</label><input id="signup-municipality" name="municipality" class="form-control" autocomplete="address-level2" maxlength="100" required><div class="auth-error" id="signup-municipality-error"></div></div>
                    <div class="col-sm-6 auth-field"><label for="signup-barangay">Barangay (optional)</label><input id="signup-barangay" name="barangay" class="form-control" autocomplete="address-level3" maxlength="100"><div class="auth-error" id="signup-barangay-error"></div></div>
                  </div>
                </fieldset>
                <div class="signup-section">
                  <div class="auth-field"><label for="signup-password">Password</label><div class="auth-password"><input id="signup-password" name="password" class="form-control" type="password" autocomplete="new-password" aria-describedby="password-requirements" required><button type="button" data-password-toggle="signup-password" aria-label="Show password" aria-pressed="false"><svg class="auth-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"></path><circle cx="12" cy="12" r="3"></circle><path class="auth-eye-slash" d="M4 4l16 16"></path></svg></button></div><div class="auth-error" id="signup-password-error"></div>
                    <ul id="password-requirements" class="password-requirements" aria-label="Password requirements" aria-hidden="true">
                      <li data-requirement="length"><span aria-hidden="true">i</span> At least 8 characters</li>
                      <li data-requirement="uppercase"><span aria-hidden="true">i</span> At least one uppercase letter</li>
                      <li data-requirement="special"><span aria-hidden="true">i</span> At least one special character</li>
                    </ul>
                  </div>
                  <div class="auth-field signup-confirm-field"><label for="signup-confirm">Confirm password</label><div class="auth-password"><input id="signup-confirm" name="confirm_password" class="form-control" type="password" autocomplete="new-password" aria-describedby="password-match" required><button type="button" data-password-toggle="signup-confirm" aria-label="Show confirm password" aria-pressed="false"><svg class="auth-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"></path><circle cx="12" cy="12" r="3"></circle><path class="auth-eye-slash" d="M4 4l16 16"></path></svg></button></div><div class="auth-error" id="signup-confirm-error"></div><p id="password-match" class="password-match" aria-live="polite" aria-hidden="true"><span aria-hidden="true">i</span> Enter your password again</p></div>
                </div>
                <button class="auth-submit" type="submit">Create account</button>
                <p class="auth-result" role="status"></p>
              </form>
              <p class="auth-switch-inline">Already have an account?  <button type="button" data-switch="login">Log in</button></p>
            </section>
          </div>
        </div>
        <div class="col-lg-6 d-none d-lg-block" aria-hidden="true"></div>
      </div>
      <aside class="auth-welcome d-none d-lg-flex" id="auth-welcome">
        <div class="auth-welcome-content" id="welcome-login"><a href="../../../index.php" class="auth-brand-logo"><img src="../../assets/img/logo/casaeskenita_icon.png" alt="Casa Eskenita home"></a><h2>Good to<br>have you<br><em>here again.</em></h2><button type="button" class="auth-outline" data-switch="signup">Create an account</button></div>
        <div class="auth-welcome-content" id="welcome-signup" hidden inert><a href="../../../index.php" class="auth-brand-logo"><img src="../../assets/img/logo/casaeskenita_icon.png" alt="Casa Eskenita home"></a><h2 class="auth-welcome-heading"><span>Welcome</span><span>to your</span><em>new home.</em></h2><button type="button" class="auth-outline" data-switch="login">Log In</button></div>
      </aside>
    </div>
  </main>
</body>
</html>
