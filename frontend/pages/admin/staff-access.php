<?php
$adminPage = true;
$activeTab = 'staff';
require __DIR__ . '/../../includes/header.php';
?>
<div class="staff-app" id="staff-database" data-csrf="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>">
  <section class="admin-page-heading d-flex flex-wrap align-items-center justify-content-between gap-3"><div><p class="admin-eyebrow">CASA ESKENITA &mdash; ACCESS GOVERNANCE</p><h1>Staff &amp; <em>Access Control</em></h1><p class="admin-page-intro">Manage personnel accounts and access.</p></div><button type="button" class="sa-button primary" id="staff-create-open">+ Add Staff</button></section>
  <p id="staff-status" role="status"></p>
  <section id="staff-live-kpis" class="sa-kpis" aria-label="Staff account summary"></section>
  <dialog id="staff-create-dialog" aria-labelledby="staff-create-title">
    <div class="sa-heading"><h2 id="staff-create-title">Create Staff Account</h2><button type="button" class="sa-button" id="staff-create-close" aria-label="Close">&times;</button></div>
    <form id="staff-create" class="sa-form-grid">
      <label>First name<input name="first_name" maxlength="100" required></label>
      <label>Last name<input name="last_name" maxlength="100" required></label>
      <label>Email (optional)<input name="email" type="email" maxlength="254"></label>
      <label>Phone number<input name="phone" type="tel" pattern="[0-9]{11}" maxlength="11" required></label>
      <label>Role<select name="role"><option value="staff">Staff</option><option value="manager">Manager</option><option value="owner">Owner</option><option value="super_admin">Super Admin</option></select></label>
      <label>Password<input name="password" type="password" autocomplete="new-password" required></label>
      <label>Confirm password<input name="confirm_password" type="password" autocomplete="new-password" required></label>
      <p>Use at least 8 characters, one uppercase letter, and one special character.</p>
      <p id="staff-create-error" class="sa-error" role="alert"></p>
      <button class="sa-button primary" type="submit">Create staff account</button>
    </form>
  </dialog>
  <section class="sa-card mt-4"><div class="sa-heading"><div><p class="admin-card-kicker">THE PERSONNEL DIRECTORY</p><h2>Staff Accounts</h2></div><button type="button" class="sa-button" id="staff-refresh">Refresh</button></div>
    <div class="table-responsive"><table><thead><tr><th>Personnel</th><th>Contact</th><th>Role</th><th>Status</th><th>Last login</th><th>Actions</th></tr></thead><tbody id="staff-rows"></tbody></table></div>
  </section>
  <section class="sa-card mt-4" id="content-database" data-csrf="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>"><h2>Website Content</h2><p id="content-status" role="status"></p>
    <form id="content-form" class="sa-form-grid">
      <input type="hidden" name="announcement_id">
      <label>Type<select name="type"><option value="announcement">Announcement</option><option value="about_us">About Us</option></select></label>
      <label>Title<input name="title" maxlength="180" required></label>
      <label>Display order<input name="display_order" type="number" min="0" max="10000" value="0" required></label>
      <label>Publish at (Philippine time)<input name="publish_at" type="datetime-local"></label>
      <label>Expires at (Philippine time)<input name="expires_at" type="datetime-local"></label>
      <label>Content<textarea name="body" maxlength="10000" rows="4" required></textarea></label>
      <button class="sa-button primary" type="submit">Save content</button><button type="reset" class="sa-button">Clear</button>
    </form><div id="content-list"></div>
  </section>
</div>
<script src="../../assets/js/admin-staff.js?v=<?= filemtime(__DIR__ . '/../../assets/js/admin-staff.js') ?>" defer></script>
<script src="../../assets/js/admin-content.js?v=<?= filemtime(__DIR__ . '/../../assets/js/admin-content.js') ?>" defer></script>
<?php require __DIR__ . '/../../includes/footer.php'; ?>
