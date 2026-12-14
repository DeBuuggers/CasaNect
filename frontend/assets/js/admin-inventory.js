(() => {
  const root=document.getElementById('inventory-database'), status=document.getElementById('inventory-status');
  const rows=document.getElementById('inventory-rows'), addons=document.getElementById('addon-rows'), ledger=document.getElementById('inventory-movements');
  const filters=document.getElementById('inventory-filters'), dialog=document.getElementById('inventory-dialog'), form=document.getElementById('inventory-form'), fields=document.getElementById('inventory-fields');
  const catalogFilters=document.getElementById('inventory-catalog-filters');
  catalogFilters.elements.search.value=new URLSearchParams(location.search).get('search')||'';
  let catalog={items:[],add_ons:[],can_manage:false}, cursors=[null], next=null;
  const endpoint='../../../backend/api/inventory.php';
  async function request(url,options){const response=await fetch(url,options);const data=await response.json();if(!response.ok)throw new Error(data.message||'Inventory request failed.');return data;}
  async function post(values){const body=new URLSearchParams({csrf:root.dataset.csrf,...values});return request(endpoint,{method:'POST',body});}
  const button=(label,run)=>{const tones={restock:'positive',issue:'attention',return:'info',Edit:'info',Delete:'danger'};const node=document.createElement('button');node.type='button';node.className=`inv-button secondary${tones[label]?` inv-action-${tones[label]}`:''}`;node.textContent=label[0].toUpperCase()+label.slice(1);node.addEventListener('click',async()=>{node.disabled=true;try{await run();}catch(error){status.textContent=error.message;}finally{node.disabled=false;}});return node;};
  const cell=(row,value)=>{const td=document.createElement('td');td.textContent=String(value??'—');row.append(td);return td;};
  const money=value=>new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP'}).format(Number(value));
  const pill=(value,tone='')=>{const node=document.createElement('span');node.className=`inv-pill${tone?` ${tone}`:''}`;node.textContent=value;return node;};
  function field(label,name,value='',type='text'){
    const wrapper=document.createElement('label');wrapper.textContent=label;const input=document.createElement('input');input.name=name;input.type=type;
    if(type==='checkbox')input.checked=Boolean(value);else input.value=value??'';
    wrapper.append(input);fields.append(wrapper);return input;
  }
  function selectField(label,name,options,value=''){
    const wrapper=document.createElement('label');wrapper.textContent=label;const input=document.createElement('select');input.name=name;
    options.forEach(([key,text])=>{const option=document.createElement('option');option.value=key;option.textContent=text;option.selected=String(key)===String(value);input.append(option);});
    wrapper.append(input);fields.append(wrapper);return input;
  }
  function open(title,submit){
    document.getElementById('inventory-dialog-title').textContent=title;document.getElementById('inventory-error').textContent='';fields.replaceChildren();form.querySelector('[type="submit"]').textContent='Save';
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
    open(item?'Edit item':'Add inventory item',()=>post({action:'item',item_id:item?.item_id||'',code:form.elements.code.value,name:form.elements.name.value,category:form.elements.category.value,unit:form.elements.unit.value,reorder_level:form.elements.reorder_level.value,complimentary_qty:form.elements.complimentary_qty.value,unit_cost:form.elements.unit_cost.value,is_active:String(form.elements.is_active.checked)}));
    field('Code','code',item?.item_code||'').required=true;field('Name','name',item?.item_name||'').required=true;
    selectField('Category','category',['linen','toiletry','amenity','consumable','equipment','cleaning'].map(x=>[x,x]),item?.category||'linen');
    field('Unit','unit',item?.unit||'piece').required=true;
    [['Reorder level','reorder_level',item?.reorder_level??0],['Complimentary per guest','complimentary_qty',item?.complimentary_qty_per_guest??0],['Unit cost','unit_cost',item?.unit_cost??0]].forEach(([label,name,value])=>{const input=field(label,name,value,'number');input.min='0';input.step=name==='unit_cost'?'0.01':'1';input.required=true;});
    field('Active','is_active',item?.is_active??true,'checkbox');dialog.showModal();
  }
  function editAddon(item){
    open(item?'Edit add-on':'Add add-on',()=>post({action:'addon',add_on_id:item?.add_on_id||'',code:form.elements.code.value,name:form.elements.name.value,amount:form.elements.amount.value,linked_item_id:form.elements.linked_item_id.value,inventory_qty:form.elements.inventory_qty.value,is_active:String(form.elements.is_active.checked)}));
    field('Code','code',item?.add_on_code||'').required=true;field('Name','name',item?.add_on_name||'').required=true;
    const amount=field('Price','amount',item?.amount??0,'number');amount.min='0';amount.step='0.01';amount.required=true;
    selectField('Linked inventory item (optional)','linked_item_id',[['','None'],...catalog.items.filter(i=>i.is_active||String(i.item_id)===String(item?.linked_inventory_item_id)).map(i=>[i.item_id,i.item_name])],item?.linked_inventory_item_id||'');
    const qty=field('Stock units per add-on','inventory_qty',item?.inventory_qty_per_unit??1,'number');qty.min='1';qty.step='1';qty.required=true;
    field('Active','is_active',item?.is_active??true,'checkbox');dialog.showModal();
  }
  function remove(action,id){open('Delete record',()=>post({action,id}));const notice=document.createElement('p');notice.className='inv-guard';notice.textContent='Delete this record? Records with history or links cannot be deleted.';fields.append(notice);form.querySelector('[type="submit"]').textContent='Delete';dialog.showModal();}
  async function loadCatalog(){
    catalog=await request(endpoint);rows.replaceChildren();addons.replaceChildren();
    const kpis=document.getElementById('inventory-kpis');kpis.replaceChildren();
    [['Inventory items',catalog.items.length],['Active items',catalog.items.filter(item=>item.is_active).length],['Low stock',catalog.low_stock.length],['Add-ons',catalog.add_ons.filter(item=>item.is_active).length]].forEach(([label,value])=>{const col=document.createElement('div');col.className='col';const card=document.createElement('article');card.className='inv-kpi';const title=document.createElement('span');title.textContent=label;const count=document.createElement('strong');count.textContent=value;card.append(title,count);col.append(card);kpis.append(col);});
    document.getElementById('inventory-create').hidden=!catalog.can_manage;document.getElementById('addon-create').hidden=!catalog.can_manage;
    const lowNotice=document.getElementById('inventory-low');lowNotice.textContent=catalog.low_stock.length?`${catalog.low_stock.length} ${catalog.low_stock.length===1?'item is':'items are'} at or below the reorder level.`:'No low-stock items.';lowNotice.classList.toggle('is-clear',catalog.low_stock.length===0);
    const current=filters.elements.item_id.value;filters.elements.item_id.querySelectorAll('option:not(:first-child)').forEach(option=>option.remove());
    catalog.items.forEach(item=>{
      const option=document.createElement('option');option.value=item.item_id;option.textContent=item.item_name;filters.elements.item_id.append(option);
      const row=document.createElement('tr');const itemCell=cell(row,'');const name=document.createElement('strong');name.textContent=item.item_name;const code=document.createElement('small');code.textContent=item.item_code;itemCell.append(name,code);cell(row,item.category);const stock=cell(row,'');const stockValue=document.createElement('strong');stockValue.textContent=`${item.current_stock} ${item.unit}`;stock.append(stockValue);cell(row,item.reorder_level);const low=Number(item.current_stock)<=Number(item.reorder_level);cell(row,'').append(pill(item.is_active?(low?'Low stock':'Active'):'Inactive',item.is_active&&low?'amber':''));
      row.dataset.search=`${item.item_name} ${item.item_code} ${item.unit}`.toLowerCase();row.dataset.category=item.category;row.dataset.stock=Number(item.current_stock)<=Number(item.reorder_level)?'low':'healthy';
      const actions=cell(row,''),group=document.createElement('div');group.className='inv-row-actions';if(item.is_active)['restock','issue','return'].forEach(action=>group.append(button(action,()=>movement(action,item))));
      if(catalog.can_manage){group.append(button('Edit',()=>editItem(item)),button('Delete',()=>remove('delete_item',item.item_id)));}actions.append(group);rows.append(row);
    });
    filters.elements.item_id.value=current;
    filterCatalog();
    catalog.add_ons.forEach(item=>{
      const col=document.createElement('div');col.className='col';const card=document.createElement('article');card.className='inv-addon-card';
      const heading=document.createElement('div');heading.className='inv-addon-heading';const name=document.createElement('h3');name.textContent=item.add_on_name;heading.append(name,pill(item.is_active?'Active':'Inactive'));
      const code=document.createElement('small');code.textContent=item.add_on_code;const price=document.createElement('strong');price.className='inv-addon-price';price.textContent=money(item.amount);
      const linked=document.createElement('p');linked.textContent=`Linked item: ${catalog.items.find(i=>String(i.item_id)===String(item.linked_inventory_item_id))?.item_name||'None'}`;
      card.append(heading,code,price,linked);
      if(catalog.can_manage&&!item.is_system&&item.kind==='add_on'){const actions=document.createElement('div');actions.className='inv-row-actions';actions.append(button('Edit',()=>editAddon(item)),button('Delete',()=>remove('delete_addon',item.add_on_id)));card.append(actions);}
      col.append(card);addons.append(col);
    });
    document.getElementById('addon-empty').hidden=catalog.add_ons.length>0;
  }
  async function loadLedger(){
    const params=new URLSearchParams(new FormData(filters));params.set('action','movements');params.set('limit','25');if(cursors.at(-1))params.set('before_id',cursors.at(-1));
    const data=await request(`${endpoint}?${params}`);next=data.next_before_id;ledger.replaceChildren();
    data.movements.forEach(item=>{const row=document.createElement('tr');cell(row,new Date(item.occurred_at).toLocaleString('en-PH',{timeZone:'Asia/Manila'}));cell(row,item.item_name);cell(row,'').append(pill(item.movement_type,item.movement_type==='issue'?'amber':''));[item.quantity,item.supplier_name,item.reason,item.performed_by_name].forEach(value=>cell(row,value));ledger.append(row);});
    document.getElementById('inventory-ledger-table').hidden=data.movements.length===0;document.getElementById('inventory-ledger-empty').hidden=data.movements.length>0;
    document.getElementById('inventory-page').textContent=`Page ${cursors.length}`;document.getElementById('inventory-previous').disabled=cursors.length===1;document.getElementById('inventory-next').disabled=!next;
  }
  async function refresh(){status.textContent='Loading inventory…';try{await loadCatalog();await loadLedger();status.textContent='';return true;}catch(error){status.textContent=error.message;return false;}}
  function filterCatalog(){const search=catalogFilters.elements.search.value.trim().toLowerCase();let count=0;rows.querySelectorAll('tr').forEach(row=>{row.hidden=Boolean((search&&!row.dataset.search.includes(search))||(catalogFilters.elements.category.value&&row.dataset.category!==catalogFilters.elements.category.value)||(catalogFilters.elements.stock.value&&row.dataset.stock!==catalogFilters.elements.stock.value));if(!row.hidden)count++;});document.getElementById('inventory-catalog-table').hidden=count===0;document.getElementById('inventory-catalog-empty').hidden=count>0;}
  catalogFilters.addEventListener('input',filterCatalog);catalogFilters.addEventListener('change',filterCatalog);catalogFilters.addEventListener('submit',event=>event.preventDefault());catalogFilters.addEventListener('reset',()=>setTimeout(filterCatalog));
  filters.addEventListener('submit',event=>{event.preventDefault();cursors=[null];loadLedger().catch(error=>{status.textContent=error.message;});});
  document.getElementById('inventory-previous').addEventListener('click',()=>{if(cursors.length>1){cursors.pop();loadLedger().catch(error=>{status.textContent=error.message;});}});
  document.getElementById('inventory-next').addEventListener('click',()=>{if(next){cursors.push(next);loadLedger().catch(error=>{status.textContent=error.message;});}});
  document.getElementById('inventory-create').addEventListener('click',()=>editItem(null));document.getElementById('addon-create').addEventListener('click',()=>editAddon(null));
  document.getElementById('inventory-close').addEventListener('click',()=>dialog.close());document.getElementById('inventory-refresh').addEventListener('click',refresh);refresh();
})();
