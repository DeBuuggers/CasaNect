<?php
$adminPage = true;
$adminRole = 'staff';
$activeTab = 'inventory';
require __DIR__ . '/../../includes/header.php';
?>
<div id="inventory-database" class="inventory-app" data-csrf="<?= htmlspecialchars(csrf_token(), ENT_QUOTES, 'UTF-8') ?>">
  <section class="admin-page-heading d-flex flex-wrap gap-3"><div><p class="admin-eyebrow">CASA ESKENITA &mdash; STOCK &amp; SUPPLIES</p><h1>Inventory &amp; <em>Stock Ledger</em></h1><p class="admin-page-intro">Monitor housekeeping supplies, process restocks and manual issues, and audit stock movements.</p></div><button type="button" class="inv-button" id="inventory-create" hidden>+ Add Inventory Item</button></section>
  <p id="inventory-status" role="status">Loading inventory&hellip;</p>
  <section id="inventory-kpis" class="inv-kpis" aria-label="Inventory summary"></section>
  <section class="inv-card"><div class="inv-heading"><div><p class="admin-card-kicker">HOUSEKEEPING ESSENTIALS</p><h2>Stock level monitor</h2></div><button type="button" class="inv-button secondary" id="inventory-refresh">Refresh</button></div>
    <p id="inventory-low" class="inv-priority"></p><form id="inventory-catalog-filters" class="inv-toolbar"><label>Category<select name="category"><option value="">All categories</option><option value="linen">Linen</option><option value="toiletry">Toiletry</option><option value="amenity">Amenity</option><option value="consumable">Consumable</option><option value="equipment">Equipment</option><option value="cleaning">Cleaning</option></select></label><label>Stock status<select name="stock"><option value="">All stock</option><option value="low">Low stock</option><option value="healthy">Healthy stock</option></select></label><label>Search catalog<input name="search" type="search" placeholder="Item name or unit"></label><button type="reset" class="inv-button secondary">Reset</button></form><div class="inv-scroll table-responsive"><table><thead><tr><th>Item</th><th>Category</th><th>Stock</th><th>Reorder level</th><th>Status</th><th>Actions</th></tr></thead><tbody id="inventory-rows"></tbody></table></div>
  </section>
  <section class="inv-card"><div class="inv-heading"><h2>Add-ons</h2><button type="button" class="inv-button" id="addon-create" hidden>Add add-on</button></div>
    <div class="inv-scroll table-responsive"><table><thead><tr><th>Name</th><th>Price</th><th>Linked item</th><th>Status</th><th>Actions</th></tr></thead><tbody id="addon-rows"></tbody></table></div>
  </section>
  <section class="inv-card"><h2>Stock movement ledger</h2><form id="inventory-filters" class="inv-toolbar">
    <label>Item<select name="item_id"><option value="">All items</option></select></label><label>Type<select name="movement_type"><option value="">All types</option><option value="restock">Restock</option><option value="issue">Issue</option><option value="return">Return</option></select></label>
    <label>From<input type="date" name="from"></label><label>To<input type="date" name="to"></label><button type="submit" class="inv-button secondary">Search</button>
  </form><div class="inv-scroll table-responsive"><table><thead><tr><th>Date</th><th>Item</th><th>Type</th><th>Quantity</th><th>Supplier</th><th>Reason</th><th>Staff</th></tr></thead><tbody id="inventory-movements"></tbody></table></div>
    <div class="inv-pagination"><button type="button" class="inv-button secondary" id="inventory-previous">Previous</button> <span id="inventory-page"></span> <button type="button" class="inv-button secondary" id="inventory-next">Next</button></div>
  </section>
  <dialog id="inventory-dialog" aria-labelledby="inventory-dialog-title"><form id="inventory-form"><div class="inv-heading"><h2 id="inventory-dialog-title"></h2><button type="button" id="inventory-close" class="inv-button secondary">Close</button></div><div id="inventory-fields"></div><p id="inventory-error" role="alert"></p><button type="submit" class="inv-button">Save</button></form></dialog>
</div>
<script src="../../assets/js/admin-inventory.js?v=<?= filemtime(__DIR__ . '/../../assets/js/admin-inventory.js') ?>" defer></script>
<?php require __DIR__ . '/../../includes/footer.php'; ?>
