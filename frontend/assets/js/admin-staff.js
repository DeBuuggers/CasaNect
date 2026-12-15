(() => {
  const root = document.getElementById('staff-database');
  const rows = document.getElementById('staff-rows');
  const status = document.getElementById('staff-status');
  const roles = { staff: 'Staff', manager: 'Manager', owner: 'Owner', super_admin: 'Super Admin' };
  const dropdowns = new Map();
  function enhanceSelect(select) {
    if (dropdowns.has(select)) return;
    const wrap=document.createElement('div');wrap.className='sa-select';const trigger=document.createElement('button');trigger.type='button';trigger.className='sa-select-trigger';trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-label',select.getAttribute('aria-label')||select.closest('label')?.firstChild.textContent.trim()||'Choose an option');
    const value=document.createElement('span'),arrow=document.createElement('span');arrow.className='sa-select-arrow';arrow.setAttribute('aria-hidden','true');trigger.append(value,arrow);wrap.append(trigger);select.after(wrap);select.hidden=true;
    const menu=document.createElement('div');menu.className='sa-select-menu';menu.setAttribute('role','listbox');menu.hidden=true;(select.closest('dialog')||root).append(menu);
    const close=()=>{menu.hidden=true;trigger.setAttribute('aria-expanded','false');};
    const render=()=>{value.textContent=select.selectedOptions[0]?.textContent||'';menu.replaceChildren();[...select.options].forEach(option=>{const button=document.createElement('button');button.type='button';button.textContent=option.textContent;button.disabled=option.disabled;button.setAttribute('role','option');button.setAttribute('aria-selected',String(option.selected));button.addEventListener('click',()=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));close();trigger.focus();});menu.append(button);});};
    const show=()=>{dropdowns.forEach(dropdown=>dropdown.close());render();menu.hidden=false;trigger.setAttribute('aria-expanded','true');const rect=trigger.getBoundingClientRect(),width=Math.min(Math.max(rect.width,180),window.innerWidth-24);menu.style.width=`${width}px`;menu.style.left=`${Math.max(12,Math.min(rect.left,window.innerWidth-width-12))}px`;const below=window.innerHeight-rect.bottom,above=rect.top,up=below<Math.min(menu.scrollHeight,250)+8&&above>below;menu.style.maxHeight=`${Math.max(80,Math.min(250,(up?above:below)-12))}px`;menu.style.top=up?'auto':`${rect.bottom+6}px`;menu.style.bottom=up?`${window.innerHeight-rect.top+6}px`:'auto';};
    trigger.addEventListener('click',()=>menu.hidden?show():close());
    const keyboard=event=>{if(event.key==='Escape'&&!menu.hidden){event.preventDefault();event.stopPropagation();close();trigger.focus();}else if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();if(menu.hidden)show();const options=[...menu.querySelectorAll('button:not(:disabled)')],index=options.indexOf(document.activeElement);if(options.length)options[index<0?(event.key==='ArrowDown'?0:options.length-1):(index+(event.key==='ArrowDown'?1:-1)+options.length)%options.length].focus();}else if(event.key==='Tab')close();};
    wrap.addEventListener('keydown',keyboard);menu.addEventListener('keydown',keyboard);select.addEventListener('change',render);dropdowns.set(select,{close,render,wrap,menu});render();
  }
  document.addEventListener('click',event=>{dropdowns.forEach(({wrap,menu,close})=>{if(!wrap.contains(event.target)&&!menu.contains(event.target))close();});});
  document.addEventListener('scroll',event=>{dropdowns.forEach(({menu,close})=>{if(!menu.contains(event.target))close();});},true);
  window.addEventListener('resize',()=>dropdowns.forEach(dropdown=>dropdown.close()));
  root.querySelectorAll('select').forEach(enhanceSelect);
  root.querySelectorAll('form').forEach(form=>form.addEventListener('reset',()=>setTimeout(()=>form.querySelectorAll('select').forEach(select=>dropdowns.get(select)?.render()))));
  function confirmStatus(name,active){
    return new Promise(resolve=>{
      const dialog=document.createElement('dialog');dialog.className='sa-confirm-dialog';dialog.setAttribute('aria-labelledby','sa-confirm-title');const content=document.createElement('div');content.className='sa-dialog-scroll';const header=document.createElement('div');header.className='sa-dialog-header';const heading=document.createElement('div'),kicker=document.createElement('p'),title=document.createElement('h2');kicker.className='admin-card-kicker';kicker.textContent='STAFF ACCESS';title.id='sa-confirm-title';title.textContent=active?'Deactivate Account':'Activate Account';heading.append(kicker,title);const close=document.createElement('button');close.type='button';close.className='sa-dialog-close';close.setAttribute('aria-label','Close');close.textContent='×';close.addEventListener('click',()=>dialog.close());header.append(heading,close);
      const message=document.createElement('p');message.className='sa-confirm-message';message.textContent=`${active?'Deactivate':'Activate'} the account for ${name}?`;const actions=document.createElement('div');actions.className='sa-dialog-actions';const cancel=document.createElement('button');cancel.type='button';cancel.className='sa-button';cancel.textContent='Cancel';cancel.addEventListener('click',()=>dialog.close());const confirm=document.createElement('button');confirm.type='button';confirm.className=`sa-button ${active?'sa-action-danger':'primary'}`;confirm.textContent=active?'Deactivate':'Activate';confirm.addEventListener('click',()=>dialog.close('confirmed'));actions.append(cancel,confirm);content.append(header,message,actions);dialog.append(content);root.append(dialog);dialog.addEventListener('close',()=>{const confirmed=dialog.returnValue==='confirmed';dialog.remove();resolve(confirmed);},{once:true});dialog.showModal();
    });
  }
  let actorId;
  async function call(data) {
    data.set('csrf', root.dataset.csrf);
    const response = await fetch('../../../backend/api/staff.php', { method: 'POST', body: data });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Unable to save changes.');
    return result;
  }
  async function load() {
    status.textContent = 'Loading staff accounts…';
    try {
      const response = await fetch('../../../backend/api/staff.php');
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Unable to load staff.');
      actorId = String(result.actor_id);
      rows.replaceChildren();
      dropdowns.forEach((dropdown,select)=>{if(!select.isConnected){dropdown.menu.remove();dropdowns.delete(select);}});
      const kpis = document.getElementById('staff-live-kpis'); kpis.replaceChildren();
      [['Total Personnel', result.staff.length], ['Active', result.staff.filter(user => user.is_active).length], ['Inactive', result.staff.filter(user => !user.is_active).length], ['Managers', result.staff.filter(user => user.role_name === 'manager' && user.is_active).length]].forEach(([label, count]) => { const card=document.createElement('article');card.className='sa-kpi';const info=document.createElement('div');info.className='sa-kpi-info';const title=document.createElement('span');title.textContent=label;const note=document.createElement('small');const percentage=result.staff.length?Math.round(count/result.staff.length*100):0;note.textContent=`${percentage}% of staff accounts`;info.append(title,note);const ring=document.createElement('div');ring.className='sa-kpi-ring';ring.style.setProperty('--progress',`${percentage}%`);const value=document.createElement('strong');value.textContent=count;ring.append(value);card.append(info,ring);kpis.append(card); });
      for (const user of result.staff) {
        const row = document.createElement('tr');
        const personCell=document.createElement('td'),person=document.createElement('div'),avatar=document.createElement('span'),personName=document.createElement('strong');person.className='sa-person';avatar.className='sa-avatar';avatar.setAttribute('aria-hidden','true');avatar.textContent=`${(user.first_name||'').charAt(0)}${(user.last_name||'').charAt(0)}`.toUpperCase()||'?';personName.textContent=`${user.first_name||''} ${user.last_name||''}`.trim()||'Not Provided';person.append(avatar,personName);personCell.append(person);row.append(personCell);
        const contactCell=document.createElement('td'),contact=document.createElement('div'),email=document.createElement('span'),phone=document.createElement('span');contact.className='sa-contact';email.textContent=user.email||'No Email';phone.textContent=user.phone||'No Phone Number';contact.append(email,phone);contactCell.append(contact);row.append(contactCell);
        const roleCell = document.createElement('td');
        const select = document.createElement('select');
        Object.entries(roles).forEach(([value, label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; option.selected = user.role_name === value; select.append(option); });
        select.setAttribute('aria-label',`Role for ${personName.textContent}`);roleCell.append(select); row.append(roleCell);
        const state = document.createElement('td'); const stateLabel = document.createElement('span'); stateLabel.className = `sa-pill${user.is_active ? '' : ' inactive'}`; stateLabel.textContent = user.is_active ? 'Active' : 'Inactive'; state.append(stateLabel); row.append(state);
        const login = document.createElement('td'); login.textContent = user.last_login_at ? new Date(user.last_login_at).toLocaleString('en-PH', { timeZone: 'Asia/Manila' }) : 'Never'; row.append(login);
        const actions = document.createElement('td'); const actionGroup = document.createElement('div'); actionGroup.className = 'sa-actions';
        const save = document.createElement('button'); save.type = 'button'; save.className = 'sa-button'; save.textContent = 'Save Role';
        save.addEventListener('click', async () => {
          if (select.value === user.role_name) return;
          save.disabled = true;
          try {
            const data = new FormData(); data.set('action', 'role'); data.set('user_id', user.user_id); data.set('role', select.value);
            const result = await call(data);
            if (String(user.user_id) === actorId) { window.location.assign('dashboard.php'); return; }
            const refreshed=await load(); status.textContent = refreshed?result.message:`${result.message} The list could not be refreshed. Select Refresh to try again.`;
          } catch (error) { status.textContent = error.message; save.disabled = false; }
        });
        const toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = `sa-button ${user.is_active ? 'sa-action-danger' : 'sa-action-positive'}`; toggle.textContent = user.is_active ? 'Deactivate' : 'Activate';
        toggle.disabled = user.is_active && String(user.user_id) === actorId;
        toggle.addEventListener('click', async () => {
          if (!await confirmStatus(personName.textContent,user.is_active)) return;
          toggle.disabled = true;
          try {
            const data = new FormData(); data.set('action', 'status'); data.set('user_id', user.user_id); data.set('is_active', String(!user.is_active));
            const result = await call(data); const refreshed=await load(); status.textContent = refreshed?result.message:`${result.message} The list could not be refreshed. Select Refresh to try again.`;
          } catch (error) { status.textContent = error.message; toggle.disabled = false; }
        });
        actionGroup.append(save, toggle); actions.append(actionGroup); row.append(actions); rows.append(row);enhanceSelect(select);
      }
      document.getElementById('staff-empty').hidden=result.staff.length>0;rows.closest('.table-responsive').hidden=result.staff.length===0;
      status.textContent = '';return true;
    } catch (error) { status.textContent = error.message || 'Unable to load staff.';return false; }
  }
  const createForm = document.getElementById('staff-create');
  function validateContact(input) {
    const value = input.value.trim();
    let message = '';
    if (input.name === 'phone' && !/^[0-9]{11}$/.test(value)) {
      message = 'Enter exactly 11 digits.';
    } else if (input.name === 'email' && value && (input.validity.typeMismatch || !/^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$/i.test(value))) {
      message = 'Enter a valid email address, such as name@example.com.';
    }
    input.setCustomValidity(message);
    input.setAttribute('aria-invalid', String(Boolean(message)));
    document.getElementById(`staff-${input.name}-error`).textContent = message;
    return !message;
  }
  ['phone', 'email'].forEach(name => {
    const input = createForm.elements[name];
    input.addEventListener('input', () => {
      if (name === 'phone') input.value = input.value.replace(/[^0-9]/g, '');
      validateContact(input);
    });
    input.addEventListener('invalid', () => validateContact(input));
  });
  createForm.addEventListener('reset', () => {
    ['phone', 'email'].forEach(name => {
      const input = createForm.elements[name];
      input.setCustomValidity('');
      input.removeAttribute('aria-invalid');
      document.getElementById(`staff-${name}-error`).textContent = '';
    });
  });
  createForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget, button = form.querySelector('[type="submit"]');
    const error = document.getElementById('staff-create-error'); error.textContent = '';
    if (!['phone', 'email'].map(name => validateContact(form.elements[name])).every(Boolean)) return;
    if (form.elements.password.value !== form.elements.confirm_password.value) { error.textContent = 'Passwords do not match.'; return; }
    button.disabled = true;
    try { const data = new FormData(form); data.set('action', 'create'); const result = await call(data); form.reset(); document.getElementById('staff-create-dialog').close(); const refreshed=await load(); status.textContent = refreshed?result.message:`${result.message} The list could not be refreshed. Select Refresh to try again.`; }
    catch (problem) { error.textContent = problem.message || 'Unable to create staff account.'; }
    finally { button.disabled = false; }
  });
  document.getElementById('staff-refresh').addEventListener('click', load);
  document.getElementById('staff-create-open').addEventListener('click', () => { document.getElementById('staff-create-error').textContent = ''; document.getElementById('staff-create-dialog').showModal(); });
  document.getElementById('staff-create-close').addEventListener('click', () => document.getElementById('staff-create-dialog').close());
  load();
})();
