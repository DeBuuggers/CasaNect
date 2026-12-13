(() => {
  const admin=document.getElementById('admin-notifications'),client=document.getElementById('notification-panel');
  const root=admin||client;if(!root)return;
  const bell=document.getElementById(admin?'admin-notification-bell':'notification-bell');
  const list=document.getElementById(admin?'admin-notification-list':'notification-list');
  const pageList=document.getElementById('notification-page-list');
  const counter=document.getElementById(admin?'admin-notification-summary':'notification-count');
  const endpoint='../../../backend/api/notifications.php';let items=[],next=null,unread=0,view=admin?'unread':'all';
  async function request(url,options){const response=await fetch(url,options);const result=await response.json();if(!response.ok)throw new Error(result.message||'Could not load notifications.');return result;}
  async function change(action,id){const body=new URLSearchParams({action,notification_id:id,csrf:root.dataset.csrf});return request(endpoint,{method:'POST',body});}
  function makeButton(label,run){const button=document.createElement('button');button.type='button';button.textContent=label;button.addEventListener('click',async()=>{button.disabled=true;try{await run();}catch(error){counter.textContent=error.message;}finally{button.disabled=false;}});return button;}
  function render(){
    counter.textContent=`${unread} unread`;const badge=document.getElementById('admin-notification-badge');if(badge){badge.hidden=unread===0;badge.textContent=String(unread);}
    if(admin)root.querySelectorAll('[data-notification-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.notificationView===view)));
    const shown=items.filter(item=>view==='all'||!item.read_at);
    function renderList(target){
    target.replaceChildren();
    shown.forEach(item=>{
      const card=document.createElement('article');card.className=admin?'notification-operational-card':'notification-item';
      const title=document.createElement('h3');title.textContent=item.title;const message=document.createElement('p');message.textContent=item.message;
      const time=document.createElement('time');time.dateTime=item.created_at;time.textContent=new Date(item.created_at).toLocaleString('en-PH',{timeZone:'Asia/Manila'});card.append(title,message,time);
      if(item.reservation_id){const link=document.createElement('a');link.href=admin?'reservations-billing.php':'rooms.php?view=bookings';link.textContent=admin?'Open reservations':'My bookings';card.append(link);}
      if(!item.read_at)card.append(makeButton('Mark read',async()=>{await change('read',item.notification_id);await load(true);}));
      card.append(makeButton('Delete',async()=>{await change('delete',item.notification_id);await load(true);}));target.append(card);
    });
    if(!shown.length){const empty=document.createElement('p');empty.textContent='No notifications to show.';target.append(empty);}
    if(next!==null)target.append(makeButton('Load older',()=>load(false)));
    }
    renderList(list);if(pageList)renderList(pageList);
  }
  async function load(reset=true){
    try{const result=await request(`${endpoint}?offset=${reset?0:next}`);items=reset?result.notifications:items.concat(result.notifications);next=result.next_offset;if(reset||result.notifications.length)unread=result.unread_count;render();}
    catch(error){items=[];next=null;list.textContent=error.message;if(pageList)pageList.textContent=error.message;counter.textContent='';const badge=document.getElementById('admin-notification-badge');if(badge)badge.hidden=true;}
  }
  async function markShown(){const pending=items.filter(item=>!item.read_at);for(const item of pending)await change('read',item.notification_id);await load(true);}
  if(admin){
    bell.addEventListener('click',()=>{if(root.open){root.close();return;}root.showModal();bell.setAttribute('aria-expanded','true');load(true);});
    root.addEventListener('close',()=>{bell.setAttribute('aria-expanded','false');bell.focus({preventScroll:true});});
    root.querySelector('[data-notification-close]').addEventListener('click',()=>root.close());
    root.querySelectorAll('[data-notification-view]').forEach(button=>button.addEventListener('click',()=>{view=button.dataset.notificationView;render();}));
    root.querySelector('[data-notification-read-all]').addEventListener('click',()=>markShown().catch(error=>{counter.textContent=error.message;}));
  }else{
    bell.addEventListener('click',()=>load(true));
    document.getElementById('clear-notifications').addEventListener('click',()=>markShown().catch(error=>{counter.textContent=error.message;}));
  }
  window.addEventListener('focus',()=>load(true));load(true);
})();
