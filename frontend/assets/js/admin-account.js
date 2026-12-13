/* Shared account disclosure and staff handover. Uses the existing browser service adapters. */
(() => {
'use strict';
function init(){
  const trigger=document.getElementById('admin-account-trigger');if(!trigger)return;
  const menu=document.getElementById('admin-account-menu'),staff=document.getElementById('admin-account-staff'),dialog=document.getElementById('admin-logout-dialog'),S=window.StaffAccessService,D=window.AdminData;
  const labels={staff:'Front Desk Staff',manager:'Manager',owner:'Owner',super_admin:'Super Admin'},esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let version=0;
  const activeShift=()=>{const id=S.getContext().user_id;return D.modules.cash.shifts.find(s=>s.user_id===id&&s.status==='open');};
  const close=(focus=false)=>{menu.hidden=true;trigger.setAttribute('aria-expanded','false');if(focus)trigger.focus();};
  async function refresh(){
    const request=++version;
    try{
      const ctx=S.getContext(),users=await S.getPersonnel();if(request!==version)return;
      const user=users.find(u=>u.user_id===ctx.user_id),name=user.first_name+' '+user.last_name;
      trigger.querySelector('strong').textContent=name;trigger.querySelector('[data-admin-profile-role]').textContent=labels[ctx.role];trigger.querySelector('.admin-avatar').textContent=user.first_name[0]+user.last_name[0];
      document.getElementById('admin-account-name').textContent=name;document.getElementById('admin-account-email').textContent=user.email;document.getElementById('admin-account-role').textContent=labels[ctx.role];document.getElementById('admin-account-shift').textContent=activeShift()?'Shift Open':'No Active Shift';
      staff.innerHTML=['USR-001','USR-005','USR-007','USR-008'].map(id=>users.find(u=>u.user_id===id)).filter(Boolean).map(u=>`<button type="button" data-staff-session="${esc(u.user_id)}" aria-pressed="${u.user_id===ctx.user_id}" ${u.is_active?'':'disabled'}>${esc(u.first_name+' '+u.last_name)} <small>${esc(labels[u.role])}</small></button>`).join('');
    }catch(error){const node=document.getElementById('admin-account-error');node.hidden=false;node.textContent=error.message;}
  }
  trigger.addEventListener('click',()=>{const open=menu.hidden;menu.hidden=!open;trigger.setAttribute('aria-expanded',String(open));if(open)refresh();});
  trigger.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();menu.hidden=false;trigger.setAttribute('aria-expanded','true');menu.querySelector('button:not(:disabled),a')?.focus();}});
  document.addEventListener('click',e=>{if(!e.target.closest('.admin-account'))close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){e.preventDefault();close(true);}});
  menu.addEventListener('keydown',e=>{if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;const items=[...menu.querySelectorAll('button:not(:disabled),a[href]')],index=items.indexOf(document.activeElement);e.preventDefault();items[e.key==='Home'?0:e.key==='End'?items.length-1:(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();});
  menu.addEventListener('focusout',()=>{queueMicrotask(()=>{if(!menu.contains(document.activeElement)&&document.activeElement!==trigger)close();});});
  staff.addEventListener('click',e=>{const button=e.target.closest('[data-staff-session]');if(!button||button.disabled)return;if(document.querySelector('form[aria-busy="true"]')){window.AdminUX?.toast('Wait for the current operation to finish before switching staff.');return;}try{S.setSession(button.dataset.staffSession);close(true);}catch(error){const node=document.getElementById('admin-account-error');node.hidden=false;node.textContent=error.message;}});
  function logout(){
    const suffix=location.pathname.split('/')[1];
    try{sessionStorage.removeItem('casa-operations-v3:'+suffix+':role');sessionStorage.removeItem('casa-active-staff:'+suffix);}catch(e){}
    location.assign('admin-login.php');
  }
  document.addEventListener('click',e=>{if(!e.target.closest('[data-admin-logout]'))return;e.preventDefault();close();if(activeShift()){if(!dialog.open)dialog.showModal();}else logout();});
  document.getElementById('admin-logout-anyway').addEventListener('click',logout);
  document.getElementById('admin-logout-cancel').addEventListener('click',()=>{dialog.close();trigger.focus();});
  window.addEventListener('admin-role-change',refresh);window.addEventListener('admin-data-change',refresh);refresh();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
