(() => {
  const section = document.getElementById('discount-catalog'), form = document.getElementById('discount-catalog-form');
  const status = document.getElementById('discount-catalog-status'), select = form.elements.discount_id;
  const csrf = document.querySelector('[data-qr-payments]').dataset.csrf;
  let discounts = [];
  async function load() {
    const response = await fetch('../../../backend/api/folio.php'); const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Could not load discounts.');
    section.hidden = !result.can_manage; discounts = result.discounts;
    select.querySelectorAll('option:not(:first-child)').forEach(option => option.remove());
    discounts.forEach(item => { const option = document.createElement('option'); option.value = item.discount_type_id; option.textContent = `${item.discount_name}${item.is_active ? '' : ' (inactive)'}`; select.append(option); });
  }
  select.addEventListener('change', () => {
    const item = discounts.find(row => String(row.discount_type_id) === select.value);
    form.elements.code.value = item?.discount_code || ''; form.elements.name.value = item?.discount_name || '';
    form.elements.percent.value = item?.discount_percent || '0'; form.elements.fixed.value = item?.discount_fixed || '0'; form.elements.is_active.checked = item?.is_active ?? true;
  });
  form.addEventListener('submit', async event => {
    event.preventDefault(); const button = form.querySelector('[type="submit"]'); button.disabled = true;
    try {
      const data = new FormData(form); data.set('action', 'discount_catalog'); data.set('csrf', csrf); data.set('is_active', String(form.elements.is_active.checked));
      const response = await fetch('../../../backend/api/folio.php', { method: 'POST', body: data }); const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not save discount.');
      form.reset(); await load(); status.textContent = result.message;
    } catch (error) { status.textContent = error.message; } finally { button.disabled = false; }
  });
  load().catch(error => { section.hidden = false; status.textContent = error.message || 'Could not load discounts.'; });
})();
