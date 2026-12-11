/* GuestsService: frontend-only adapter. Routine names are backend integration
 * targets, not verified PostgreSQL signatures. Enforce permissions and validation
 * in PHP/database transactions. Archive preserves every related record intact.
 */
(() => {
  'use strict';
  const now=Date.now(),DAY=86400000,ago=days=>new Date(now-days*DAY).toISOString(),future=days=>new Date(now+days*DAY).toISOString();
  const money=n=>Math.round((n+Number.EPSILON)*100)/100;
  const names=['Isabel Santos','Miguel Reyes','Camille Mendoza','Rafael Cruz','Sofia Garcia','Daniel Lim','Andrea Ramos','Lucas Tan','Elena Flores','Marco Torres','Bianca Navarro','Gabriel Aquino','Julia Bautista','Paolo Rivera','Nina Villanueva','Luis Castillo','Clara Dizon','Enzo Mercado','Maya Fernandez','Noah Santiago','Arielle Domingo','Tomas Salazar'];
  const locations=[['Sto. Tomas','Batangas'],['Tanauan','Batangas'],['Calamba','Laguna'],['Lipa','Batangas'],['Los Banos','Laguna'],['San Pablo','Laguna']];
  const guests=names.map((name,i)=>{const [first_name,...last]=name.split(' '),[municipality,province]=locations[i%locations.length];return {guest_id:`GST-${String(i+1).padStart(4,'0')}`,first_name,last_name:last.join(' '),phone:`09${String(171234000+i)}`,email:name.toLowerCase().replaceAll(' ','.')+'@example.com',address_line:`${12+i} Mabini Street`,municipality,province,identification_type:i%3===0?'Passport':'PhilSys National ID',identification_reference:`ID-DEMO-${1001+i}`,is_id_verified:i%3!==1,is_flagged:[2,5,9,14,19].includes(i),flag_reason:[2,5,9,14,19].includes(i)?'Follow up on a documented previous-stay discrepancy before the next arrival.':'',is_archived:i>=18,archive_metadata:i>=18?{archived_at:ago(1),archived_by:'Front Desk Staff',last_checkout_at:ago(8+i%3),reason:'Manual archive after the required post-checkout interval.'}:null};});
  const bookings=[];
  function folio(index,{lost=false,settled=true}={}){
    const items=[{code:'ROOM',description:'Room package',amount:1450+(index%3)*200}];if(lost)items.push({code:'LOST_KEY',description:'Missing room key',amount:500});
    const subtotal=items.reduce((sum,i)=>sum+i.amount,0),discount=index%4===0?money(subtotal*.1):0,receipt_fee=index%3===0?money((subtotal-discount)*.035):0,total=money(subtotal-discount+receipt_fee),total_paid=settled?total:0;
    return {folio_id:`FOL-${2000+index}`,folio_items:items,subtotal,discount,receipt_fee,total,total_paid,remaining_balance:money(total-total_paid),receipt_number:settled?`CE-R-DEMO-${2000+index}`:null,receipt_issued_at:settled?ago(7+index%5):null};
  }
  let bookingSerial=3000;
  guests.forEach((g,i)=>{
    const room=['101','102','103','104','108','201','202','203'][i%8],type=['101','103'].includes(room)?'Standard Deluxe':room==='108'?'Garden Suite':'Standard Room';
    const lastDays=g.is_archived?8+i%3:i%8===4?1:i%8===5?2.5:4+i%3;
    for(let n=0;n<2;n++){
      const end=ago(lastDays+(n===0?5:0)),index=i*3+n,f=folio(index,{lost:(i%4===0&&n===1)||(i===5&&n===1)});f.receipt_issued_at=end;
      bookings.push({reservation_id:`CE-${++bookingSerial}`,guest_id:g.guest_id,room_number:room,room_type:type,source:n===0?'Online':'Walk-In',status:'Completed',start:new Date(new Date(end).getTime()-2*DAY).toISOString(),end,actual_checkout_at:end,folio:f,inspection:{inspection_at:end,staff_inspector:n===0?'Front Desk \u2014 Maria':'Housekeeping \u2014 Ana'}});
    }
    if(!g.is_archived&&i%8<4){
      const status=['Checked-In','Confirmed','Pending','To Be Reviewed'][i%8],active=['Checked-In','To Be Reviewed'].includes(status);
      bookings.push({reservation_id:`CE-${++bookingSerial}`,guest_id:g.guest_id,room_number:room,room_type:type,source:i%2?'Walk-In':'Online',status,start:active?ago(1):future(2),end:future(active?1:3),actual_checkout_at:null,folio:folio(i*3+2,{lost:status==='To Be Reviewed',settled:false}),inspection:status==='To Be Reviewed'?{inspection_at:ago(.01),staff_inspector:'Front Desk Staff'}:null});
    }
    if(g.is_archived)g.archive_metadata.last_checkout_at=bookings.filter(b=>b.guest_id===g.guest_id&&b.status==='Completed').sort((a,b)=>new Date(b.end)-new Date(a.end))[0].end;
  });
  const audit=guests.flatMap(g=>g.is_flagged?[{audit_id:`FLAG-SEED-${g.guest_id}`,guest_id:g.guest_id,kind:'flag',is_flagged:true,flag_reason:g.flag_reason,previous_reason:'',clearance_note:'',staff_name:'Front Desk Staff',at:ago(3)}]:[]);
  const activeStatuses=['Pending','Confirmed','Checked-In','To Be Reviewed'],idTypes=['PhilSys National ID',"Driver's License",'Passport','UMID',"Voter's ID"];
  const currentStaff={staff_name:'Front Desk Staff',permissions:['update_user_profile','set_guest_flag','archive_guest']};
  const clone=value=>structuredClone(value),get=id=>guests.find(g=>g.guest_id===id)||fail('Guest not found.');
  function fail(message){throw new Error(message);}
  function authorize(permission){if(!currentStaff.permissions.includes(permission))fail('Your staff account is not authorized for this action.');}
  const history=id=>bookings.filter(b=>b.guest_id===id).sort((a,b)=>new Date(b.start)-new Date(a.start));
  function eligibility(g,at=Date.now()){
    if(g.is_archived)return {eligible:false,label:'Archived',reason:'This guest is already archived.'};
    const stays=history(g.guest_id),active=stays.filter(b=>['Checked-In','To Be Reviewed'].includes(b.status)),upcoming=stays.filter(b=>['Pending','Confirmed'].includes(b.status));
    const completed=stays.filter(b=>b.status==='Completed'&&b.actual_checkout_at).sort((a,b)=>new Date(b.actual_checkout_at)-new Date(a.actual_checkout_at)),last_checkout_at=completed[0]?.actual_checkout_at||null,elapsed=last_checkout_at?at-new Date(last_checkout_at).getTime():null,blockers=[];
    if(active.length)blockers.push(`${active.length} active reservation(s): ${active.map(b=>b.reservation_id+' ('+b.status+')').join(', ')}.`);
    if(upcoming.length)blockers.push(`${upcoming.length} upcoming or pending reservation(s): ${upcoming.map(b=>b.reservation_id+' ('+b.status+')').join(', ')}.`);
    if(!last_checkout_at)blockers.push('No completed checkout is recorded; the two-day post-checkout interval cannot be verified.');
    else if(elapsed<2*DAY)blockers.push(`Two full days have not passed since the last checkout. Eligible after ${new Date(new Date(last_checkout_at).getTime()+2*DAY).toISOString()}.`);
    return {eligible:blockers.length===0,label:active.length?'Active Stay':upcoming.length?'Upcoming Stay':!last_checkout_at?'No Checkout Recorded':elapsed<2*DAY?'< 2 Days Post-Checkout':'Eligible',reason:blockers.join(' ')||'No active or upcoming stays. At least two full days have passed since the last checkout.',blockers,last_checkout_at,elapsed_days:elapsed===null?null:Math.floor(elapsed/DAY),eligible_at:last_checkout_at?new Date(new Date(last_checkout_at).getTime()+2*DAY).toISOString():null};
  }
  function lostKeys(id){return history(id).flatMap(b=>b.folio.folio_items.filter(i=>i.code==='LOST_KEY').map((item,index)=>({charge_id:`${b.folio.folio_id}-KEY-${index}`,reservation_id:b.reservation_id,room_number:b.room_number,amount:item.amount,inspection_at:b.inspection?.inspection_at||b.actual_checkout_at,staff_inspector:b.inspection?.staff_inspector||'Not recorded',settled:b.folio.remaining_balance===0})));}
  function decorate(g){const stays=history(g.guest_id),last=stays.filter(b=>b.status==='Completed'&&b.actual_checkout_at).sort((a,b)=>new Date(b.actual_checkout_at)-new Date(a.actual_checkout_at))[0];return {...clone(g),full_name:`${g.first_name} ${g.last_name}`,total_bookings:stays.length,last_checkout_at:last?.actual_checkout_at||null,lost_key_total:lostKeys(g.guest_id).reduce((sum,item)=>sum+item.amount,0),archive_eligibility:eligibility(g)};}
  let serial=100;
  const service={
    contracts:{getGuests:'fn_get_guests',getGuestHistory:'fn_get_guest_history',updateUserProfile:'sp_update_user_profile',setGuestFlag:'sp_set_guest_flag',archiveGuest:'sp_archive_guest'},currentStaff,id_types:idTypes,activeStatuses,
    getSummary(){return {active_guests:guests.filter(g=>!g.is_archived).length,archived_guests:guests.filter(g=>g.is_archived).length,caution_flagged:guests.filter(g=>g.is_flagged).length,eligible_for_archive:guests.filter(g=>eligibility(g).eligible).length,lost_key_total:guests.reduce((sum,g)=>sum+lostKeys(g.guest_id).reduce((a,c)=>a+c.amount,0),0)};},
    getGuests({archive_status='active',flagged_only=false,search='',page=1,page_size=10}={}){
      if(!['active','archived'].includes(archive_status))fail('Choose Active or Archived Guests.');
      const query=String(search).trim().toLowerCase(),size=[10,15].includes(Number(page_size))?Number(page_size):10,matches=guests.filter(g=>g.is_archived===(archive_status==='archived')&&(!flagged_only||g.is_flagged)&&(!query||`${g.first_name} ${g.last_name} ${g.phone} ${g.email} ${g.municipality}`.toLowerCase().includes(query))),pages=Math.max(1,Math.ceil(matches.length/size)),current=Math.min(pages,Math.max(1,Math.trunc(Number(page))||1));
      return {items:matches.slice((current-1)*size,current*size).map(decorate),total:matches.length,page:current,page_size:size,total_pages:pages};
    },
    getGuest(id){return decorate(get(id));},getGuestHistory(id){get(id);return clone(history(id));},getLostKeyCharges(id){get(id);return clone(lostKeys(id));},getAuditNotes(id){get(id);return clone(audit.filter(a=>a.guest_id===id).sort((a,b)=>new Date(b.at)-new Date(a.at)));},getArchiveEligibility(id){return clone(eligibility(get(id)));},
    updateUserProfile(id,p){
      authorize('update_user_profile');const g=get(id);if(g.is_archived)fail('Archived guest records are read-only.');
      const values={};for(const key of ['first_name','last_name','phone','email','address_line','municipality','province','identification_type','identification_reference']){if(typeof p[key]!=='string')fail('Complete the profile fields.');values[key]=p[key].trim();}
      if(!values.first_name||!values.last_name||values.first_name.length>100||values.last_name.length>100)fail('First and last names are required, up to 100 characters each.');
      if(!/^09\d{9}$/.test(values.phone))fail('Use an 11-digit Philippine mobile number starting with 09.');
      if(values.email&&(!/^\S+@\S+\.\S+$/.test(values.email)||values.email.length>150))fail('Enter a valid email address or leave it blank.');
      if(values.address_line.length>200||values.municipality.length>100||values.province.length>100||values.identification_reference.length>100)fail('Profile fields exceed the allowed length.');
      if(values.identification_type&&!idTypes.includes(values.identification_type))fail('Choose a valid government ID type.');
      if(typeof p.is_id_verified!=='boolean')fail('Provide a valid ID verification setting.');
      if(p.is_id_verified&&(!values.identification_type||!values.identification_reference))fail('Record the government ID type and reference before marking it verified.');
      Object.assign(g,values,{is_id_verified:p.is_id_verified});audit.push({audit_id:`AUD-${++serial}`,guest_id:id,kind:'profile',action:'Guest profile and ID verification updated',staff_name:currentStaff.staff_name,at:new Date().toISOString()});return decorate(g);
    },
    setGuestFlag(id,{is_flagged,flag_reason='',clearance_note=''}){
      authorize('set_guest_flag');const g=get(id);if(g.is_archived)fail('Archived guest records are read-only.');
      if(typeof is_flagged!=='boolean'||typeof flag_reason!=='string'||typeof clearance_note!=='string')fail('Provide a valid caution flag and notes.');
      if(is_flagged&&!flag_reason.trim())fail('A non-empty caution reason is required when setting a flag.');
      if(flag_reason.trim().length>1000||clearance_note.trim().length>1000)fail('Keep flag notes within 1,000 characters.');
      if(!is_flagged&&!g.is_flagged)fail('This guest has no active caution flag.');
      const previous_reason=g.flag_reason;g.is_flagged=is_flagged;g.flag_reason=is_flagged?flag_reason.trim():'';
      audit.push({audit_id:`AUD-${++serial}`,guest_id:id,kind:'flag',is_flagged,flag_reason:g.flag_reason,previous_reason,clearance_note:clearance_note.trim(),staff_name:currentStaff.staff_name,at:new Date().toISOString()});return decorate(g);
    },
    archiveGuest(id){
      authorize('archive_guest');const g=get(id),check=eligibility(g);if(!check.eligible)fail(check.reason);
      const at=new Date().toISOString();g.is_archived=true;g.archive_metadata={archived_at:at,archived_by:currentStaff.staff_name,last_checkout_at:check.last_checkout_at,reason:'Manual archive after two full post-checkout days and no active or upcoming stays.'};
      audit.push({audit_id:`AUD-${++serial}`,guest_id:id,kind:'archive',action:'Guest manually archived',reason:g.archive_metadata.reason,staff_name:currentStaff.staff_name,at});return decorate(g);
    }
  };window.GuestsService=service;
})();
