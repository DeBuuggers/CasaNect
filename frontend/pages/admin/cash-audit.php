<?php
$adminPage = true;
$adminRole = 'staff';
$activeTab = 'cash-audit';
require __DIR__ . '/../../includes/header.php';
?>
<div id="cash-database" class="cash-app" data-csrf="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>">
  <section class="admin-page-heading d-flex flex-wrap gap-3"><div><p class="admin-eyebrow">CASA ESKENITA &mdash; FINANCE &amp; OVERSIGHT</p><h1>Cash Drawer &amp; <em>Activity Log</em></h1><p class="admin-page-intro">Balance each shift, review expenses, and keep operational decisions accounted for.</p></div></section>
  <p id="cash-status" role="status">Loading cash records&hellip;</p>
  <nav id="cash-live-tabs" class="ca-tabs d-flex flex-wrap" aria-label="Cash and oversight sections"><button type="button" data-panel="drawer" aria-pressed="true">Cash drawer</button><button type="button" data-panel="expenses" aria-pressed="false">Expenses</button><button type="button" data-panel="reports" aria-pressed="false">Reports</button><button type="button" data-panel="audit" id="cash-audit-tab" aria-pressed="false" hidden>Activity log</button></nav>
  <div data-cash-panel="drawer"><section class="ca-card"><div class="ca-heading"><h2>My cash shift</h2><button type="button" class="ca-button" id="cash-refresh">Refresh</button></div><p id="cash-current"></p>
    <form id="cash-open-form" hidden><label>Opening cash<input name="amount" type="number" min="0" step="0.01" required></label><button type="submit" class="ca-button primary">Open shift</button></form>
    <form id="cash-close-form" hidden><label>Counted closing cash<input name="amount" type="number" min="0" step="0.01" required></label><label>Discrepancy reason, if needed<input name="reason" maxlength="500"></label><button type="submit" class="ca-button primary">Close shift</button></form>
  </section>
  <section class="ca-card"><h2>Cash shifts</h2><div class="table-responsive"><table><thead><tr><th>Cashier</th><th>Date</th><th>Opening</th><th>Expected / counted</th><th>Difference</th><th>Status</th><th>Actions</th></tr></thead><tbody id="cash-shifts"></tbody></table></div></section></div>
  <div data-cash-panel="expenses" hidden><section class="ca-card"><h2>Submit an expense</h2><form id="cash-expense-form" enctype="multipart/form-data">
    <label>Category<input name="category" required maxlength="100"></label><label>Amount<input name="amount" type="number" min="0.01" step="0.01" required></label>
    <label>Description (optional)<input name="description" maxlength="1000"></label><label>Receipt image<input name="receipt" type="file" accept="image/jpeg,image/png,image/webp" required></label><button type="submit" class="ca-button primary">Submit for review</button>
  </form><p>Expenses require an open cash shift and a receipt image up to 5 MB.</p></section>
  <section class="ca-card"><h2>Cash movements and expenses</h2><div class="table-responsive"><table><thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Description</th><th>Status</th><th>Actions</th></tr></thead><tbody id="cash-movements"></tbody></table></div></section></div>
  <div data-cash-panel="reports" hidden><section class="ca-card"><h2>Hourly extension charges</h2><p>Charges are shown before discounts and receipt fees. Verified payments appear in revenue; pending payments remain in the bill balance.</p><p id="cash-extensions-status" role="status">Loading extensions&hellip;</p><div class="table-responsive"><table><thead><tr><th>Recorded</th><th>Booking</th><th>Guest</th><th>Hours</th><th>Rate</th><th>Charge</th><th>Current bill balance</th></tr></thead><tbody id="cash-extensions"></tbody></table></div><button type="button" class="ca-button" id="cash-extensions-previous">Previous</button> <span id="cash-extensions-page"></span> <button type="button" class="ca-button" id="cash-extensions-next">Next</button></section>
  <section class="ca-card" id="cash-lock-section" hidden><h2>Lock daily records</h2><form id="cash-lock-form"><label>Business date<input name="business_date" type="date" required></label><button class="ca-button primary">Lock day</button></form></section>
  <section class="ca-card" id="cash-override-section" hidden><h2>Override a locked day</h2><p>The day remains unlocked until it is locked again after corrections.</p><form id="cash-override-form"><label>Business date<input name="business_date" type="date" required></label><label>Reason<input name="reason" required maxlength="500"></label><button class="ca-button primary">Start override</button></form></section></div>
  <div data-cash-panel="audit" hidden><section class="ca-card" id="cash-audit-section" hidden><h2>Audit log</h2><form id="cash-audit-filter"><label>Table (optional)<input name="table" maxlength="100"></label><button class="ca-button">Search</button></form><div class="table-responsive"><table><thead><tr><th>Date</th><th>Table</th><th>Action</th><th>Record</th><th>Changes</th></tr></thead><tbody id="cash-audit-rows"></tbody></table></div><button type="button" class="ca-button" id="audit-more">Load older</button></section></div>
</div>
<script src="../../assets/js/admin-cash.js?v=<?= filemtime(__DIR__ . '/../../assets/js/admin-cash.js') ?>" defer></script>
<?php require __DIR__ . '/../../includes/footer.php'; ?>
