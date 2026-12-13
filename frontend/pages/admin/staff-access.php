<?php
$adminPage = true;
$adminRole = 'owner';
$activeTab = 'staff';
require __DIR__ . '/../../includes/header.php';
?>
<div class="staff-app" data-staff-access>
<section class="admin-page-heading d-flex flex-wrap gap-3"><div><p class="admin-eyebrow">CASA ESKENITA &mdash; ACCESS GOVERNANCE</p><h1>Staff &amp; <em>Access Control</em></h1><p class="admin-page-intro">Manage internal personnel accounts, role assignments, active access status, and credential security.</p></div><label class="sa-role-session">Your Role<select id="sa-session-role"><option value="staff">Front Desk Staff</option><option value="manager">Manager</option><option value="owner" selected>Owner</option><option value="super_admin">Super Admin</option></select></label><button type="button" class="admin-find-button" data-focus-search="sa-filters">Find Staff</button></section>
<div class="sa-heading d-flex flex-wrap gap-3"><p id="sa-identity" class="sa-muted"></p><button type="button" class="sa-button primary" id="sa-create" data-action="create">+ Create Staff Account</button></div><p id="sa-permission-note" class="sa-muted"></p><p id="sa-notice" class="sa-banner" role="status" aria-live="polite"></p>
<section id="sa-kpis" class="sa-kpis" aria-label="Personnel summary"></section>
<section class="sa-card"><div class="sa-heading d-flex flex-wrap gap-3"><div><p class="admin-card-kicker">THE PEOPLE BEHIND EVERY STAY</p><h2>Internal personnel directory</h2></div><span id="sa-count" class="sa-muted" aria-live="polite"></span></div>
<form id="sa-filters"><div class="sa-toolbar"><div id="sa-status-filters" class="sa-segments d-flex flex-wrap" role="group" aria-label="Account status"></div><label class="sa-search">Search personnel<input type="search" name="search" placeholder="Name, email, phone or user ID" autocomplete="off"></label><button type="reset" class="sa-button">Reset</button></div><div id="sa-role-filters" class="sa-segments d-flex flex-wrap" role="group" aria-label="Assigned role"></div></form>
<div class="sa-scroll table-responsive"><table><caption class="visually-hidden">Internal account contacts, access roles, session audit timestamps and permitted actions</caption><thead><tr><th>Personnel</th><th>Contact details</th><th>Assigned role</th><th>Account status</th><th>Session audit timestamps</th><th>Actions</th></tr></thead><tbody id="sa-directory"></tbody></table></div>
<div class="sa-pagination d-flex flex-wrap gap-3"><label>Rows per page<select id="sa-page-size"><option>10</option><option>15</option></select></label><div><button type="button" class="sa-button" data-action="previous">Previous</button><span id="sa-page-info" aria-live="polite"></span><button type="button" class="sa-button" data-action="next">Next</button></div></div></section>
<noscript>Enable JavaScript to view and manage personnel records.</noscript>
<dialog id="sa-dialog" aria-labelledby="sa-dialog-title"><form id="sa-form"><div class="sa-heading d-flex flex-wrap gap-3"><div><p class="admin-card-kicker">CASA ESKENITA &mdash; ACCOUNT CARE</p><h2 id="sa-dialog-title"></h2></div><button type="button" class="sa-button" data-action="close" aria-label="Close dialog">&times;</button></div><div id="sa-form-body"></div><p id="sa-form-error" class="sa-error" role="alert"></p><div class="sa-dialog-footer"><button type="button" class="sa-button" data-action="close">Cancel</button><button type="submit" class="sa-button primary" id="sa-submit">Save Changes</button></div></form></dialog>
</div>
<?php require __DIR__ . '/../../includes/footer.php'; ?>
