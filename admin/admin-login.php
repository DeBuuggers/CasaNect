<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Admin Login</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="../css/auth.css" rel="stylesheet">
  <script src="../js/auth.js" defer></script>
</head>
<body class="auth-body">
  <header class="auth-header d-flex align-items-center justify-content-between gap-3">
    <a href="../client/index.php" class="auth-logo"><img src="../assets/casaeskenita_icon.png" alt="Casa Eskenita home"></a>
    <a class="auth-header-link" href="../client/login.php">&#8592; Back to User Login</a>
  </header>
  <main class="auth-main container-fluid">
    <div class="auth-shell admin-shell">
      <div class="row g-0 align-items-stretch">
        <div class="col-lg-6 d-none d-lg-flex admin-welcome"><div><span class="auth-welcome-label">Casa Eskenita</span><h2>Thoughtful stays,<br><em>thoughtful care.</em></h2><p>A dedicated space for the people behind every welcoming stay.</p></div></div>
        <div class="col-lg-6"><div class="auth-form-wrap admin-form-wrap"><p class="auth-eyebrow">For authorized personnel</p><h1>Admin <em>Login</em></h1><p class="auth-intro">Sign in to access the administrative workspace.</p>
          <form id="admin-login-form" class="auth-form" novalidate>
            <div class="auth-field"><label for="admin-identifier">Email or phone number</label><input id="admin-identifier" name="identifier" class="form-control" autocomplete="username" required><div class="auth-error" id="admin-identifier-error"></div></div>
            <div class="auth-field"><label for="admin-password">Password</label><div class="auth-password"><input id="admin-password" name="password" class="form-control" type="password" autocomplete="current-password" required><button type="button" data-password-toggle="admin-password" aria-label="Show password" aria-pressed="false">Show</button></div><div class="auth-error" id="admin-password-error"></div></div>
            <button class="auth-submit" type="submit">Log in <span aria-hidden="true">&#8594;</span></button><p class="auth-result" role="status"></p>
          </form>
        </div></div>
      </div>
    </div>
    <p class="auth-footer">Casa Eskenita · Your Right Choice.</p>
  </main>
</body>
</html>
