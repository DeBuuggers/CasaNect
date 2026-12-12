<?php
$adminPage = true;
$adminRole = 'staff';
$activeTab = 'cash-audit';
require __DIR__ . '/../../includes/header.php';
?>
<div class="cash-app" data-cash-audit>
<section class="admin-page-heading d-flex flex-wrap gap-3"><div><p class="admin-eyebrow">CASA ESKENITA &mdash; FINANCE &amp; OVERSIGHT</p><h1>Cash &amp; <em>Audit Trails</em></h1><p class="admin-page-intro">Balance each shift, review expenses, and keep every operational decision accounted for.</p></div><label class="ca-role">Session Role<select id="ca-role"><option value="staff">Front Desk Staff</option><option value="manager">Manager</option><option value="owner">Owner</option><option value="super_admin">Super Admin</option></select></label></section>
<p class="admin-operations-note">Daily property operations &mdash; Front Desk Desk-01</p>
<p id="ca-notice" class="ca-banner" role="status" aria-live="polite"></p>
<nav id="ca-tabs" class="ca-tabs d-flex flex-wrap" role="tablist" aria-label="Cash and oversight sections"></nav>
<section id="ca-content" role="tabpanel" tabindex="0"></section>
<noscript>Enable JavaScript to use cash and audit workflows.</noscript>
<dialog id="ca-dialog" aria-labelledby="ca-dialog-title"><form id="ca-dialog-form" class="ca-form"><div class="ca-heading d-flex flex-wrap gap-3"><h2 id="ca-dialog-title"></h2><button type="button" class="ca-button" data-action="close-dialog" aria-label="Close dialog">&times;</button></div><div id="ca-dialog-body"></div><p id="ca-dialog-error" class="ca-error" role="alert"></p><div class="ca-dialog-footer"><button type="button" class="ca-button" data-action="close-dialog">Cancel</button><button class="ca-button primary" id="ca-dialog-submit" type="submit">Confirm</button></div></form></dialog>
</div>
<?php require __DIR__ . '/../../includes/footer.php'; ?>
