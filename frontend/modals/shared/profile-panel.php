    <div class="offcanvas offcanvas-end profile-panel" tabindex="-1" id="profile-panel" data-csrf="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>" aria-labelledby="profile-panel-title">
      <div class="profile-header">
        <div>
          <p class="eyebrow">Casa Eskenita</p>
          <h2 id="profile-panel-title">Your account</h2>
        </div><button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close account panel"></button>
      </div>
      <div class="profile-body">
        <section class="profile-details" data-profile-view="profile" hidden>
          <div class="profile-identity d-flex align-items-center gap-3" data-profile-summary aria-live="polite">
            <span class="profile-identity-avatar" data-profile-avatar aria-hidden="true">—</span>
            <div class="profile-identity-copy">
              <span class="profile-identity-label">Guest account</span>
              <h3 data-profile-name>Your profile</h3>
              <p data-profile-contact>Manage your details below.</p>
            </div>
          </div>
          <div class="profile-details-card">
            <div class="profile-details-heading">
              <span class="profile-details-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.5"></circle><path d="M5 20v-1.5a7 7 0 0 1 14 0V20"></path></svg></span>
              <div><h3>Personal Details</h3><p>Keep your contact information up to date!</p></div>
            </div>
            <form id="profile-form" data-account-profile>
              <input type="hidden" name="csrf" value="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>">
              <div class="row g-3">
                <div class="col-12 col-sm-6"><label class="form-label" for="profile-first-name">First name</label><input class="form-control" id="profile-first-name" name="first_name" maxlength="100" autocomplete="given-name" required></div>
                <div class="col-12 col-sm-6"><label class="form-label" for="profile-last-name">Last name</label><input class="form-control" id="profile-last-name" name="last_name" maxlength="100" autocomplete="family-name" required></div>
                <div class="col-12"><label class="form-label" for="profile-email">Email address <span>Optional</span></label><input class="form-control" id="profile-email" name="email" type="email" maxlength="254" autocomplete="email" placeholder="you@example.com"></div>
                <div class="col-12"><label class="form-label" for="profile-phone">Contact number</label><input class="form-control" id="profile-phone" name="phone" type="tel" inputmode="numeric" pattern="[0-9]{11}" maxlength="11" autocomplete="tel-national" title="Enter 11 digits" aria-describedby="profile-phone-help" required><small class="profile-field-help" id="profile-phone-help">Enter your 11-digit mobile number.</small></div>
                <div class="col-12"><div class="profile-address-heading"><strong>ADDRESS</strong></div></div>
                <div class="col-12 col-sm-6"><label class="form-label" for="profile-barangay">Barangay <span>Optional</span></label><input class="form-control" id="profile-barangay" name="barangay" maxlength="100" autocomplete="address-level3"></div>
                <div class="col-12 col-sm-6"><label class="form-label" for="profile-municipality">Municipality / City <span>Optional</span></label><input class="form-control" id="profile-municipality" name="municipality" maxlength="100" autocomplete="address-level2"></div>
              </div>
              <p class="profile-feedback" id="profile-feedback" role="status" aria-live="polite"></p>
              <div class="d-flex justify-content-end"><button class="pill pill-green profile-save" type="submit">Save Changes</button></div>
            </form>
          </div>
        </section>
        <section class="profile-bookings" data-profile-view="bookings" hidden>
          <div id="profile-bookings" aria-live="polite"></div>
        </section>
        <section class="profile-security" data-profile-view="password" hidden>
          <div class="profile-security-intro d-flex align-items-start gap-3">
            <span class="profile-security-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 20 6v5c0 4.5-2.7 7.8-8 10-5.3-2.2-8-5.5-8-10V6l8-3Z"></path><path d="m9 12 2 2 4-4"></path></svg></span>
            <div><h3>Keep your account secure</h3><p>Choose a password you don't use for other accounts.</p></div>
          </div>
          <div class="profile-security-card">
            <div class="profile-security-heading"><p class="eyebrow">Account security</p><h3>Update your password</h3><p>Enter your current password, then choose a new one.</p></div>
            <form id="password-form" data-account-password novalidate>
              <input type="hidden" name="csrf" value="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>">
              <div class="row g-3">
                <div class="col-12"><label class="form-label" for="current-password">Current Password</label><div class="profile-password-field"><input class="form-control" id="current-password" name="current_password" type="password" autocomplete="current-password" required><button type="button" data-profile-password-toggle="current-password" data-password-label="current password" aria-label="Show current password" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"></path><circle cx="12" cy="12" r="3"></circle><path class="profile-password-slash" d="M4 4l16 16"></path></svg></button></div></div>
                <div class="col-12"><label class="form-label" for="new-password">New Password</label><div class="profile-password-field"><input class="form-control" id="new-password" name="new_password" type="password" autocomplete="new-password" aria-describedby="profile-password-help" required><button type="button" data-profile-password-toggle="new-password" data-password-label="new password" aria-label="Show new password" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"></path><circle cx="12" cy="12" r="3"></circle><path class="profile-password-slash" d="M4 4l16 16"></path></svg></button></div></div>
                <div class="col-12"><label class="form-label" for="confirm-password">Confirm New Password</label><div class="profile-password-field"><input class="form-control" id="confirm-password" name="confirm_password" type="password" autocomplete="new-password" required><button type="button" data-profile-password-toggle="confirm-password" data-password-label="confirmation password" aria-label="Show confirmation password" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"></path><circle cx="12" cy="12" r="3"></circle><path class="profile-password-slash" d="M4 4l16 16"></path></svg></button></div></div>
              </div>
              <p class="profile-password-help" id="profile-password-help"><span aria-hidden="true">i</span> Use at least 8 characters, one uppercase letter, and one special character.</p>
              <p class="profile-feedback" id="password-feedback" role="status" aria-live="polite"></p>
              <div class="d-flex justify-content-end"><button class="pill pill-green profile-password-save" type="submit">Change Password</button></div>
            </form>
          </div>
        </section>
      </div>
      <dialog class="profile-cancel-dialog" id="profile-cancel-dialog" aria-labelledby="profile-cancel-title" aria-describedby="profile-cancel-intro">
        <form id="profile-cancel-form" novalidate>
          <span class="profile-cancel-icon" aria-hidden="true">!</span>
          <p class="eyebrow">Booking cancellation</p>
          <h2 id="profile-cancel-title">Cancel your booking?</h2>
          <p id="profile-cancel-intro">Please tell us why you would like to cancel this reservation.</p>
          <span class="profile-cancel-reference" id="profile-cancel-reference"></span>
          <p class="profile-cancel-warning" id="profile-cancel-warning" hidden>This booking has a verified payment. Cancellation does not automatically issue a refund. Please contact the hotel about any refund.</p>
          <label for="profile-cancel-reason">Cancellation reason</label>
          <textarea id="profile-cancel-reason" name="reason" rows="3" maxlength="1000" placeholder="Tell us your reason" required></textarea>
          <p class="profile-cancel-error" id="profile-cancel-error" role="alert"></p>
          <div class="profile-cancel-actions"><button type="button" class="profile-booking-button" id="profile-cancel-back">Keep Booking</button><button type="submit" class="profile-booking-button is-destructive">Confirm Cancellation</button></div>
        </form>
      </dialog>
    </div>
    <script src="../../assets/js/profile.js?v=<?= filemtime(__DIR__ . '/../../assets/js/profile.js') ?>" defer></script>
    <script src="../../assets/js/account.js?v=<?= filemtime(__DIR__ . '/../../assets/js/account.js') ?>" defer></script>
    <script src="../../assets/js/qr-payment.js?v=<?= filemtime(__DIR__ . '/../../assets/js/qr-payment.js') ?>" defer></script>
