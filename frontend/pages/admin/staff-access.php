<?php
$adminPage = true;
$activeTab = 'staff';
require __DIR__ . '/../../includes/header.php';
?>
<div class="staff-app" id="staff-database" data-csrf="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>">
  <section class="admin-page-heading d-flex flex-wrap align-items-center justify-content-between gap-3"><div><p class="admin-eyebrow">CASA ESKENITA &mdash; ACCESS GOVERNANCE</p><h1>Staff &amp; <em>Access Control</em></h1><p class="admin-page-intro">Manage personnel accounts and access.</p></div><button type="button" class="sa-button primary" id="staff-create-open">+ Add Staff</button></section>
  <p id="staff-status" role="status"></p>
  <section id="staff-live-kpis" class="sa-kpis" aria-label="Staff account summary"></section>
  <dialog id="staff-create-dialog" aria-labelledby="staff-create-title"><div class="sa-dialog-scroll">
    <div class="sa-dialog-header"><div><p class="admin-card-kicker">STAFF ACCESS</p><h2 id="staff-create-title">Create Staff Account</h2></div><button type="button" class="sa-dialog-close" id="staff-create-close" aria-label="Close">&times;</button></div>
    <form id="staff-create" class="sa-form-grid">
      <label>First Name<input name="first_name" maxlength="100" required></label>
      <label>Last Name<input name="last_name" maxlength="100" required></label>
      <label>Email (Optional)<input name="email" type="email" maxlength="254" autocomplete="email" aria-describedby="staff-email-error"><small id="staff-email-error" class="sa-field-error" aria-live="polite"></small></label>
      <label>Phone Number<input name="phone" type="tel" inputmode="numeric" autocomplete="tel" pattern="[0-9]{11}" maxlength="11" required aria-describedby="staff-phone-error"><small id="staff-phone-error" class="sa-field-error" aria-live="polite"></small></label>
      <label>Role<select name="role"><option value="staff">Staff</option><option value="manager">Manager</option><option value="owner">Owner</option><option value="super_admin">Super Admin</option></select></label>
      <label>Password<input name="password" type="password" autocomplete="new-password" required></label>
      <label>Confirm Password<input name="confirm_password" type="password" autocomplete="new-password" required></label>
      <p class="sa-password-help">Use at least 8 characters, one uppercase letter, and one special character.</p>
      <p id="staff-create-error" class="sa-error" role="alert"></p>
      <div class="sa-dialog-actions"><button class="sa-button primary" type="submit">Create Staff Account</button></div>
    </form>
  </div></dialog>
  <section class="sa-card mt-4"><div class="sa-heading"><div><p class="admin-card-kicker">THE PERSONNEL DIRECTORY</p><h2>Staff Accounts</h2></div><button type="button" class="sa-button" id="staff-refresh">Refresh</button></div>
    <div class="table-responsive"><table><thead><tr><th>Personnel</th><th>Contact</th><th>Role</th><th>Status</th><th>Last Login</th><th>Actions</th></tr></thead><tbody id="staff-rows"></tbody></table></div><p class="sa-empty" id="staff-empty" hidden>No staff accounts found.</p>
  </section>
</div>
<link rel="stylesheet" href="../../assets/css/staff-live.css?v=<?= filemtime(__DIR__ . '/../../assets/css/staff-live.css') ?>">
<script src="../../assets/js/admin-staff.js?v=<?= filemtime(__DIR__ . '/../../assets/js/admin-staff.js') ?>" defer></script>
<?php require __DIR__ . '/../../includes/footer.php'; ?>
