(() => {
  const status=document.getElementById('dashboard-live-status'),metrics=document.getElementById('dashboard-live-metrics'),rows=document.getElementById('dashboard-live-rows'),rooms=document.getElementById('dashboard-live-rooms');
  const currency=value=>new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP'}).format(Number(value));
  async function load(){status.textContent='Loading property data…';try{
    const response=await fetch('../../../backend/api/dashboard.php');const data=await response.json();if(!response.ok)throw new Error(data.message||'Could not load dashboard.');
    metrics.replaceChildren();[["Occupancy",`${Number(data.occupancy.occupancy_percent).toFixed(1)}%`,`${data.occupancy.occupied_rooms} of ${data.occupancy.sellable_rooms} rooms`],["Verified revenue",currency(data.revenue.total),`${data.revenue.payment_count} payments`]].forEach(([label,value,note])=>{const card=document.createElement('article');card.className='dash-kpi';const title=document.createElement('h2');title.textContent=label;const amount=document.createElement('strong');amount.textContent=value;const detail=document.createElement('p');detail.textContent=note;card.append(title,amount,detail);metrics.append(card);});
    rows.replaceChildren();data.reservations.forEach(item=>{const row=document.createElement('tr');[item.booking_reference,item.guest_name,`Room ${item.room_number}`,new Date(item.scheduled_start).toLocaleString('en-PH',{timeZone:'Asia/Manila'}),item.display_status].forEach(value=>{const cell=document.createElement('td');cell.textContent=value;row.append(cell);});rows.append(row);});
    rooms.replaceChildren();data.rooms.filter(room=>room.is_active).forEach(room=>{const line=document.createElement('p');line.textContent=`Room ${room.room_number} · ${room.type_name} · ${room.status}`;rooms.append(line);});
    status.textContent=`Business date: ${data.revenue.business_date}`;
  }catch(error){status.textContent=error.message||'Could not load dashboard.';}}
  document.getElementById('dashboard-live-refresh').addEventListener('click',load);load();
})();
