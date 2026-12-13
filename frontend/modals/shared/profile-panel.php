    <div class="offcanvas offcanvas-end profile-panel" tabindex="-1" id="profile-panel" data-csrf="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>" aria-labelledby="profile-panel-title">
      <div class="profile-header">
        <div>
          <p class="eyebrow">Casa Eskenita</p>
          <h2 id="profile-panel-title">Your account</h2>
          <p>Manage your details and stays.</p>
        </div><button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close account panel"></button>
      </div>
      <div class="profile-body">
        <section data-profile-view="profile" hidden>
          <h3>My Profile</h3>
          <form id="profile-form" data-account-profile><input type="hidden" name="csrf" value="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>"><label class="form-label" for="profile-first-name">First name</label><input class="form-control" id="profile-first-name" name="first_name" maxlength="100" required><label class="form-label" for="profile-last-name">Last name</label><input class="form-control" id="profile-last-name" name="last_name" maxlength="100" required><label class="form-label" for="profile-email">Email address (optional)</label><input class="form-control" id="profile-email" name="email" type="email"><label class="form-label" for="profile-phone">Contact number</label><input class="form-control" id="profile-phone" name="phone" type="tel" inputmode="numeric" pattern="[0-9]{11}" maxlength="11" title="Enter 11 digits" required><button class="pill pill-green booking-button mt-4" type="submit">Save changes</button>
            <p class="profile-feedback" id="profile-feedback" role="status"></p>
          </form>
        </section>
        <section data-profile-view="bookings" hidden>
          <h3>My Bookings</h3>
          <p class="profile-copy">Your reservations and current payment status.</p>
          <div id="profile-bookings"></div>
          <div id="receipt-preview" class="profile-receipt" hidden><strong>Sample digital receipt</strong>
            <p>Completed stay ? Room 108 ? Reference CE-DEMO-003</p>
            <p>Receipt details and PDF download will be available when booking records are connected.</p><button type="button" class="profile-back" id="close-receipt">Close receipt</button>
          </div>
        </section>
        <section data-profile-view="password" hidden>
          <h3>Change Password</h3>
          <p class="profile-copy">Use at least 8 characters, one uppercase letter, and one special character.</p>
          <form id="password-form" data-account-password><input type="hidden" name="csrf" value="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>"><label class="form-label" for="current-password">Current password</label><input class="form-control" id="current-password" name="current_password" type="password" autocomplete="current-password" required><label class="form-label" for="new-password">New password</label><input class="form-control" id="new-password" name="new_password" type="password" autocomplete="new-password" required><label class="form-label" for="confirm-password">Confirm new password</label><input class="form-control" id="confirm-password" name="confirm_password" type="password" autocomplete="new-password" required><button class="pill pill-green booking-button mt-4" type="submit">Change password</button>
            <p class="profile-feedback" id="password-feedback" role="status"></p>
          </form>
        </section>
      </div>
    </div>
    <script src="../../assets/js/profile.js?v=<?= filemtime(__DIR__ . '/../../assets/js/profile.js') ?>" defer></script>
    <script src="../../assets/js/account.js" defer></script>
    <script src="../../assets/js/qr-payment.js?v=<?= filemtime(__DIR__ . '/../../assets/js/qr-payment.js') ?>" defer></script>
