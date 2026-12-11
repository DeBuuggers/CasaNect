(() => {
  const initializeAdmin = () => {
    const app=document.querySelector('[data-admin-app]');
    if(!app||app.dataset.adminInitialized==='true')return;
    app.dataset.adminInitialized='true';
(() => {
  if (!document.querySelector('[data-admin-app]')) return;
  const topbar=document.querySelector('.admin-topbar');
  if(topbar){const update=()=>topbar.classList.toggle('scrolled',window.scrollY>10);update();window.addEventListener('scroll',update,{passive:true});}
})();

/* Frontend-only adapter. Replace mock bodies with authenticated PHP requests.
 * Contract names are integration targets, not verified PostgreSQL signatures.
 * Real roles, cash shifts, housekeeping transitions and notifications are server-authoritative.
 */
(() => {
  'use strict';
  if(!document.querySelector('[data-dashboard]'))return;
  const dateParts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const today=['year','month','day'].map(type=>dateParts.find(part=>part.type===type).value).join('-');
  const shiftDate=(key,days)=>{const d=new Date(`${key}T12:00:00Z`);d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);};
  const rooms=[
    ['101','Standard Deluxe','Available','','Awaiting pending booking review'],['102','Standard Room','Available','','Confirmed arrival expected today'],
    ['103','Standard Deluxe','Occupied','Camille Mendoza','CE-1023'],['104','Standard Room','Occupied','Rafael Cruz','Early checkout requested'],
    ['108','Garden Suite','Available','','Ready for next stay'],['201','Standard Room','Available','','Ready for next stay'],
    ['202','Standard Room','For Cleaning','','Turnover pending'],['203','Standard Room','Available','','Ready for next stay']
  ].map(([number,type,status,guest,note])=>({number,type,status,guest,note,start:`${today}T14:00:00+08:00`,end:`${shiftDate(today,1)}T12:00:00+08:00`}));
  const categories=[['new-bookings','New Bookings'],['arrivals','Arrivals'],['departures','Departures'],['pending-payments','Pending Payments'],['early-checkout','Early Checkout'],['housekeeping','Housekeeping'],['low-stock','Low Stock']];
  const names=['Isabel Santos','Miguel Reyes','Camille Mendoza','Rafael Cruz','Sofia Garcia','Daniel Lim','Andrea Ramos','Lucas Tan'];
  const events=[];
  for(let offset=-45;offset<=90;offset++){
    const key=shiftDate(today,offset),full=offset===3||offset===12;
    const count=full?8:offset===0?4:Math.abs(offset*7+3)%5;
    for(let i=0;i<count;i++){
      const rm=rooms[(i+(offset===0?0:Math.abs(offset)))%8],status=offset===0?['Pending','Confirmed','Occupied','Occupied'][i]:i%4===0?'Pending':'Confirmed';
      events.push({event_id:`EV-${key}-${i}`,reservation_id:offset===0?`CE-${1021+i}`:`CAL-${key.replaceAll('-','')}-${rm.number}`,guest_name:names[(i+Math.abs(offset))%names.length],room_number:rm.number,status,start:`${key}T14:00:00+08:00`,end:`${shiftDate(key,1)}T12:00:00+08:00`,date:key});
    }
  }
  events.push({event_id:'CLEAN-202',reservation_id:null,guest_name:'Room turnover',room_number:'202',status:'For Cleaning',start:`${today}T12:00:00+08:00`,end:`${today}T14:00:00+08:00`,date:today});
  rooms.find(r=>r.number==='103').start=`${shiftDate(today,-1)}T14:00:00+08:00`;rooms.find(r=>r.number==='103').end=`${today}T12:00:00+08:00`;
  const departure=events.find(e=>e.date===today&&e.room_number==='103');departure.start=rooms.find(r=>r.number==='103').start;departure.end=rooms.find(r=>r.number==='103').end;
  const notificationSeeds=[
    ['new-bookings','New online booking from Isabel Santos','101','CE-1021',5],['arrivals','Miguel Reyes is expected to arrive today','102','CE-1022',18],
    ['departures','Camille Mendoza is scheduled to check out today','103','CE-1023',24],['pending-payments','QRPh proof awaits verification for CE-1021','101','CE-1021',31],
    ['early-checkout','Rafael Cruz requested early checkout','104','CE-1024',38],['housekeeping','Room 202 needs cleaning before the next arrival','202',null,46],
    ['low-stock','Toiletries: 12 on hand, below reorder level 20',null,null,52],['new-bookings','New walk-in reservation received at the front desk','108',null,64],
    ['pending-payments','Cash balance remains due at check-in','201','CE-1027',75]
  ];
  const notifications=notificationSeeds.map(([category,message,room_number,reservation_id,minutes],i)=>({notification_id:`NOTE-${i+1}`,category,message,room_number,reservation_id,created_at:new Date(Date.now()-minutes*60000).toISOString(),read:false,deleted:false}));
  const cashEntries=[{type:'opening',amount:5000},{type:'cash_payment',amount:6450},{type:'expense',amount:-850}];
  const series={
    daily:{labels:['8 AM','10 AM','Noon','2 PM','4 PM','6 PM','Now'],occupancy:[25,37.5,50,37.5,50,37.5,25],revenue:[900,1250,1800,2400,1650,1850,2600],bookings:[['Standard Deluxe',6],['Standard Room',4],['Garden Suite',2]],average_stay:1.8,previous_stay:1.6},
    weekly:{labels:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],occupancy:[37.5,50,50,62.5,75,87.5,62.5],revenue:[8250,10900,11500,13600,14900,17200,14300],bookings:[['Standard Room',22],['Standard Deluxe',18],['Garden Suite',7]],average_stay:2.1,previous_stay:1.9},
    monthly:{labels:['Week 1','Week 2','Week 3','Week 4'],occupancy:[50,62.5,75,62.5],revenue:[75500,84250,94600,88950],bookings:[['Standard Deluxe',78],['Standard Room',65],['Garden Suite',28]],average_stay:2.4,previous_stay:2.2}
  };
  const service={
    today,shiftDate,role:'staff',rooms,categories,events,cashEntries,housekeeping_logs:[],
    contracts:{getSummary:'fn_get_dashboard_summary',getAnalytics:['fn_get_occupancy_by_day','fn_get_daily_revenue','fn_get_room_performance'],getRooms:'fn_get_rooms',getCalendar:'fn_get_reservations',getDrawerBalance:'fn_get_cash_drawer_balance',getNotifications:'fn_get_notifications',markNotificationRead:'sp_mark_notification_read',deleteNotification:'sp_delete_notification',markRoomCleaned:'sp_update_room_status'},
    getDrawerBalance(){return {balance:cashEntries.reduce((sum,e)=>sum+e.amount,0),shift_open:true};},
    getShortcuts(){return [{key:'cash',label:'Cash Drawer & Balance',description:'Your open shift',href:'dashboard.php?tab=cash-audit#cash-drawer'},{key:'expenses',label:'Expense Records',description:'Review and submit expenses',href:'dashboard.php?tab=cash-audit#expense-submission'},{key:'inventory',label:'Inventory Records',description:'Stock receipts and issued items',href:'dashboard.php?tab=inventory#stock-records'}];},
    getRooms(){return rooms;},
    getAnalytics(period='daily'){
      const s=series[period];if(!s)throw Error('Unknown analytics timeframe.');
      const total=s.revenue.reduce((a,b)=>a+b,0),room_revenue=Math.round(total*.83),addon_revenue=Math.round(total*.10),extension_revenue=total-room_revenue-addon_revenue;
      const occupied=period==='daily'?rooms.filter(r=>r.status==='Occupied').length:s.occupancy.reduce((a,b)=>a+b,0)/s.occupancy.length/100*8;
      const occupancy=occupied/8*100,bookings=[...s.bookings].sort((a,b)=>b[1]-a[1]),booking_count=bookings.reduce((sum,b)=>sum+b[1],0);
      return {...s,period,occupancy_rate:occupancy,occupied_rooms:occupied,total_revenue:total,breakdown:[{label:'Room Revenue',amount:room_revenue,color:'#1B3B2B'},{label:'Add-Ons',amount:addon_revenue,color:'#5C836B'},{label:'Extensions',amount:extension_revenue,color:'#C8A96E'}],most_booked:{type:bookings[0][0],count:bookings[0][1],share:bookings[0][1]/booking_count*100},booking_count};
    },
    getSummary(period){return this.getAnalytics(period);},
    getCalendar({date_from,date_to}){if(date_from>date_to)throw Error('Invalid date range.');return events.filter(e=>e.date>=date_from&&e.date<=date_to);},
    getNotifications({category='all'}={}){return notifications.filter(n=>!n.deleted&&(category==='all'||n.category===category)).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));},
    markNotificationRead(id){const n=notifications.find(n=>n.notification_id===id&&!n.deleted);if(!n)throw Error('Notification not found.');n.read=true;return n;},
    deleteNotification(id){const n=notifications.find(n=>n.notification_id===id&&!n.deleted);if(!n)throw Error('Notification not found.');n.deleted=true;},
    markRoomCleaned(number){const r=rooms.find(r=>r.number===number);if(!r||r.status!=='For Cleaning')throw Error('Only rooms marked For Cleaning can be marked cleaned.');r.status='Available';r.guest='';r.note='Cleaned and ready for next stay';this.housekeeping_logs.push({room_number:number,staff_name:'Front Desk Staff',at:new Date().toISOString(),action:'Marked Cleaned'});events.filter(e=>e.room_number===number&&e.status==='For Cleaning'&&e.date===today).forEach(e=>{e.status='Available';e.guest_name='Cleaned and ready';});notifications.filter(n=>n.room_number===number&&n.category==='housekeeping').forEach(n=>{n.read=true;n.message=`Room ${number} cleaned and ready for the next arrival`;});return r;}
  };
  window.DashboardService=service;
})();

(() => {
  'use strict';
  const root=document.querySelector('[data-dashboard]');if(!root)return;
  const S=window.DashboardService,$=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const peso=v=>new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP',maximumFractionDigits:0}).format(v);
  const fmt=(key,options={})=>new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',month:'short',day:'numeric',year:'numeric',...options}).format(new Date(key.length===10?`${key}T12:00:00Z`:key));
  const slug=value=>value.toLowerCase().replaceAll(' ','-');
  const badge=status=>`<span class="dash-status ${slug(status)}">${esc(status)}</span>`;
  let period='daily',calendarView='monthly',anchor=S.today,selectedDate=S.today,category='all';
  const announce=message=>{const notice=$('#dash-notice');if(notice)notice.textContent=message;};
  function bookingLink(event,action=''){
    const params=new URLSearchParams();if(event.reservation_id)params.set('reservation_id',event.reservation_id);if(event.room_number)params.set('room_number',event.room_number);if(action)params.set('action',action);
    return `reservations-billing.php?${params}`;
  }
  function shortcuts(){const drawer=S.getDrawerBalance();if($('#dash-shortcuts'))$('#dash-shortcuts').innerHTML=S.getShortcuts().map(s=>`<a class="bento-card dash-shortcut" href="${s.href}"><span class="admin-card-kicker">${s.key==='cash'?'CASH OPERATIONS':s.key==='expenses'?'PROPERTY EXPENSES':'STOCK & SUPPLIES'}</span><strong>${s.label}<span aria-hidden="true">&rarr;</span></strong><small>${s.key==='cash'?`${peso(drawer.balance)} drawer balance / ${drawer.shift_open?'Open shift':'Closed shift'}`:s.description}</small></a>`).join('');}
  function roomBoard(){
    if($('#dash-rooms'))$('#dash-rooms').innerHTML=S.getRooms().map(r=>`<article class="bento-card bento-room status-${slug(r.status)}"><div class="bento-room-heading"><h3>Room ${r.number}</h3><p>${esc(r.type)}</p></div><div class="bento-room-center"><strong>${esc(r.guest||(r.status==='For Cleaning'?'Turnover needed':r.number==='101'?'Pending review':r.number==='102'?'Expected arrival':'Ready for guests'))}</strong></div><div class="bento-room-footer">${badge(r.status)}<p>${esc(r.guest?`${fmt(r.start,{hour:'numeric',minute:'2-digit'})} to ${fmt(r.end,{hour:'numeric',minute:'2-digit'})}`:r.note)}</p><a class="admin-text-link" href="${bookingLink({room_number:r.number})}">View reservations &rarr;</a></div></article>`).join('');
  }
  function analytics(){
    const a=S.getAnalytics(period),title=period[0].toUpperCase()+period.slice(1),stayDelta=a.average_stay-a.previous_stay;
    if($('#dash-kpis'))$('#dash-kpis').innerHTML=[['Occupancy Rate',`${a.occupancy_rate.toFixed(1).replace('.0','')}%`,`${a.occupied_rooms.toFixed(1).replace('.0','')} / 8 rooms${period==='daily'?' occupied':' on average'}`],['Total Revenue',peso(a.total_revenue),`${title} verified revenue`],['Most Booked Room Type',a.most_booked.type,`${a.most_booked.count} bookings / ${a.most_booked.share.toFixed(0)}% share`],['Average Stay',`${a.average_stay.toFixed(1)} nights`,`${stayDelta>=0?'+':''}${stayDelta.toFixed(1)} nights vs previous ${period==='daily'?'day':period==='weekly'?'week':'month'}`]].map(([label,value,caption],i)=>`<article class="bento-card bento-kpi dash-kpi"><div><h2>${label}<span>${title}</span></h2><strong class="${i===2?'dash-kpi-type':''}">${esc(value)}</strong><p>${esc(caption)}</p></div></article>`).join('');
    if($('#dash-trend-caption'))$('#dash-trend-caption').textContent=`${title} view`;
    if($('#dash-breakdown'))$('#dash-breakdown').innerHTML=`<div class="analytics-panel-heading"><h3>Revenue breakdown</h3><span>${title}</span></div><strong class="analytics-revenue-total">${peso(a.total_revenue)}</strong><div class="dash-revenue-split" role="img" aria-label="${a.breakdown.map(b=>`${b.label} ${peso(b.amount)}`).join('; ')}">${a.breakdown.map(b=>`<span style="width:${b.amount/a.total_revenue*100}%;background:${b.color}"></span>`).join('')}</div>${a.breakdown.map(b=>`<div class="dash-revenue-row"><span>${b.label}</span><strong>${peso(b.amount)}</strong><small>${(b.amount/a.total_revenue*100).toFixed(1)}%</small></div>`).join('')}<div class="dash-performance"><div><span>Most Booked Room Type</span><strong>${esc(a.most_booked.type)}</strong><small>${a.most_booked.count} of ${a.booking_count} bookings</small></div><div><span>Average Stay</span><strong>${a.average_stay.toFixed(1)} nights</strong><small>${Math.round(a.average_stay*24)} hours on average</small></div></div>`;
    drawChart(a);
  }
  function spline(points){
    let path=`M ${points[0][0]},${points[0][1]}`;
    for(let i=0;i<points.length-1;i++){const p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];path+=` C ${p1[0]+(p2[0]-p0[0])/6},${p1[1]+(p2[1]-p0[1])/6} ${p2[0]-(p3[0]-p1[0])/6},${p2[1]-(p3[1]-p1[1])/6} ${p2[0]},${p2[1]}`;}
    return path;
  }
  function drawChart(a){
    if(!$('#dash-chart'))return;
    const w=650,h=270,left=42,right=58,top=24,bottom=34,pw=w-left-right,ph=h-top-bottom,maxRevenue=Math.ceil(Math.max(...a.revenue)/1000)*1000;
    const x=i=>left+pw*(i+.5)/a.labels.length,y=p=>top+ph*(1-p/100),points=a.occupancy.map((p,i)=>[x(i),y(p)]),line=spline(points),baseline=top+ph;
    $('#dash-chart').innerHTML=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="dash-chart-title dash-chart-desc"><title id="dash-chart-title">${esc(period)} occupancy and revenue</title><desc id="dash-chart-desc">Green spline: occupancy on the left percentage axis. Sage bars: revenue on the right peso axis. Focus a column for exact values.</desc><defs><linearGradient id="dash-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#84A98C" stop-opacity=".25"/><stop offset="100%" stop-color="#84A98C" stop-opacity="0"/></linearGradient></defs>${[0,25,50,75,100].map(p=>`<line x1="${left}" y1="${y(p)}" x2="${w-right}" y2="${y(p)}" stroke="#1B3B2B" stroke-opacity=".07"/><text x="${left-8}" y="${y(p)+3}" text-anchor="end">${p}%</text><text x="${w-right+8}" y="${y(p)+3}">${peso(maxRevenue*p/100)}</text>`).join('')}<path d="${line} L ${points.at(-1)[0]},${baseline} L ${points[0][0]},${baseline} Z" fill="url(#dash-area)"/>${a.revenue.map((r,i)=>`<rect x="${x(i)-7}" y="${baseline-r/maxRevenue*ph}" width="14" height="${r/maxRevenue*ph}" rx="3" fill="#5C836B" fill-opacity=".45"/>`).join('')}<path d="${line}" fill="none" stroke="#1B3B2B" stroke-width="2.5"/>${a.labels.map((label,i)=>`<g data-chart-point="${i}" tabindex="0" role="button" aria-label="${esc(label)}: ${a.occupancy[i]}% occupancy, ${peso(a.revenue[i])} revenue"><rect x="${left+pw*i/a.labels.length}" y="${top}" width="${pw/a.labels.length}" height="${ph}" fill="transparent"/><circle cx="${x(i)}" cy="${y(a.occupancy[i])}" r="4" fill="#F7F8F5" stroke="#1B3B2B" stroke-width="2"/><text x="${x(i)}" y="${h-10}" text-anchor="middle">${esc(label)}</text></g>`).join('')}</svg><div id="dash-chart-tooltip" class="dash-chart-tooltip" role="status" hidden></div>`;
    const show=i=>{const tooltip=$('#dash-chart-tooltip');tooltip.hidden=false;tooltip.innerHTML=`<strong>${esc(a.labels[i])}</strong><span>${a.occupancy[i]}% occupancy</span><span>${peso(a.revenue[i])} revenue</span>`;tooltip.style.left=`${Math.min(70,Math.max(0,(i+.5)/a.labels.length*100-12))}%`;};
    all('[data-chart-point]').forEach(g=>{const i=Number(g.dataset.chartPoint);g.addEventListener('mouseenter',()=>show(i));g.addEventListener('focus',()=>show(i));g.addEventListener('click',()=>show(i));g.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();show(i);}});g.addEventListener('mouseleave',()=>{$('#dash-chart-tooltip').hidden=true;});g.addEventListener('blur',()=>{$('#dash-chart-tooltip').hidden=true;});});
  }
  function calendarBounds(){
    const date=new Date(`${anchor}T12:00:00Z`);
    if(calendarView==='weekly'){const start=S.shiftDate(anchor,-date.getUTCDay());return {start,end:S.shiftDate(start,6)};}
    const first=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),1,12)),start=S.shiftDate(first.toISOString().slice(0,10),-first.getUTCDay());
    return {start,end:S.shiftDate(start,41)};
  }
  function renderCalendar(){
    if(!$('#dash-calendar'))return;
    const {start,end}=calendarBounds(),data=S.getCalendar({date_from:start,date_to:end}),days=calendarView==='weekly'?7:42;
    if($('#dash-calendar-range'))$('#dash-calendar-range').textContent=calendarView==='weekly'?`${fmt(start)} to ${fmt(end)}`:fmt(anchor,{month:'long',day:undefined});
    $('#dash-calendar').classList.toggle('is-weekly',calendarView==='weekly');
    $('#dash-calendar').innerHTML=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(label=>`<div class="dash-weekday">${label}</div>`).join('')+Array.from({length:days},(_,i)=>{
      const key=S.shiftDate(start,i),dayEvents=data.filter(e=>e.date===key),booked=new Set(dayEvents.filter(e=>['Confirmed','Pending','Occupied'].includes(e.status)).map(e=>e.room_number)).size,visible=calendarView==='weekly'?dayEvents:dayEvents.slice(0,2);
      return `<div data-calendar-date="${key}" class="dash-calendar-day ${key===selectedDate?'is-selected':''} ${key.slice(0,7)!==anchor.slice(0,7)&&calendarView==='monthly'?'is-other-month':''} ${key===S.today?'is-today':''}"><button type="button" class="dash-day-number" data-calendar-date="${key}" ${key===S.today?'aria-current="date"':''} aria-label="${fmt(key)}: ${dayEvents.length} events${booked===8?', Fully Booked':''}" aria-pressed="${key===selectedDate}">${Number(key.slice(-2))}</button>${booked===8?'<span class="dash-fully-booked">Fully Booked</span>':''}<div class="dash-day-events">${visible.map(e=>`<button type="button" class="dash-calendar-pill ${slug(e.status)}" data-calendar-date="${key}" data-calendar-event="${esc(e.event_id)}" aria-label="Room ${e.room_number}, ${esc(e.guest_name)}, ${e.status}">${e.room_number} ${e.status}</button>`).join('')}${dayEvents.length>visible.length?`<button type="button" class="dash-more" data-calendar-date="${key}">+${dayEvents.length-visible.length} more</button>`:''}</div></div>`;
    }).join('');
    calendarDetails();
  }
  function calendarDetails(focusEvent){
    if(!$('#dash-calendar-details'))return;
    const data=S.getCalendar({date_from:selectedDate,date_to:selectedDate});
    $('#dash-calendar-details').innerHTML=`<div class="dash-day-heading"><div><p class="admin-card-kicker">SELECTED DAY</p><h3 id="dash-day-title">${fmt(selectedDate,{weekday:'long'})}</h3></div><span>${data.length} property events</span></div>${data.length?data.map(e=>`<article class="dash-detail-row ${focusEvent===e.event_id?'is-focused':''}" id="detail-${esc(e.event_id)}"><div><strong>${esc(e.guest_name)}</strong><small>Room ${e.room_number}${e.reservation_id?' / '+esc(e.reservation_id):''}</small><small>${fmt(e.start,{hour:'numeric',minute:'2-digit'})} to ${fmt(e.end,{hour:'numeric',minute:'2-digit'})}</small></div>${badge(e.status)}<div class="dash-detail-actions">${e.status==='For Cleaning'&&selectedDate===S.today?`<button type="button" class="dash-button" data-mark-cleaned="${e.room_number}">Mark Cleaned</button>`:e.status==='Pending'?`<a class="dash-button" href="${bookingLink(e,'verify')}">Review Pending</a>`:e.status==='Confirmed'?`<a class="dash-button" href="${bookingLink(e,'checkin')}">Check-In</a>`:''}<a class="dash-button secondary" href="${bookingLink(e)}">Open in Reservations</a></div></article>`).join(''):'<p class="dash-empty">No reservations or turnover events on this date.</p>'}`;
  }
  function alertLink(n){if(n.category==='low-stock')return {href:'dashboard.php?tab=inventory#stock-records',label:'View Stock'};if(n.category==='housekeeping')return {href:'#dash-calendar-details',label:'Review Turnover'};return {href:bookingLink(n,n.category==='new-bookings'||n.category==='pending-payments'?'verify':n.category==='arrivals'?'checkin':n.category==='early-checkout'||n.category==='departures'?'inspection':''),label:n.category==='arrivals'?'Process Check-In':n.category==='early-checkout'?'Review Checkout':n.category==='pending-payments'?'Review Payment':'Open Reservation'};}
  function alerts(){
    if($('#dash-alert-filters'))$('#dash-alert-filters').innerHTML=[['all','All'],...S.categories].map(([key,label])=>`<button type="button" class="${key===category?'is-active':''}" data-alert-category="${key}" aria-pressed="${key===category}">${label}</button>`).join('');
    const items=S.getNotifications({category}),unread=S.getNotifications().filter(n=>!n.read).length;
    if($('#dash-unread'))$('#dash-unread').textContent=`${unread} unread`;
    if($('#dash-alerts'))$('#dash-alerts').innerHTML=items.map(n=>{const link=alertLink(n);return `<article class="dash-alert ${n.read?'is-read':'is-unread'}" data-notification-id="${n.notification_id}"><div class="dash-alert-copy"><span class="dash-category">${esc(S.categories.find(c=>c[0]===n.category)[1])}</span><strong>${esc(n.message)}</strong><time datetime="${n.created_at}">${fmt(n.created_at,{hour:'numeric',minute:'2-digit'})}</time></div><a class="admin-text-link" href="${link.href}" ${n.category==='housekeeping'?'data-review-turnover':''}>${link.label} &rarr;</a><div class="dash-alert-controls"><button type="button" data-mark-read="${n.notification_id}" ${n.read?'disabled':''}>${n.read?'Read':'Mark Read'}</button><button type="button" data-dismiss="${n.notification_id}" aria-label="Dismiss ${esc(n.message)}">Dismiss</button></div></article>`;}).join('')||'<p class="dash-empty">No alerts in this category.</p>';
  }
  root.addEventListener('click',async e=>{
    try{
      const p=e.target.closest('[data-dash-period]');if(p){period=p.dataset.dashPeriod;all('[data-dash-period]').forEach(b=>{b.classList.toggle('is-active',b===p);b.setAttribute('aria-pressed',String(b===p));});analytics();return;}
      const view=e.target.closest('[data-calendar-view]');if(view){calendarView=view.dataset.calendarView;anchor=selectedDate;all('[data-calendar-view]').forEach(b=>{b.classList.toggle('is-active',b===view);b.setAttribute('aria-pressed',String(b===view));});renderCalendar();return;}
      const nav=e.target.closest('[data-calendar-nav]');if(nav){if(nav.dataset.calendarNav==='today'){anchor=S.today;selectedDate=S.today;}else if(calendarView==='weekly')anchor=S.shiftDate(anchor,nav.dataset.calendarNav==='next'?7:-7);else{const date=new Date(`${anchor}T12:00:00Z`);date.setUTCDate(1);date.setUTCMonth(date.getUTCMonth()+(nav.dataset.calendarNav==='next'?1:-1));anchor=date.toISOString().slice(0,10);}if(nav.dataset.calendarNav!=='today')selectedDate=anchor;renderCalendar();return;}
      const date=e.target.closest('[data-calendar-date]');if(date){selectedDate=date.dataset.calendarDate;renderCalendar();calendarDetails(date.dataset.calendarEvent);$('#dash-calendar-details')?.focus({preventScroll:true});return;}
      const clean=e.target.closest('[data-mark-cleaned]');if(clean){await S.markRoomCleaned(clean.dataset.markCleaned);roomBoard();renderCalendar();alerts();announce(`Room ${clean.dataset.markCleaned} marked cleaned. Readiness and operational log updated.`);return;}
      const filter=e.target.closest('[data-alert-category]');if(filter){category=filter.dataset.alertCategory;alerts();return;}
      const read=e.target.closest('[data-mark-read]');if(read){await S.markNotificationRead(read.dataset.markRead);alerts();return;}
      const dismiss=e.target.closest('[data-dismiss]');if(dismiss){await S.deleteNotification(dismiss.dataset.dismiss);alerts();return;}
      if(e.target.closest('[data-dash-mark-all]')){await Promise.all(S.getNotifications().filter(n=>!n.read).map(n=>S.markNotificationRead(n.notification_id)));alerts();return;}
      if(e.target.closest('[data-dash-refresh]')){shortcuts();roomBoard();analytics();renderCalendar();alerts();announce('Operational preview refreshed.');return;}
      if(e.target.closest('[data-review-turnover]')){e.preventDefault();anchor=S.today;selectedDate=S.today;renderCalendar();$('#dash-calendar-details')?.focus();}
    }catch(error){announce(error.message);}
  });
  const datePill=$('#dash-date');if(datePill){datePill.textContent=fmt(S.today,{weekday:'short'});datePill.dateTime=S.today;}
  // Render independently: a failure in one widget cannot blank the entire dashboard.
  for(const [name,render] of [['shortcuts',shortcuts],['rooms',roomBoard],['analytics',analytics],['calendar',renderCalendar],['alerts',alerts]]){
    try{render();}catch(error){console.error(`Dashboard ${name}:`,error);announce(`Unable to display ${name}. Refresh the page to retry.`);}
  }
})();

  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initializeAdmin,{once:true});
  else initializeAdmin();
})();
