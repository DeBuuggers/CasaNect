(() => {
  const root=document.getElementById('inventory-database'), status=document.getElementById('inventory-status');
  const rows=document.getElementById('inventory-rows'), ledger=document.getElementById('inventory-movements');
  const filters=document.getElementById('inventory-filters'), dialog=document.getElementById('inventory-dialog'), form=document.getElementById('inventory-form'), fields=document.getElementById('inventory-fields');
  const catalogFilters=document.getElementById('inventory-catalog-filters');
  const priceHeading=document.createElement('th');priceHeading.textContent='Add-On Price';const headingRow=document.querySelector('#inventory-catalog-table thead tr');headingRow.insertBefore(priceHeading,headingRow.children[4]);
  catalogFilters.elements.search.value=new URLSearchParams(location.search).get('search')||'';
  let catalog={items:[],add_ons:[],can_manage:false}, cursors=[null], next=null;
  const endpoint='../../../backend/api/inventory.php';
  const dropdowns=[];
  function enhanceDropdown(select){
    const wrap=document.createElement('div');wrap.className='inv-filter-dropdown';
    const trigger=document.createElement('button');trigger.type='button';trigger.className='inv-filter-trigger';
    trigger.setAttribute('aria-label',select.closest('label').firstChild.textContent.trim());trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
    const value=document.createElement('span'),arrow=document.createElement('span');arrow.className='inv-filter-chevron';arrow.setAttribute('aria-hidden','true');trigger.append(value,arrow);
    const menu=document.createElement('div');menu.className='inv-filter-menu';menu.setAttribute('role','listbox');menu.hidden=true;
    wrap.append(trigger,menu);select.after(wrap);select.hidden=true;
    const close=()=>{menu.hidden=true;trigger.setAttribute('aria-expanded','false');};
    const render=()=>{value.textContent=select.selectedOptions[0]?.textContent||'';menu.replaceChildren();[...select.options].forEach(option=>{const item=document.createElement('button');item.type='button';item.setAttribute('role','option');item.setAttribute('aria-selected',String(option.selected));item.textContent=option.textContent;item.addEventListener('click',()=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));close();trigger.focus();});menu.append(item);});};
    const show=()=>{dropdowns.forEach(dropdown=>dropdown.close());render();menu.classList.remove('opens-up');menu.style.maxHeight='';menu.hidden=false;trigger.setAttribute('aria-expanded','true');const scrollArea=wrap.closest('.inventory-dialog-scroll');const lower=scrollArea?scrollArea.getBoundingClientRect().bottom:window.innerHeight;const upper=scrollArea?scrollArea.getBoundingClientRect().top:0;const bounds=trigger.getBoundingClientRect(),below=lower-bounds.bottom,above=bounds.top-upper;const upwards=below<menu.offsetHeight+8&&above>below;menu.classList.toggle('opens-up',upwards);menu.style.maxHeight=`${Math.max(60,Math.min(250,(upwards?above:below)-12))}px`;};
    trigger.addEventListener('click',()=>{if(menu.hidden)show();else close();});
    wrap.addEventListener('keydown',event=>{if(event.key==='Escape'&&!menu.hidden){event.preventDefault();close();trigger.focus();}if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();if(menu.hidden)show();const items=[...menu.querySelectorAll('button:not(:disabled)')],current=items.indexOf(document.activeElement);if(items.length)items[current<0?(event.key==='ArrowDown'?0:items.length-1):(current+(event.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();}if(event.key==='Tab')close();});
    select.addEventListener('change',render);dropdowns.push({close,render,wrap});render();
  }
  [catalogFilters,filters].forEach(filterForm=>filterForm.querySelectorAll('select').forEach(enhanceDropdown));
  document.addEventListener('click',event=>{if(!event.target.closest('.inv-filter-dropdown'))dropdowns.forEach(dropdown=>dropdown.close());});
  const datePickers=[];
  filters.querySelectorAll('input[type="date"]').forEach(input=>{
    const wrapper=document.createElement('div');wrapper.className='inv-date-field';input.after(wrapper);wrapper.append(input);input.hidden=true;
    const trigger=document.createElement('button');trigger.type='button';trigger.className='inv-date-trigger';trigger.setAttribute('aria-label',`Choose ${input.name==='from'?'start':'end'} date`);trigger.setAttribute('aria-expanded','false');
    const value=document.createElement('span'),icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('fill','none');icon.setAttribute('stroke','currentColor');icon.setAttribute('stroke-width','1.8');icon.setAttribute('aria-hidden','true');
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','M7 2v4m10-4v4M4 10h16M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z');icon.append(path);trigger.append(value,icon);
    const popup=document.createElement('div');popup.className='inv-date-calendar';popup.hidden=true;wrapper.append(trigger,popup);
    let month;
    const sync=()=>{value.textContent=input.value?new Date(`${input.value}T00:00:00`).toLocaleDateString('en-US',{month:'2-digit',day:'2-digit',year:'numeric'}):'mm/dd/yyyy';};
    const close=()=>{popup.hidden=true;trigger.setAttribute('aria-expanded','false');};
    const draw=()=>{
      popup.replaceChildren();const header=document.createElement('div');header.className='inv-date-header';
      const nav=(direction,label)=>{const button=document.createElement('button');button.type='button';button.textContent=direction<0?'‹':'›';button.setAttribute('aria-label',label);button.addEventListener('click',()=>{month=new Date(month.getFullYear(),month.getMonth()+direction,1);draw();});return button;};
      const title=document.createElement('strong');title.textContent=month.toLocaleDateString('en-US',{month:'long',year:'numeric'});header.append(nav(-1,'Previous month'),title,nav(1,'Next month'));popup.append(header);
      const grid=document.createElement('div');grid.className='inv-date-grid';['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].forEach(day=>{const heading=document.createElement('span');heading.textContent=day;grid.append(heading);});
      const first=new Date(month.getFullYear(),month.getMonth(),1).getDay(),days=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
      for(let i=0;i<first;i++)grid.append(document.createElement('span'));
      for(let day=1;day<=days;day++){const date=`${month.getFullYear()}-${String(month.getMonth()+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`,button=document.createElement('button');button.type='button';button.textContent=day;button.setAttribute('aria-label',new Date(month.getFullYear(),month.getMonth(),day).toLocaleDateString('en-US',{dateStyle:'full'}));button.classList.toggle('is-selected',input.value===date);button.addEventListener('click',()=>{input.value=date;input.dispatchEvent(new Event('change',{bubbles:true}));sync();close();trigger.focus();});grid.append(button);}popup.append(grid);
    };
    trigger.addEventListener('click',()=>{const opening=popup.hidden;datePickers.forEach(picker=>picker.close());if(opening){const selected=input.value?new Date(`${input.value}T00:00:00`):new Date();month=new Date(selected.getFullYear(),selected.getMonth(),1);draw();popup.hidden=false;trigger.setAttribute('aria-expanded','true');const bounds=popup.getBoundingClientRect();popup.classList.toggle('align-right',bounds.right>window.innerWidth-12);}});
    wrapper.addEventListener('keydown',event=>{if(event.key==='Escape'&&!popup.hidden){event.preventDefault();close();trigger.focus();}});input.addEventListener('change',sync);datePickers.push({close,sync});sync();
  });
  document.addEventListener('click',event=>{if(!event.target.closest('.inv-date-field'))datePickers.forEach(picker=>picker.close());});
  async function request(url,options){const response=await fetch(url,options);const data=await response.json();if(!response.ok)throw new Error(data.message||'Inventory request failed.');return data;}
  async function post(values){const body=new URLSearchParams({csrf:root.dataset.csrf,...values});return request(endpoint,{method:'POST',body});}
  const button=(label,run)=>{const tones={restock:'positive',issue:'attention',return:'info',Edit:'info',Delete:'danger',Archive:'danger',Restore:'positive'};const node=document.createElement('button');node.type='button';node.className=`inv-button secondary${tones[label]?` inv-action-${tones[label]}`:''}`;node.textContent=label[0].toUpperCase()+label.slice(1);node.addEventListener('click',async()=>{node.disabled=true;try{await run();}catch(error){status.textContent=error.message;}finally{node.disabled=false;}});return node;};
  const cell=(row,value)=>{const td=document.createElement('td');td.textContent=String(value??'—');row.append(td);return td;};
  const money=value=>new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP'}).format(Number(value));
  const titleCase=value=>String(value||'').replace(/\b[a-z]/g,letter=>letter.toUpperCase());
  const stockUnit=(unit,quantity)=>{
    const value=String(unit||'').trim();
    const units={pc:['piece','pieces'],pcs:['piece','pieces'],piece:['piece','pieces'],pieces:['piece','pieces'],set:['set','sets'],sets:['set','sets'],pair:['pair','pairs'],pairs:['pair','pairs'],pack:['pack','packs'],packs:['pack','packs'],bottle:['bottle','bottles'],bottles:['bottle','bottles'],box:['box','boxes'],boxes:['box','boxes']};
    const forms=units[value.toLowerCase()];
    return forms?forms[Number(quantity)===1?0:1]:value;
  };
  const pill=(value,tone='')=>{const node=document.createElement('span');node.className=`inv-pill${tone?` ${tone}`:''}`;node.textContent=value;return node;};
  function field(label,name,value='',type='text'){
    const wrapper=document.createElement('label');wrapper.textContent=label;const input=document.createElement('input');input.name=name;input.type=type;if(type==='checkbox')wrapper.className='inv-checkbox-field';
    if(type==='checkbox')input.checked=Boolean(value);else input.value=value??'';
    wrapper.append(input);fields.append(wrapper);return input;
  }
  function selectField(label,name,options,value=''){
    const wrapper=document.createElement('label');wrapper.textContent=label;const input=document.createElement('select');input.name=name;
    options.forEach(([key,text])=>{const option=document.createElement('option');option.value=key;option.textContent=text;option.selected=String(key)===String(value);input.append(option);});
    wrapper.append(input);fields.append(wrapper);enhanceDropdown(input);return input;
  }
  function open(title,submit){
    document.getElementById('inventory-dialog-title').textContent=title;document.getElementById('inventory-error').textContent='';fields.replaceChildren();for(let i=dropdowns.length-1;i>=0;i--)if(!dropdowns[i].wrap.isConnected)dropdowns.splice(i,1);form.querySelector('[type="submit"]').textContent='Save';
    form.onsubmit=async event=>{event.preventDefault();const save=form.querySelector('[type="submit"]');save.disabled=true;try{const result=await submit();dialog.close();cursors=[null];const refreshed=await refresh();status.textContent=refreshed?result.message:`${result.message} Stock display could not be refreshed. Use Refresh to try again.`;}catch(error){document.getElementById('inventory-error').textContent=error.message;}finally{save.disabled=false;}};
  }
  function movement(action,item){
    const key=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
    open(`${action[0].toUpperCase()+action.slice(1)}: ${item.item_name}`,()=>post({action,item_id:item.item_id,quantity:form.elements.quantity.value,supplier:form.elements.supplier?.value||'',reason:form.elements.reason.value,reservation_id:form.elements.reservation_id?.value||'',operation_key:key}));
    const qty=field('Quantity','quantity','1','number');qty.min='1';qty.max='1000000';qty.required=true;
    if(action==='restock')field('Supplier','supplier').required=true;
    field(action==='restock'?'Reason (optional)':'Reason','reason').required=action!=='restock';
    if(action!=='restock')field('Reservation ID (optional)','reservation_id','','number').min='1';
    dialog.showModal();
  }
  function editItem(item){
    const linked=item?catalog.add_ons.filter(addon=>addon.kind==='add_on'&&!addon.is_system&&String(addon.linked_inventory_item_id||'')===String(item.item_id)):[];
    open(item?'Edit Inventory Item':'Add Inventory Item',()=>post({action:'item',item_id:item?.item_id||'',code:form.elements.code.value,name:form.elements.name.value,category:form.elements.category.value,unit:form.elements.unit.value,reorder_level:form.elements.reorder_level.value,unit_cost:form.elements.unit_cost.value,is_active:String(form.elements.is_active.checked)}));
    field('Code','code',item?.item_code||'').required=true;field('Name','name',item?.item_name||'').required=true;
    selectField('Category','category',['linen','toiletry','amenity','consumable','equipment','cleaning'].map(x=>[x,titleCase(x)]),item?.category||'linen');
    field('Unit','unit',item?.unit||'piece').required=true;
    [['Reorder Level','reorder_level',item?.reorder_level??0],['Unit Cost','unit_cost',linked.length?linked[0].amount:(item?.unit_cost??0)]].forEach(([label,name,value])=>{const input=field(label,name,value,'number');input.min='0';input.step=name==='unit_cost'?'0.01':'1';input.required=true;});
    field('Active','is_active',item?.is_active??true,'checkbox');dialog.showModal();
  }
  function setItemActive(item,active){
    open(active?'Restore Inventory Item':'Archive Inventory Item',()=>post({action:'item',item_id:item.item_id,code:item.item_code,name:item.item_name,category:item.category,unit:item.unit,reorder_level:item.reorder_level,unit_cost:item.unit_cost??0,is_active:String(active)}));
    const notice=document.createElement('p');notice.className='inv-guard';notice.textContent=active?`Restore ${item.item_name} to the active inventory?`:`Archive ${item.item_name}? Its stock and movement history will be kept.`;fields.append(notice);form.querySelector('[type="submit"]').textContent=active?'Restore':'Archive';dialog.showModal();
  }
  async function loadCatalog(){
    catalog=await request(endpoint);rows.replaceChildren();
    if(catalog.can_manage&&!catalogFilters.elements.stock.querySelector('option[value="archived"]'))catalogFilters.elements.stock.add(new Option('Archived Items','archived'));
    const activeItems=catalog.items.filter(item=>item.is_active);
    const activeAddons=catalog.add_ons.filter(item=>item.is_active&&item.kind==='add_on'&&!item.is_system);
    const activeLowStock=catalog.low_stock.filter(item=>activeItems.some(active=>String(active.item_id)===String(item.item_id)));
    const kpis=document.getElementById('inventory-kpis');kpis.replaceChildren();
    const healthyCount=activeItems.filter(item=>Number(item.current_stock)>Number(item.reorder_level)).length;
    [['Inventory Items',activeItems.length],['Healthy Stock',healthyCount],['Low Stock',activeLowStock.length],['Active Add-Ons',activeAddons.length]].forEach(([label,value],index)=>{const col=document.createElement('div');col.className='col';const card=document.createElement('article');card.className='inv-kpi';const info=document.createElement('div');info.className='inv-kpi-info';const title=document.createElement('span');title.textContent=label;const note=document.createElement('small');const percentage=activeItems.length?Math.round(value/activeItems.length*100):0;note.textContent=index===3?'Available guest extras':`${percentage}% of inventory items`;info.append(title,note);const ring=document.createElement('div');ring.className='inv-kpi-ring';ring.style.setProperty('--ring-progress',`${index===3?0:percentage}%`);const count=document.createElement('strong');count.textContent=value;ring.append(count);card.append(info,ring);col.append(card);kpis.append(col);});
    document.getElementById('inventory-create').hidden=!catalog.can_manage;
    const lowNotice=document.getElementById('inventory-low');lowNotice.textContent=activeLowStock.length?`${activeLowStock.length} ${activeLowStock.length===1?'item is':'items are'} at or below the reorder level.`:'No low-stock items.';lowNotice.classList.toggle('is-clear',activeLowStock.length===0);
    const current=filters.elements.item_id.value;filters.elements.item_id.querySelectorAll('option:not(:first-child)').forEach(option=>option.remove());
    catalog.items.forEach(item=>{
      if(item.is_active){const option=document.createElement('option');option.value=item.item_id;option.textContent=item.item_name;filters.elements.item_id.append(option);}
      const row=document.createElement('tr');const itemCell=cell(row,'');const identity=document.createElement('div');identity.className='inv-item-identity';const icon=document.createElement('span');icon.className='inv-item-icon';icon.setAttribute('aria-hidden','true');icon.textContent=String(item.item_name||'?').charAt(0).toUpperCase();const itemInfo=document.createElement('span');itemInfo.className='inv-item-info';const name=document.createElement('strong');name.textContent=item.item_name;const code=document.createElement('small');code.textContent=item.item_code;itemInfo.append(name,code);identity.append(icon,itemInfo);itemCell.append(identity);cell(row,'').append(pill(titleCase(item.category),'category'));const stock=cell(row,'');const stockValue=document.createElement('strong');stockValue.className='inv-stock-value';stockValue.textContent=`${item.current_stock} ${stockUnit(item.unit,item.current_stock)}`;stock.append(stockValue);cell(row,item.reorder_level);const low=Number(item.current_stock)<=Number(item.reorder_level);cell(row,'').append(pill(item.is_active?(low?'Low Stock':'Active'):'Archived',item.is_active&&low?'amber':item.is_active?'':'inactive'));
      const linkedAddons=activeAddons.filter(addon=>String(addon.linked_inventory_item_id||'')===String(item.item_id));
      const priceCell=document.createElement('td');priceCell.textContent=linkedAddons.length?money(linkedAddons[0].amount):'—';row.insertBefore(priceCell,row.lastElementChild);
      if(linkedAddons.length){const nameLine=document.createElement('span');nameLine.className='inv-item-name-line';name.before(nameLine);nameLine.append(name,pill('Add-On','addon'));}
      row.dataset.search=`${item.item_name} ${item.item_code} ${item.unit} ${linkedAddons.map(addon=>`${addon.add_on_name} ${addon.add_on_code}`).join(' ')}`.toLowerCase();row.dataset.category=item.category;row.dataset.stock=item.is_active?(Number(item.current_stock)<=Number(item.reorder_level)?'low':'healthy'):'archived';
      const actions=cell(row,''),group=document.createElement('div');group.className='inv-row-actions';if(item.is_active)['restock','issue','return'].forEach(action=>group.append(button(action,()=>movement(action,item))));
      if(catalog.can_manage){if(item.is_active)group.append(button('Edit',()=>editItem(item)));group.append(button(item.is_active?'Archive':'Restore',()=>setItemActive(item,!item.is_active)));}actions.append(group);rows.append(row);
    });
    filters.elements.item_id.value=current;
    dropdowns.forEach(dropdown=>dropdown.render());
    filterCatalog();
  }
  async function loadLedger(){
    const params=new URLSearchParams(new FormData(filters));params.set('action','movements');params.set('limit','25');if(cursors.at(-1))params.set('before_id',cursors.at(-1));
    const data=await request(`${endpoint}?${params}`);next=data.next_before_id;ledger.replaceChildren();
    data.movements.forEach(item=>{
      const row=document.createElement('tr'),date=cell(row,'');const when=new Date(item.occurred_at);const formatted=Number.isNaN(when.getTime())?String(item.occurred_at||'Not Provided'):when.toLocaleString('en-PH',{timeZone:'Asia/Manila',year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});date.append(pill(formatted,'ledger-date'));
      const name=cell(row,'');const itemName=document.createElement('strong');itemName.textContent=item.item_name||'Not Provided';name.append(itemName);
      const type=String(item.movement_type||'').replace(/[_-]+/g,' ');cell(row,'').append(pill(titleCase(type)||'Not Provided',item.movement_type==='issue'?'amber':item.movement_type==='return'?'ledger-return':'ledger-restock'));
      cell(row,'').append(pill(String(item.quantity??'—'),'ledger-quantity'));
      [item.supplier_name,item.reason,item.performed_by_name].forEach((value,index)=>{const column=cell(row,'');if(value)column.textContent=value;else column.append(pill(index===0?'None':'Not Provided','ledger-empty'));});ledger.append(row);
    });
    document.getElementById('inventory-ledger-table').hidden=data.movements.length===0;document.getElementById('inventory-ledger-empty').hidden=data.movements.length>0;
    document.getElementById('inventory-page').textContent=`Page ${cursors.length}`;document.getElementById('inventory-previous').disabled=cursors.length===1;document.getElementById('inventory-next').disabled=!next;
  }
  async function refresh(){status.textContent='Loading inventory…';try{await loadCatalog();await loadLedger();status.textContent='';return true;}catch(error){status.textContent=error.message;return false;}}
  function filterCatalog(){const search=catalogFilters.elements.search.value.trim().toLowerCase();const stock=catalogFilters.elements.stock.value;let count=0;rows.querySelectorAll('tr').forEach(row=>{row.hidden=Boolean((search&&!row.dataset.search.includes(search))||(catalogFilters.elements.category.value&&row.dataset.category!==catalogFilters.elements.category.value)||(stock?row.dataset.stock!==stock:row.dataset.stock==='archived'));if(!row.hidden)count++;});document.getElementById('inventory-catalog-table').hidden=count===0;document.getElementById('inventory-catalog-empty').hidden=count>0;}
  catalogFilters.addEventListener('input',filterCatalog);catalogFilters.addEventListener('change',filterCatalog);catalogFilters.addEventListener('submit',event=>event.preventDefault());catalogFilters.addEventListener('reset',()=>setTimeout(()=>{dropdowns.forEach(dropdown=>{dropdown.close();dropdown.render();});filterCatalog();}));
  filters.addEventListener('submit',event=>{event.preventDefault();cursors=[null];loadLedger().catch(error=>{status.textContent=error.message;});});
  filters.addEventListener('reset',()=>setTimeout(()=>{datePickers.forEach(picker=>{picker.close();picker.sync();});dropdowns.forEach(dropdown=>{dropdown.close();dropdown.render();});cursors=[null];loadLedger().catch(error=>{status.textContent=error.message;});}));
  document.getElementById('inventory-previous').addEventListener('click',()=>{if(cursors.length>1){cursors.pop();loadLedger().catch(error=>{status.textContent=error.message;});}});
  document.getElementById('inventory-next').addEventListener('click',()=>{if(next){cursors.push(next);loadLedger().catch(error=>{status.textContent=error.message;});}});
  document.getElementById('inventory-create').addEventListener('click',()=>editItem(null));
  document.getElementById('inventory-close').addEventListener('click',()=>dialog.close());document.getElementById('inventory-cancel').addEventListener('click',()=>dialog.close());document.getElementById('inventory-refresh').addEventListener('click',refresh);refresh();
})();
