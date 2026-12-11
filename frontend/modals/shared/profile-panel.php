    <div class="offcanvas offcanvas-end profile-panel" tabindex="-1" id="profile-panel" aria-labelledby="profile-panel-title">
      <div class="profile-header">
        <div>
          <p class="eyebrow">Casa Eskenita</p>
          <h2 id="profile-panel-title">Your account</h2>
          <p>Manage your details and stays.</p>
        </div><button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close account panel"></button>
      </div>
      <div class="profile-body">
        <p class="profile-preview">Preview only. Accounts and reservations are not connected yet.</p>
        <section data-profile-view="profile" hidden>
          <h3>My Profile</h3>
          <p class="profile-copy">Edit your details in this preview. Changes are not saved to an account.</p>
          <form id="profile-form"><label class="form-label" for="profile-name">Full name</label><input class="form-control" id="profile-name" required><label class="form-label" for="profile-email">Email address</label><input class="form-control" id="profile-email" type="email" required><label class="form-label" for="profile-phone">Contact number</label><input class="form-control" id="profile-phone" type="tel" inputmode="numeric" pattern="[0-9]{11}" title="Enter 11 digits" required><label class="form-label" for="profile-address">Address</label><input class="form-control" id="profile-address" required><button class="pill pill-green booking-button mt-4" type="submit">Save preview</button>
            <p class="profile-feedback" id="profile-feedback" role="status"></p>
          </form>
        </section>
        <section data-profile-view="bookings" hidden>
          <h3>My Bookings</h3>
          <p class="profile-copy">Sample stays and actions for preview. No real reservation will be changed.</p>
          <div id="profile-bookings"></div>
          <div id="receipt-preview" class="profile-receipt" hidden><strong>Sample digital receipt</strong>
            <p>Completed stay ? Room 108 ? Reference CE-DEMO-003</p>
            <p>Receipt details and PDF download will be available when booking records are connected.</p><button type="button" class="profile-back" id="close-receipt">Close receipt</button>
          </div>
        </section>
        <section data-profile-view="password" hidden>
          <h3>Change Password</h3>
          <p class="profile-copy">Use at least 8 characters, one uppercase letter, and one special character. This preview cannot verify or update a password.</p>
          <form id="password-form"><label class="form-label" for="current-password">Current password</label><input class="form-control" id="current-password" type="password" autocomplete="current-password" required><label class="form-label" for="new-password">New password</label><input class="form-control" id="new-password" type="password" autocomplete="new-password" required><label class="form-label" for="confirm-password">Confirm new password</label><input class="form-control" id="confirm-password" type="password" autocomplete="new-password" required><button class="pill pill-green booking-button mt-4" type="submit">Check preview</button>
            <p class="profile-feedback" id="password-feedback" role="status"></p>
          </form>
        </section>
        <section data-profile-view="auth" hidden>
          <h3>Account access</h3>
          <p class="profile-copy">Login and registration are not connected yet. These forms are a preview only.</p>
          <div class="profile-tabs"><button type="button" data-auth-tab="login" class="active">Login</button><button type="button" data-auth-tab="signup">Sign up</button></div>
          <form id="login-form"><label class="form-label" for="login-identity">Email or 11-digit phone</label><input class="form-control" id="login-identity" required><label class="form-label" for="login-password">Password</label><input class="form-control" id="login-password" type="password" required><button class="pill pill-green booking-button mt-4" type="submit">Check preview</button></form>
          <form id="signup-form" hidden>
            <div class="row g-2">
              <div class="col-sm-6"><label class="form-label" for="signup-first">First name</label><input class="form-control" id="signup-first" required></div>
              <div class="col-sm-6"><label class="form-label" for="signup-last">Last name</label><input class="form-control" id="signup-last" required></div>
            </div><label class="form-label" for="signup-company">Company name (optional)</label><input class="form-control" id="signup-company"><label class="form-label" for="signup-email">Email (optional)</label><input class="form-control" id="signup-email" type="email"><label class="form-label" for="signup-phone">Phone</label><input class="form-control" id="signup-phone" type="tel" inputmode="numeric" pattern="[0-9]{11}" title="Enter 11 digits" required><label class="form-label" for="signup-barangay">Barangay (optional)</label><input class="form-control" id="signup-barangay"><label class="form-label" for="signup-city">Municipality</label><input class="form-control" id="signup-city" required><label class="form-label" for="signup-province">Province</label><input class="form-control" id="signup-province" required><label class="form-label" for="signup-password">Password</label><input class="form-control" id="signup-password" type="password" required><label class="form-label" for="signup-confirm">Confirm password</label><input class="form-control" id="signup-confirm" type="password" required><button class="pill pill-green booking-button mt-4" type="submit">Check preview</button>
          </form>
          <p class="profile-feedback" id="auth-feedback" role="status"></p>
        </section>
        <section data-profile-view="logout" hidden>
          <h3>Log out?</h3>
          <p class="profile-copy">No account is signed in during this preview. Continue to return to the home page.</p><a href="../../../index.php" class="pill pill-green">Return home</a><button type="button" class="btn btn-outline-secondary ms-2" data-bs-dismiss="offcanvas">Cancel</button>
        </section>
      </div>
    </div>
    <script src="../../assets/js/profile.js" defer></script>