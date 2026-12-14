(() => {
  const root=document.getElementById('cash-database'),status=document.getElementById('cash-status');
  const openForm=document.getElementById('cash-open-form'),closeForm=document.getElementById('cash-close-form'),expenseForm=document.getElementById('cash-expense-form');
  const shifts=document.getElementById('cash-shifts'),movements=document.getElementById('cash-movements'),auditRows=document.getElementById('cash-audit-rows');
  const endpoint='../../../backend/api/cash.php',money=value=>new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP'}).format(Number(value||0));
  let data=null,extensionCursors=[null],extensionNext=null;
  const reportForm=document.getElementById('cash-payment-report-form'),reportStatus=document.getElementById('cash-payment-report-status');
  async function request(url,options){const response=await fetch(url,options);const result=await response.json();if(!response.ok)throw new Error(result.message||'Cash request failed.');return result;}
  async function send(action,values){const body=values instanceof FormData?values:new FormData();if(!(values instanceof FormData))Object.entries(values||{}).forEach(([key,value])=>body.set(key,value));body.set('action',action);body.set('csrf',root.dataset.csrf);return request(endpoint,{method:'POST',body});}
  function cell(row,value){const td=document.createElement('td');td.textContent=String(value??'—');row.append(td);return td;}
  function button(label,operation){const node=document.createElement('button');node.type='button';node.className=`ca-button${label==='Approve'?' ca-action-positive':label==='Reject'?' ca-action-danger':''}`;node.textContent=label;node.addEventListener('click',async()=>{node.disabled=true;try{await operation();}catch(error){status.textContent=error.message;}finally{node.disabled=false;}});return node;}
  async function execute(action,values){const result=await send(action,values);await load();status.textContent=result.message;}
  function reviewExpense(item,approve){
    return async()=>{
      const reason=approve?'':prompt('Reason for rejection:');if(reason===null||(!approve&&!reason.trim()))return;
      const shift=data.shifts.find(row=>String(row.shift_id)===String(item.shift_id));
      const locked=Boolean(shift?.is_day_locked);
      if(locked&&!data.can_override)throw new Error('This day is locked; a super admin must review the expense with an override.');
      const values={movement_id:item.movement_id,approve:String(approve),reason};
      if(locked){const override=prompt('Reason for overriding the locked day:');if(!override?.trim())return;values.business_date=item.business_date;values.override_reason=override;}
      await execute(locked?'override_review_expense':'review_expense',values);
    };
  }
  async function loadExtensions(reset=false){
    if(reset)extensionCursors=[null];
    const params=new URLSearchParams({action:'hourly_extensions'}),cursor=extensionCursors.at(-1);if(cursor)params.set('before_id',cursor);
    const result=await request(`${endpoint}?${params}`),rows=document.getElementById('cash-extensions');extensionNext=result.next_before_id;rows.replaceChildren();
    result.extensions.forEach(item=>{const row=document.createElement('tr');[new Date(item.recorded_at).toLocaleString('en-PH',{timeZone:'Asia/Manila'}),item.booking_reference,item.guest_name,item.hours,money(item.unit_rate),money(item.amount),money(item.balance)].forEach(value=>cell(row,value));rows.append(row);});
    document.getElementById('cash-extensions-status').textContent=result.extensions.length?`${result.extensions.length} charges on this page`:'No hourly extension charges.';
    document.getElementById('cash-extensions-page').textContent=`Page ${extensionCursors.length}`;
    document.getElementById('cash-extensions-previous').disabled=extensionCursors.length===1;document.getElementById('cash-extensions-next').disabled=!extensionNext;
  }
  async function loadPaymentEvents(){
    reportStatus.textContent='Loading payment activity…';
    const params=new URLSearchParams({action:'payment_events',from:reportForm.elements.from.value,to:reportForm.elements.to.value});
    const result=await request(`${endpoint}?${params}`),rows=document.getElementById('cash-payment-report-rows');rows.replaceChildren();
    result.events.forEach(item=>{const row=document.createElement('tr');[new Date(item.occurred_at).toLocaleString('en-PH',{timeZone:'Asia/Manila'}),item.booking_reference,item.event_type==='payment'?'Confirmed payment':'Completed refund',item.method.toUpperCase(),money(item.amount),item.actor_name,item.reference].forEach(value=>cell(row,value));rows.append(row);});
    document.getElementById('cash-payment-report-totals').textContent=`Confirmed payments: ${money(result.payments_total)} · Completed refunds: ${money(result.refunds_total)} · Net received: ${money(result.net_received)}`;
    reportStatus.textContent=result.events.length?`${result.events.length} entries`:'No confirmed payments or refunds in this date range.';
  }
  async function load(){
    status.textContent='Loading cash records…';
    try{
      data=await request(endpoint);const current=data.my_shift;
      openForm.hidden=Boolean(current);closeForm.hidden=!current;expenseForm.querySelector('[type="submit"]').disabled=!current;
      document.getElementById('cash-current').textContent=current?`Open shift ${current.shift_id} · Opening ${money(current.opening_cash)} · Expected cash ${money(current.expected_cash)}`:'No open shift.';
      document.getElementById('cash-lock-section').hidden=!data.can_manage;document.getElementById('cash-audit-section').hidden=!data.can_audit;document.getElementById('cash-override-section').hidden=!data.can_override;
      document.getElementById('cash-audit-tab').hidden=!data.can_audit;
      const date=document.getElementById('cash-lock-form').elements.business_date;date.max=data.business_date;if(!date.value)date.value=data.business_date;
      const overrideDate=document.getElementById('cash-override-form').elements.business_date;overrideDate.max=data.business_date;if(!overrideDate.value)overrideDate.value=data.business_date;
      if(!reportForm.elements.from.value)reportForm.elements.from.value=data.business_date;if(!reportForm.elements.to.value)reportForm.elements.to.value=data.business_date;
      shifts.replaceChildren();data.shifts.forEach(item=>{
        const row=document.createElement('tr');[item.cashier_name,item.business_date,money(item.opening_cash),item.status==='open'?'Open':`${money(item.expected_closing_cash)} / ${money(item.closing_cash)}`,item.discrepancy_amount==null?'—':money(item.discrepancy_amount),item.status].forEach(value=>cell(row,value));
        const actions=cell(row,'');const group=document.createElement('div');group.className='ca-actions';actions.append(group);if(data.can_manage&&item.status==='closed')group.append(button('Review',async()=>{const notes=prompt('Review notes (optional):','');if(notes!==null)await execute('review_shift',{shift_id:item.shift_id,notes});}));shifts.append(row);
      });
      movements.replaceChildren();data.movements.forEach(item=>{
        const row=document.createElement('tr');[item.business_date,item.movement_type,money(item.amount),item.description||item.category||item.reason,item.status].forEach(value=>cell(row,value));const actions=cell(row,'');const group=document.createElement('div');group.className='ca-actions';actions.append(group);
        if(item.has_receipt){const link=document.createElement('a');link.className='ca-button';link.href=`${endpoint}?action=receipt&movement_id=${encodeURIComponent(item.movement_id)}`;link.target='_blank';link.rel='noopener';link.textContent='View receipt';group.append(link);}
        if(data.can_manage&&item.movement_type==='expense'&&item.status==='pending'){group.append(button('Approve',reviewExpense(item,true)),button('Reject',reviewExpense(item,false)));}movements.append(row);
      });
      await loadExtensions(true);
      status.textContent='Cash records loaded.';
    }catch(error){status.textContent=error.message||'Could not load cash records.';}
  }
  function handleForm(form,action){form.addEventListener('submit',async event=>{event.preventDefault();const submit=form.querySelector('[type="submit"]');submit.disabled=true;try{const result=await send(action,new FormData(form));form.reset();await load();status.textContent=result.message;}catch(error){status.textContent=error.message;}finally{submit.disabled=form===expenseForm&&!data?.my_shift;}});}
  handleForm(openForm,'open');handleForm(closeForm,'close');handleForm(expenseForm,'expense');
  reportForm.addEventListener('submit',event=>{event.preventDefault();loadPaymentEvents().catch(error=>{reportStatus.textContent=error.message;});});
  document.getElementById('cash-lock-form').addEventListener('submit',async event=>{event.preventDefault();if(!confirm('Lock records for this business date?'))return;try{await execute('lock',{business_date:event.currentTarget.elements.business_date.value});}catch(error){status.textContent=error.message;}});
  document.getElementById('cash-override-form').addEventListener('submit',async event=>{event.preventDefault();if(!confirm('Unlock this day for corrections? Lock it again when finished.'))return;const form=event.currentTarget;try{await execute('override',{business_date:form.elements.business_date.value,reason:form.elements.reason.value});form.elements.reason.value='';}catch(error){status.textContent=error.message;}});
  const auditStatus=document.getElementById('audit-status');
  const auditLabel=value=>String(value??'').replace(/_/g,' ').replace(/\b\w/g,letter=>letter.toUpperCase());
  function auditObject(value){if(typeof value==='string'){try{value=JSON.parse(value);}catch{return {};}}return value&&typeof value==='object'&&!Array.isArray(value)?value:{};}
  function auditValue(value){if(value===null||value===undefined||value==='')return '—';return typeof value==='object'?JSON.stringify(value):String(value);}
  function auditEntry(item){
    const oldData=auditObject(item.old_data),newData=auditObject(item.new_data),action=String(item.action||'').toUpperCase();
    const keys=Array.from(new Set([...Object.keys(oldData),...Object.keys(newData)])).filter(key=>JSON.stringify(oldData[key])!==JSON.stringify(newData[key]));
    const article=document.createElement('article');article.className='audit-entry';
    const heading=document.createElement('div');heading.className='audit-entry-heading';
    const title=document.createElement('strong');title.textContent=`${auditLabel(item.table_name)||'Record'} · ${{INSERT:'Created',UPDATE:'Updated',DELETE:'Deleted'}[action]||auditLabel(action)}`;
    const date=document.createElement('time');const timestamp=new Date(item.occurred_at);date.textContent=Number.isNaN(timestamp.getTime())?'Date unavailable':timestamp.toLocaleString('en-PH',{timeZone:'Asia/Manila',dateStyle:'medium',timeStyle:'short'});
    heading.append(title,date);article.append(heading);
    const meta=document.createElement('p');meta.className='audit-meta';meta.textContent=`Record #${item.record_id??'—'}${item.actor_id!=null?` · User #${item.actor_id}`:''}`;article.append(meta);
    const details=document.createElement('details');details.className='audit-details';const summary=document.createElement('summary');summary.textContent=action==='UPDATE'?`View ${keys.length} changed ${keys.length===1?'field':'fields'}`:'View recorded details';details.append(summary);
    if(keys.length){const list=document.createElement('dl');list.className='audit-changes';keys.forEach(key=>{const group=document.createElement('div'),term=document.createElement('dt'),description=document.createElement('dd');term.textContent=auditLabel(key);description.textContent=action==='UPDATE'?`${auditValue(oldData[key])} → ${auditValue(newData[key])}`:auditValue(action==='DELETE'?oldData[key]:newData[key]);group.append(term,description);list.append(group);});details.append(list);}else{const empty=document.createElement('p');empty.textContent='No field changes recorded.';details.append(empty);}
    const raw=document.createElement('details');raw.className='audit-raw';const rawSummary=document.createElement('summary');rawSummary.textContent='Full recorded data';const pre=document.createElement('pre');pre.textContent=JSON.stringify({old:item.old_data,new:item.new_data},null,2);raw.append(rawSummary,pre);details.append(raw);article.append(details);return article;
  }
  let auditRequest=0,auditCursors=[null],auditPage=0,auditNext=null,auditTable='';
  const auditPrevious=document.getElementById('audit-previous'),auditNextButton=document.getElementById('audit-next');
  async function loadAudit(reset=false,direction=0){
    const requestId=++auditRequest,table=reset?document.getElementById('cash-audit-filter').elements.table.value:auditTable;
    const cursors=reset?[null]:auditCursors.slice(),page=reset?0:auditPage+direction;
    if(direction===1&&!reset)cursors[page]=auditNext;
    const params=new URLSearchParams({action:'audit',table});if(cursors[page])params.set('before_id',cursors[page]);
    auditStatus.textContent='Loading audit records…';auditPrevious.disabled=true;auditNextButton.disabled=true;
    try{
      const result=await request(`${endpoint}?${params}`);if(requestId!==auditRequest)return;
      auditRows.replaceChildren(...result.logs.map(auditEntry));auditCursors=cursors.slice(0,page+1);auditPage=page;auditNext=result.next_before_id;auditTable=table;
      document.getElementById('audit-page').textContent=`Page ${page+1}`;
      auditStatus.textContent=result.logs.length?'Showing recent activity, newest first.':'No audit records found.';
    }catch(error){if(requestId===auditRequest)auditStatus.textContent=error.message;throw error;}
    finally{if(requestId===auditRequest){auditPrevious.disabled=auditPage===0;auditNextButton.disabled=!auditNext;}}
  }
  document.getElementById('cash-audit-filter').addEventListener('submit',event=>{event.preventDefault();loadAudit(true).catch(error=>{status.textContent=error.message;});});
  document.querySelectorAll('#cash-live-tabs [data-panel]').forEach(tab=>tab.addEventListener('click',()=>{document.querySelectorAll('[data-cash-panel]').forEach(panel=>{panel.hidden=panel.dataset.cashPanel!==tab.dataset.panel;});document.querySelectorAll('#cash-live-tabs [data-panel]').forEach(button=>button.setAttribute('aria-pressed',String(button===tab)));if(tab.dataset.panel==='audit'&&data?.can_audit)loadAudit(true).catch(error=>{status.textContent=error.message;});if(tab.dataset.panel==='reports'&&data)loadPaymentEvents().catch(error=>{reportStatus.textContent=error.message;});}));
  auditPrevious.addEventListener('click',()=>loadAudit(false,-1).catch(error=>{status.textContent=error.message;}));
  auditNextButton.addEventListener('click',()=>loadAudit(false,1).catch(error=>{status.textContent=error.message;}));
  document.getElementById('cash-extensions-previous').addEventListener('click',()=>{if(extensionCursors.length>1){extensionCursors.pop();loadExtensions().catch(error=>{document.getElementById('cash-extensions-status').textContent=error.message;});}});
  document.getElementById('cash-extensions-next').addEventListener('click',()=>{if(extensionNext){extensionCursors.push(extensionNext);loadExtensions().catch(error=>{document.getElementById('cash-extensions-status').textContent=error.message;});}});
  document.getElementById('cash-refresh').addEventListener('click',load);load();
})();
