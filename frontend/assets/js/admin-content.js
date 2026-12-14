(() => {
  const root = document.getElementById('content-database');
  const form = document.getElementById('content-form');
  const status = document.getElementById('content-status');
  const list = document.getElementById('content-list');
  const manilaInput = value => {
    if (!value) return '';
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(value));
    const part = name => parts.find(item => item.type === name).value;
    return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`;
  };
  async function send(data) {
    data.set('csrf', root.dataset.csrf);
    const response = await fetch('../../../backend/api/content.php', { method: 'POST', body: data });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Could not save content.');
    return result;
  }
  async function load() {
    try {
      const response = await fetch('../../../backend/api/content.php?admin=1');
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not load content.');
      list.replaceChildren();
      result.content.forEach(item => {
        const entry = document.createElement('article'); entry.className = 'sa-card mt-3';
        const title = document.createElement('h3'); title.textContent = item.title;
        const body = document.createElement('p'); body.textContent = item.body;
        const meta = document.createElement('div'); meta.className='sa-content-meta';const type=document.createElement('span');type.className='sa-pill';type.textContent=item.announcement_type==='about_us'?'About Us':'Announcement';const state=document.createElement('span');state.className=`sa-pill${item.is_archived?' inactive':''}`;state.textContent=item.is_archived?'Archived':'Active or Scheduled';meta.append(type,state);
        entry.append(title, body, meta);
        if (!item.is_archived) {
          const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'sa-button'; edit.textContent = 'Edit';
          edit.addEventListener('click', () => { form.elements.announcement_id.value = item.announcement_id; form.elements.type.value = item.announcement_type; form.elements.type.dispatchEvent(new Event('change',{bubbles:true})); form.elements.title.value = item.title; form.elements.body.value = item.body; form.elements.display_order.value = item.display_order; form.elements.publish_at.value = manilaInput(item.publish_at); form.elements.expires_at.value = manilaInput(item.expires_at); form.elements.title.focus(); });
          const archive = document.createElement('button'); archive.type = 'button'; archive.className = 'sa-button sa-action-danger'; archive.textContent = 'Archive';
          archive.addEventListener('click', async () => {
            if (!confirm('Archive this content?')) return;
            archive.disabled = true;
            try { const data = new FormData(); data.set('action','archive'); data.set('announcement_id',item.announcement_id); const result = await send(data); await load(); status.textContent = result.message; }
            catch (error) { status.textContent = error.message; archive.disabled = false; }
          });
          const actions = document.createElement('div'); actions.className = 'sa-actions'; actions.append(edit, archive); entry.append(actions);
        }
        list.append(entry);
      });
      if (!result.content.length) list.textContent = 'No content yet.';
    } catch (error) { status.textContent = error.message || 'Could not load content.'; }
  }
  form.addEventListener('submit', async event => {
    event.preventDefault(); const button = form.querySelector('[type="submit"]'); button.disabled = true;
    try { const data = new FormData(form); data.set('action','save'); const result = await send(data); form.reset(); form.elements.announcement_id.value = ''; await load(); status.textContent = result.message; }
    catch (error) { status.textContent = error.message || 'Could not save content.'; }
    finally { button.disabled = false; }
  });
  form.addEventListener('reset', () => { form.elements.announcement_id.value = ''; });
  load();
})();
