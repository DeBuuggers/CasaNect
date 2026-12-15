(() => {
  const root=document.getElementById('cash-database'),status=document.getElementById('cash-status');
  const openForm=document.getElementById('cash-open-form'),closeForm=document.getElementById('cash-close-form'),expenseForm=document.getElementById('cash-expense-form');
  const shifts=document.getElementById('cash-shifts'),movements=document.getElementById('cash-movements'),auditRows=document.getElementById('cash-audit-rows');
  const endpoint='../../../backend/api/cash.php',money=value=>new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP'}).format(Number(value||0));
  let data=null,extensionCursors=[null],extensionNext=null;
  const reportForm=document.getElementById('cash-payment-report-form'),reportStatus=document.getElementById('cash-payment-report-status');
  const datePickers=[];
  document.querySelectorAll('[data-cash-panel="reports"] input[type="date"]').forEach(input=>{
    const required=input.required;input.required=false;
    const wrapper=document.createElement('div');wrapper.className='ca-date-field';input.after(wrapper);wrapper.append(input);input.hidden=true;
    const trigger=document.createElement('button');trigger.type='button';trigger.className='ca-date-trigger';trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-label',`Choose ${input.closest('label').firstChild.textContent.trim()}`);
    const value=document.createElement('span'),icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('fill','none');icon.setAttribute('stroke','currentColor');icon.setAttribute('stroke-width','1.8');icon.setAttribute('aria-hidden','true');
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','M7 2v4m10-4v4M4 10h16M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z');icon.append(path);trigger.append(value,icon);
    const popup=document.createElement('div');popup.className='ca-date-calendar';popup.hidden=true;const error=document.createElement('span');error.className='ca-date-error';error.setAttribute('role','alert');wrapper.append(trigger,popup,error);
    let month;
    const sync=()=>{value.textContent=input.value?new Date(`${input.value}T00:00:00`).toLocaleDateString('en-US',{month:'2-digit',day:'2-digit',year:'numeric'}):'mm/dd/yyyy';};
    const close=()=>{popup.hidden=true;trigger.setAttribute('aria-expanded','false');};
    const validate=()=>{const missing=required&&!input.value,outside=input.value&&((input.min&&input.value<input.min)||(input.max&&input.value>input.max));error.textContent=missing?'Please select a date.':outside?'Please select a valid date.':'';trigger.setAttribute('aria-invalid',String(Boolean(missing||outside)));return !missing&&!outside;};
    const draw=()=>{
      popup.replaceChildren();const header=document.createElement('div');header.className='ca-date-header';
      const nav=(direction,label)=>{const button=document.createElement('button');button.type='button';button.textContent=direction<0?'‹':'›';button.setAttribute('aria-label',label);button.addEventListener('click',()=>{month=new Date(month.getFullYear(),month.getMonth()+direction,1);draw();});return button;};
      const title=document.createElement('strong');title.textContent=month.toLocaleDateString('en-US',{month:'long',year:'numeric'});header.append(nav(-1,'Previous month'),title,nav(1,'Next month'));popup.append(header);
      const grid=document.createElement('div');grid.className='ca-date-grid';['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].forEach(day=>{const heading=document.createElement('span');heading.textContent=day;grid.append(heading);});
      const first=new Date(month.getFullYear(),month.getMonth(),1).getDay(),days=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();for(let i=0;i<first;i++)grid.append(document.createElement('span'));
      for(let day=1;day<=days;day++){const date=`${month.getFullYear()}-${String(month.getMonth()+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`,button=document.createElement('button');button.type='button';button.textContent=day;button.setAttribute('aria-label',new Date(month.getFullYear(),month.getMonth(),day).toLocaleDateString('en-US',{dateStyle:'full'}));button.disabled=Boolean((input.min&&date<input.min)||(input.max&&date>input.max));button.classList.toggle('is-selected',input.value===date);button.addEventListener('click',()=>{input.value=date;input.dispatchEvent(new Event('change',{bubbles:true}));sync();validate();close();trigger.focus();});grid.append(button);}popup.append(grid);
    };
    trigger.addEventListener('click',()=>{const opening=popup.hidden;datePickers.forEach(picker=>picker.close());if(opening){const selected=input.value?new Date(`${input.value}T00:00:00`):new Date();month=new Date(selected.getFullYear(),selected.getMonth(),1);draw();popup.classList.remove('align-right','opens-up');popup.style.left='';popup.style.right='';popup.style.maxHeight='';popup.hidden=false;trigger.setAttribute('aria-expanded','true');let bounds=popup.getBoundingClientRect(),anchor=trigger.getBoundingClientRect();if(bounds.right>window.innerWidth-12)popup.classList.add('align-right');bounds=popup.getBoundingClientRect();if(bounds.left<12){popup.style.left=`${12-anchor.left}px`;popup.style.right='auto';}const above=anchor.top,below=window.innerHeight-anchor.bottom,opensUp=bounds.bottom>window.innerHeight-12&&above>below;popup.classList.toggle('opens-up',opensUp);popup.style.maxHeight=`${Math.max(120,Math.min(360,(opensUp?above:below)-16))}px`;}});
    wrapper.addEventListener('keydown',event=>{if(event.key==='Escape'&&!popup.hidden){event.preventDefault();close();trigger.focus();}});input.addEventListener('change',sync);datePickers.push({input,trigger,close,sync,validate});sync();
  });
  document.addEventListener('click',event=>{if(!event.target.closest('.ca-date-field'))datePickers.forEach(picker=>picker.close());});
  [...new Set(datePickers.map(picker=>picker.input.form))].forEach(form=>form.addEventListener('submit',event=>{const invalid=datePickers.filter(picker=>picker.input.form===form).find(picker=>!picker.validate());if(invalid){event.preventDefault();event.stopImmediatePropagation();invalid.trigger.focus();}},true));
  async function request(url,options){const response=await fetch(url,options);const result=await response.json();if(!response.ok)throw new Error(result.message||'Cash request failed.');return result;}
  async function send(action,values){const body=values instanceof FormData?values:new FormData();if(!(values instanceof FormData))Object.entries(values||{}).forEach(([key,value])=>body.set(key,value));body.set('action',action);body.set('csrf',root.dataset.csrf);return request(endpoint,{method:'POST',body});}
  function cell(row,value){const td=document.createElement('td');td.textContent=String(value??'—');row.append(td);return td;}
  const human=value=>String(value||'').replace(/[_-]+/g,' ').replace(/\b\w/g,letter=>letter.toUpperCase());
  const paymentLabel=value=>({qrph:'QR Code Payment',card_debit:'Credit/Debit Card',card:'Credit Card',debit:'Debit Card',cash:'Cash'}[String(value||'').toLowerCase()]||human(value)||'Not Provided');
  function pill(value,tone=''){const node=document.createElement('span');node.className=`ca-pill${tone?` ${tone}`:''}`;node.textContent=value;return node;}
  function statusPill(value){const key=String(value||'').toLowerCase();return pill(human(value)||'Not Provided',key==='pending'?'warn':['rejected','cancelled'].includes(key)?'bad':'');}
  function tableEmpty(tbody,empty,message){const wrapper=tbody.closest('.table-responsive');let notice=wrapper.nextElementSibling;if(!notice||!notice.classList.contains('ca-table-empty')){notice=document.createElement('p');notice.className='ca-table-empty';notice.setAttribute('role','status');wrapper.after(notice);}notice.textContent=message;notice.hidden=!empty;wrapper.hidden=empty;}
  function ask({title,message='',label='',required=false,initial='',confirmLabel='Confirm'}){
    return new Promise(resolve=>{
      const dialog=document.createElement('dialog');dialog.className='ca-live-dialog';dialog.setAttribute('aria-labelledby','cash-dialog-title');
      const content=document.createElement('form');content.method='dialog';content.className='ca-dialog-content';
      const header=document.createElement('div');header.className='ca-dialog-header';const heading=document.createElement('div');const kicker=document.createElement('p');kicker.textContent='CASH & EXPENSES';const titleNode=document.createElement('h2');titleNode.id='cash-dialog-title';titleNode.textContent=title;heading.append(kicker,titleNode);const close=document.createElement('button');close.type='button';close.className='ca-dialog-close';close.setAttribute('aria-label','Close');close.textContent='×';close.addEventListener('click',()=>dialog.close());header.append(heading,close);
      const body=document.createElement('div');body.className='ca-dialog-body';if(message){const note=document.createElement('p');note.textContent=message;body.append(note);}let input=null;
      if(label){const wrapper=document.createElement('label');wrapper.textContent=label;input=document.createElement('textarea');input.rows=3;input.maxLength=500;input.required=required;input.value=initial;wrapper.append(input);body.append(wrapper);}
      const actions=document.createElement('div');actions.className='ca-dialog-actions';const cancel=document.createElement('button');cancel.type='button';cancel.className='ca-button';cancel.textContent='Cancel';cancel.addEventListener('click',()=>dialog.close());const confirm=document.createElement('button');confirm.type='submit';confirm.className='ca-button primary';confirm.textContent=confirmLabel;actions.append(cancel,confirm);content.append(header,body,actions);dialog.append(content);root.append(dialog);
      let result=null;content.addEventListener('submit',event=>{event.preventDefault();if(input&&required&&!input.value.trim()){input.setCustomValidity('Please enter a reason.');input.reportValidity();return;}result=input?input.value:true;dialog.close();});if(input)input.addEventListener('input',()=>input.setCustomValidity(''));
      dialog.addEventListener('close',()=>{dialog.remove();resolve(result);},{once:true});dialog.showModal();
    });
  }
  function showReceipt(item){
    const dialog=document.createElement('dialog');dialog.className='ca-live-dialog ca-receipt-dialog';dialog.setAttribute('aria-label','Expense Receipt');
    const content=document.createElement('div');content.className='ca-dialog-content';const header=document.createElement('div');header.className='ca-dialog-header';const heading=document.createElement('div');const kicker=document.createElement('p');kicker.textContent='CASH & EXPENSES';const title=document.createElement('h2');title.textContent='Expense Receipt';heading.append(kicker,title);const close=document.createElement('button');close.type='button';close.className='ca-dialog-close';close.setAttribute('aria-label','Close');close.textContent='×';close.addEventListener('click',()=>dialog.close());header.append(heading,close);
    const image=document.createElement('img');image.className='ca-receipt-image';image.alt='Expense receipt';image.src=`${endpoint}?action=receipt&movement_id=${encodeURIComponent(item.movement_id)}`;const note=document.createElement('p');note.className='ca-receipt-error';note.hidden=true;note.textContent='Unable to load this receipt.';image.addEventListener('error',()=>{image.hidden=true;note.hidden=false;});content.append(header,image,note);dialog.append(content);root.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
  }
  function button(label,operation){const node=document.createElement('button');node.type='button';node.className=`ca-button${label==='Approve'?' ca-action-positive':label==='Reject'?' ca-action-danger':''}`;node.textContent=label;node.addEventListener('click',async()=>{node.disabled=true;try{await operation();}catch(error){status.textContent=error.message;}finally{node.disabled=false;}});return node;}
  async function execute(action,values){const result=await send(action,values);const refreshed=await load();status.textContent=refreshed?result.message:`${result.message} The records could not be refreshed. Select Refresh to try again.`;}
  function reviewExpense(item,approve){
    return async()=>{
      const reason=approve?'':await ask({title:'Reject Expense',message:'Provide a reason for rejecting this expense.',label:'Reason',required:true,confirmLabel:'Continue'});if(reason===null)return;
      const shift=data.shifts.find(row=>String(row.shift_id)===String(item.shift_id));
      const locked=Boolean(shift?.is_day_locked);
      if(locked&&!data.can_override)throw new Error('This day is locked; a super admin must review the expense with an override.');
      const values={movement_id:item.movement_id,approve:String(approve),reason};
      if(locked){const override=await ask({title:'Override Locked Day',message:'Provide a reason for reviewing an expense on a locked day.',label:'Reason',required:true,confirmLabel:'Continue'});if(!override?.trim())return;values.business_date=item.business_date;values.override_reason=override;}
      await execute(locked?'override_review_expense':'review_expense',values);
    };
  }
  async function loadExtensions(reset=false){
    if(reset)extensionCursors=[null];
    const params=new URLSearchParams({action:'hourly_extensions'}),cursor=extensionCursors.at(-1);if(cursor)params.set('before_id',cursor);
    const result=await request(`${endpoint}?${params}`),rows=document.getElementById('cash-extensions');extensionNext=result.next_before_id;rows.replaceChildren();
    result.extensions.forEach(item=>{const row=document.createElement('tr');cell(row,new Date(item.recorded_at).toLocaleString('en-PH',{timeZone:'Asia/Manila'}));cell(row,'').append(pill(item.booking_reference,'reference'));cell(row,item.guest_name);cell(row,'').append(pill(String(item.hours)));[item.unit_rate,item.amount,item.balance].forEach(value=>cell(row,'').append(pill(money(value),'amount')));rows.append(row);});
    tableEmpty(rows,result.extensions.length===0,'No hourly extension charges found.');
    document.getElementById('cash-extensions-status').textContent=result.extensions.length?`${result.extensions.length} charges on this page`:'';
    document.getElementById('cash-extensions-page').textContent=`Page ${extensionCursors.length}`;
    document.getElementById('cash-extensions-previous').disabled=extensionCursors.length===1;document.getElementById('cash-extensions-next').disabled=!extensionNext;
  }
  async function loadPaymentEvents(){
    reportStatus.textContent='Loading payment activity…';
    const params=new URLSearchParams({action:'payment_events',from:reportForm.elements.from.value,to:reportForm.elements.to.value});
    const result=await request(`${endpoint}?${params}`),rows=document.getElementById('cash-payment-report-rows');rows.replaceChildren();
    result.events.forEach(item=>{const row=document.createElement('tr');cell(row,new Date(item.occurred_at).toLocaleString('en-PH',{timeZone:'Asia/Manila'}));cell(row,'').append(pill(item.booking_reference,'reference'));cell(row,'').append(pill(item.event_type==='payment'?'Confirmed Payment':'Completed Refund',item.event_type==='refund'?'warn':''));cell(row,'').append(pill(paymentLabel(item.method)));cell(row,'').append(pill(money(item.amount),'amount'));cell(row,item.actor_name||'Not Provided');cell(row,item.reference||'Not Provided');rows.append(row);});
    tableEmpty(rows,result.events.length===0,'No confirmed payments or refunds in this date range.');
    const totals=document.getElementById('cash-payment-report-totals');totals.replaceChildren();[['Confirmed Payments',result.payments_total],['Completed Refunds',result.refunds_total],['Net Received',result.net_received]].forEach(([label,value])=>{const item=document.createElement('span');item.className='ca-report-total';const title=document.createElement('span');title.textContent=label;const amount=document.createElement('strong');amount.textContent=money(value);item.append(title,amount);totals.append(item);});
    reportStatus.textContent=result.events.length?`${result.events.length} ${result.events.length===1?'entry':'entries'}`:'';
  }
  async function load(){
    status.textContent='Loading cash records…';
    try{
      data=await request(endpoint);const current=data.my_shift;
      openForm.hidden=Boolean(current);closeForm.hidden=!current;expenseForm.querySelector('[type="submit"]').disabled=!current;
      const currentDisplay=document.getElementById('cash-current');currentDisplay.replaceChildren();const shiftLabel=document.createElement('span');shiftLabel.className='ca-current-label';shiftLabel.textContent=current?'Shift Open':'No Open Shift';currentDisplay.append(shiftLabel);if(current)[`Shift #${current.shift_id}`,`Opening ${money(current.opening_cash)}`,`Expected Cash ${money(current.expected_cash)}`].forEach(text=>{const value=document.createElement('span');value.className='ca-current-value';value.textContent=text;currentDisplay.append(value);});
      document.getElementById('cash-lock-section').hidden=!data.can_manage;document.getElementById('cash-audit-section').hidden=!data.can_audit;document.getElementById('cash-override-section').hidden=!data.can_override;
      document.getElementById('cash-audit-tab').hidden=!data.can_audit;
      const date=document.getElementById('cash-lock-form').elements.business_date;date.max=data.business_date;if(!date.value)date.value=data.business_date;
      const overrideDate=document.getElementById('cash-override-form').elements.business_date;overrideDate.max=data.business_date;if(!overrideDate.value)overrideDate.value=data.business_date;
      if(!reportForm.elements.from.value)reportForm.elements.from.value=data.business_date;if(!reportForm.elements.to.value)reportForm.elements.to.value=data.business_date;
      datePickers.forEach(picker=>picker.sync());
      shifts.replaceChildren();data.shifts.forEach(item=>{
        const row=document.createElement('tr');row.dataset.shiftId=String(item.shift_id);cell(row,`#${item.shift_id}`);cell(row,item.cashier_name);const dateCell=cell(row,item.business_date);const updatedAt=item.reviewed_at||item.closed_at||item.opened_at;if(updatedAt){const timestamp=document.createElement('small');timestamp.textContent=`${item.reviewed_at?'Reviewed':item.closed_at?'Closed':'Opened'} ${new Date(updatedAt).toLocaleString('en-PH',{timeZone:'Asia/Manila',dateStyle:'medium',timeStyle:'short'})}`;dateCell.append(timestamp);}cell(row,'').append(pill(money(item.opening_cash),'amount'));cell(row,item.status==='open'?'Open':`${money(item.expected_closing_cash)} / ${money(item.closing_cash)}`);cell(row,'').append(pill(item.discrepancy_amount==null?'Not Provided':money(item.discrepancy_amount),'amount'));cell(row,'').append(statusPill(item.status));
        const actions=cell(row,'');const group=document.createElement('div');group.className='ca-actions';actions.append(group);if(data.can_manage&&item.status==='closed')group.append(button('Review',async()=>{const notes=await ask({title:'Review Cash Shift',message:`Review the cash shift for ${item.cashier_name}.`,label:'Review Notes (Optional)',confirmLabel:'Save Review'});if(notes!==null)await execute('review_shift',{shift_id:item.shift_id,notes});}));shifts.append(row);
      });
      tableEmpty(shifts,data.shifts.length===0,'No cash shifts found.');
      movements.replaceChildren();data.movements.forEach(item=>{
        const row=document.createElement('tr');cell(row,item.business_date);cell(row,'').append(pill(human(item.movement_type)));cell(row,'').append(pill(money(item.amount),'amount'));cell(row,item.description||item.category||item.reason||'Not Provided');cell(row,'').append(statusPill(item.status));const actions=cell(row,'');const group=document.createElement('div');group.className='ca-actions';actions.append(group);
        if(item.has_receipt)group.append(button('View Receipt',()=>showReceipt(item)));
        if(data.can_manage&&item.movement_type==='expense'&&item.status==='pending'){group.append(button('Approve',reviewExpense(item,true)),button('Reject',reviewExpense(item,false)));}movements.append(row);
      });
      tableEmpty(movements,data.movements.length===0,'No cash movements or expenses found.');
      await loadExtensions(true);
      status.textContent='';return true;
    }catch(error){status.textContent=error.message||'Could not load cash records.';return false;}
  }
  function handleForm(form,action){form.addEventListener('submit',async event=>{event.preventDefault();const submit=form.querySelector('[type="submit"]');submit.disabled=true;try{const result=await send(action,new FormData(form));form.reset();const refreshed=await load();status.textContent=refreshed?result.message:`${result.message} The records could not be refreshed. Select Refresh to try again.`;}catch(error){status.textContent=error.message;}finally{submit.disabled=form===expenseForm&&!data?.my_shift;}});}
  handleForm(openForm,'open');handleForm(closeForm,'close');handleForm(expenseForm,'expense');
  reportForm.addEventListener('submit',event=>{event.preventDefault();loadPaymentEvents().catch(error=>{reportStatus.textContent=error.message;});});
  document.getElementById('cash-lock-form').addEventListener('submit',async event=>{event.preventDefault();const form=event.currentTarget;if(!await ask({title:'Lock Daily Records',message:`Lock records for ${form.elements.business_date.value}?`,confirmLabel:'Lock Day'}))return;try{await execute('lock',{business_date:form.elements.business_date.value});}catch(error){status.textContent=error.message;}});
  document.getElementById('cash-override-form').addEventListener('submit',async event=>{event.preventDefault();const form=event.currentTarget;if(!await ask({title:'Override Locked Day',message:'Unlock this day for corrections? Lock it again when finished.',confirmLabel:'Start Override'}))return;try{await execute('override',{business_date:form.elements.business_date.value,reason:form.elements.reason.value});form.elements.reason.value='';}catch(error){status.textContent=error.message;}});
  const auditStatus=document.getElementById('audit-status');
  const auditLabel=value=>String(value??'').replace(/_/g,' ').replace(/\b\w/g,letter=>letter.toUpperCase());
  function auditObject(value){if(typeof value==='string'){try{value=JSON.parse(value);}catch{return {};}}return value&&typeof value==='object'&&!Array.isArray(value)?value:{};}
  function auditValue(value){if(value===null||value===undefined||value===''||value==='—'||value==='-')return 'None';return typeof value==='object'?JSON.stringify(value):String(value);}
  const auditReference=(value,label)=>{const text=auditValue(value);return text==='None'?text:`${label} #${text}`;};
  function showAuditDetails(item){
    const oldData=auditObject(item.old_data),newData=auditObject(item.new_data),action=String(item.action||'').toUpperCase();
    const keys=Array.from(new Set([...Object.keys(oldData),...Object.keys(newData)])).filter(key=>JSON.stringify(oldData[key])!==JSON.stringify(newData[key]));
    const dialog=document.createElement('dialog');dialog.className='ca-live-dialog ca-audit-dialog';dialog.setAttribute('aria-label','Activity Details');
    const content=document.createElement('div');content.className='ca-dialog-content';const header=document.createElement('div');header.className='ca-dialog-header';
    const heading=document.createElement('div'),kicker=document.createElement('p'),title=document.createElement('h2');kicker.textContent='ACTIVITY LOG';title.textContent='Activity Details';heading.append(kicker,title);
    const close=document.createElement('button');close.type='button';close.className='ca-dialog-close';close.setAttribute('aria-label','Close');close.textContent='×';close.addEventListener('click',()=>dialog.close());header.append(heading,close);content.append(header);
    const context=document.createElement('div');context.className='ca-audit-context';context.append(pill(auditValue(item.table_name)==='None'?'None':auditLabel(item.table_name),'reference'),pill(auditReference(item.record_id,'Record')),pill(auditValue(action)==='None'?'None':(({INSERT:'Created',UPDATE:'Updated',DELETE:'Deleted'}[action]||auditLabel(action))||'None')));content.append(context);
    if(keys.length){const list=document.createElement('dl');list.className='audit-changes';keys.forEach(key=>{const group=document.createElement('div'),term=document.createElement('dt'),description=document.createElement('dd');term.textContent=auditLabel(key);description.textContent=action==='UPDATE'?`${auditValue(oldData[key])} → ${auditValue(newData[key])}`:auditValue(action==='DELETE'?oldData[key]:newData[key]);group.append(term,description);list.append(group);});content.append(list);}else{const empty=document.createElement('p');empty.className='ca-audit-empty';empty.textContent='No field changes recorded.';content.append(empty);}
    const raw=document.createElement('details');raw.className='audit-details audit-raw';const summary=document.createElement('summary');summary.textContent='Full Recorded Data';const pre=document.createElement('pre');pre.textContent=JSON.stringify({old:item.old_data,new:item.new_data},null,2);raw.append(summary,pre);content.append(raw);dialog.append(content);root.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
  }
  function auditEntry(item){
    const row=document.createElement('tr'),action=String(item.action||'').toUpperCase();
    cell(row,auditReference(item.actor_id,'User'));
    cell(row,'').append(pill(auditValue(action)==='None'?'None':(({INSERT:'Created',UPDATE:'Updated',DELETE:'Deleted'}[action]||auditLabel(action))||'None'),action==='DELETE'?'bad':action==='UPDATE'?'warn':''));
    const timestamp=item.occurred_at?new Date(item.occurred_at):null;cell(row,!timestamp||Number.isNaN(timestamp.getTime())?'None':timestamp.toLocaleString('en-PH',{timeZone:'Asia/Manila',dateStyle:'medium',timeStyle:'short'}));
    const record=cell(row,'');const name=document.createElement('strong');name.textContent=auditValue(item.table_name)==='None'?'None':auditLabel(item.table_name);const id=document.createElement('small');id.textContent=auditReference(item.record_id,'Record');record.append(name,id);
    const actions=cell(row,'');actions.append(button('Details',()=>showAuditDetails(item)));return row;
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
      auditRows.replaceChildren(...result.logs.map(auditEntry));tableEmpty(auditRows,result.logs.length===0,'No activity records found.');auditCursors=cursors.slice(0,page+1);auditPage=page;auditNext=result.next_before_id;auditTable=table;
      document.getElementById('audit-page').textContent=`Page ${page+1}`;
      auditStatus.textContent=result.logs.length?'Showing recent activity, newest first.':'';
    }catch(error){if(requestId===auditRequest)auditStatus.textContent=error.message;throw error;}
    finally{if(requestId===auditRequest){auditPrevious.disabled=auditPage===0;auditNextButton.disabled=!auditNext;}}
  }
  document.getElementById('cash-audit-filter').addEventListener('submit',event=>{event.preventDefault();loadAudit(true).catch(error=>{status.textContent=error.message;});});
  document.querySelectorAll('#cash-live-tabs [data-panel]').forEach(tab=>tab.addEventListener('click',()=>{datePickers.forEach(picker=>picker.close());document.querySelectorAll('[data-cash-panel]').forEach(panel=>{panel.hidden=panel.dataset.cashPanel!==tab.dataset.panel;});document.querySelectorAll('#cash-live-tabs [data-panel]').forEach(button=>button.setAttribute('aria-pressed',String(button===tab)));if(tab.dataset.panel==='audit'&&data?.can_audit)loadAudit(true).catch(error=>{status.textContent=error.message;});if(tab.dataset.panel==='reports'&&data)loadPaymentEvents().catch(error=>{reportStatus.textContent=error.message;});}));
  auditPrevious.addEventListener('click',()=>loadAudit(false,-1).catch(error=>{status.textContent=error.message;}));
  auditNextButton.addEventListener('click',()=>loadAudit(false,1).catch(error=>{status.textContent=error.message;}));
  document.getElementById('cash-extensions-previous').addEventListener('click',()=>{if(extensionCursors.length>1){extensionCursors.pop();loadExtensions().catch(error=>{document.getElementById('cash-extensions-status').textContent=error.message;});}});
  document.getElementById('cash-extensions-next').addEventListener('click',()=>{if(extensionNext){extensionCursors.push(extensionNext);loadExtensions().catch(error=>{document.getElementById('cash-extensions-status').textContent=error.message;});}});
  document.getElementById('cash-refresh').addEventListener('click',load);load();
})();
