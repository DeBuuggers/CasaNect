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
  const button=(label,run)=>{const node=document.createElement('button');node.type='button';node.className='inv-button secondary';node.textContent=label;node.addEventListener('click',async()=>{node.disabled=true;try{await run();}catch(error){status.textContent=error.message;}finally{node.disabled=false;}});return node;};
  const cell=(row,value)=>{const td=document.createElement('td');td.textContent=String(value??'—');row.append(td);return td;};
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
    document.getElementById('inventory-dialog-title').textContent=title;document.getElementById('inventory-error').textContent='';fields.replaceChildren();
    form.onsubmit=async event=>{event.preventDefault();const save=form.querySelector('[type="submit"]');save.disabled=true;try{const result=await submit();dialog.close();await refresh();status.textContent=result.message;}catch(error){document.getElementById('inventory-error').textContent=error.message;}finally{save.disabled=false;}};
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
  async function remove(action,id){if(!confirm('Delete this record? Records with history or links cannot be deleted.'))return;const result=await post({action,id});await refresh();status.textContent=result.message;}
  async function loadCatalog(){
    catalog=await request(endpoint);rows.replaceChildren();addons.replaceChildren();
    const kpis=document.getElementById('inventory-kpis');kpis.replaceChildren();
    [['Inventory items',catalog.items.length],['Active items',catalog.items.filter(item=>item.is_active).length],['Low stock',catalog.low_stock.length],['Add-ons',catalog.add_ons.filter(item=>item.is_active).length]].forEach(([label,value])=>{const card=document.createElement('article');card.className='inv-kpi';const title=document.createElement('span');title.textContent=label;const count=document.createElement('strong');count.textContent=value;card.append(title,count);kpis.append(card);});
    document.getElementById('inventory-create').hidden=!catalog.can_manage;document.getElementById('addon-create').hidden=!catalog.can_manage;
    document.getElementById('inventory-low').textContent=`${catalog.low_stock.length} items at or below the reorder level.`;
    const current=filters.elements.item_id.value;filters.elements.item_id.querySelectorAll('option:not(:first-child)').forEach(option=>option.remove());
    catalog.items.forEach(item=>{
      const option=document.createElement('option');option.value=item.item_id;option.textContent=item.item_name;filters.elements.item_id.append(option);
      const row=document.createElement('tr');cell(row,`${item.item_name} (${item.item_code})`);cell(row,item.category);cell(row,`${item.current_stock} ${item.unit}`);cell(row,item.reorder_level);cell(row,item.is_active?(Number(item.current_stock)<=Number(item.reorder_level)?'Low stock':'Active'):'Inactive');
      row.dataset.search=`${item.item_name} ${item.item_code} ${item.unit}`.toLowerCase();row.dataset.category=item.category;row.dataset.stock=Number(item.current_stock)<=Number(item.reorder_level)?'low':'healthy';
      const actions=cell(row,'');if(item.is_active)['restock','issue','return'].forEach(action=>actions.append(button(action,()=>movement(action,item))));
      if(catalog.can_manage){actions.append(button('Edit',()=>editItem(item)),button('Delete',()=>remove('delete_item',item.item_id)));}rows.append(row);
    });
    filters.elements.item_id.value=current;
    filterCatalog();
    catalog.add_ons.forEach(item=>{const row=document.createElement('tr');cell(row,`${item.add_on_name} (${item.add_on_code})`);cell(row,`₱${item.amount}`);cell(row,catalog.items.find(i=>String(i.item_id)===String(item.linked_inventory_item_id))?.item_name||'—');cell(row,item.is_active?'Active':'Inactive');const actions=cell(row,'');if(catalog.can_manage&&!item.is_system&&item.kind==='add_on')actions.append(button('Edit',()=>editAddon(item)),button('Delete',()=>remove('delete_addon',item.add_on_id)));addons.append(row);});
  }
  async function loadLedger(){
    const params=new URLSearchParams(new FormData(filters));params.set('action','movements');params.set('limit','25');if(cursors.at(-1))params.set('before_id',cursors.at(-1));
    const data=await request(`${endpoint}?${params}`);next=data.next_before_id;ledger.replaceChildren();
    data.movements.forEach(item=>{const row=document.createElement('tr');[new Date(item.occurred_at).toLocaleString('en-PH',{timeZone:'Asia/Manila'}),item.item_name,item.movement_type,item.quantity,item.supplier_name,item.reason,item.performed_by_name].forEach(value=>cell(row,value));ledger.append(row);});
    document.getElementById('inventory-page').textContent=`Page ${cursors.length}`;document.getElementById('inventory-previous').disabled=cursors.length===1;document.getElementById('inventory-next').disabled=!next;
  }
  async function refresh(){status.textContent='Loading inventory…';try{await loadCatalog();await loadLedger();status.textContent=`${catalog.items.length} items`; }catch(error){status.textContent=error.message;}}
  function filterCatalog(){const search=catalogFilters.elements.search.value.trim().toLowerCase();rows.querySelectorAll('tr').forEach(row=>{row.hidden=Boolean((search&&!row.dataset.search.includes(search))||(catalogFilters.elements.category.value&&row.dataset.category!==catalogFilters.elements.category.value)||(catalogFilters.elements.stock.value&&row.dataset.stock!==catalogFilters.elements.stock.value));});}
  catalogFilters.addEventListener('input',filterCatalog);catalogFilters.addEventListener('change',filterCatalog);catalogFilters.addEventListener('submit',event=>event.preventDefault());catalogFilters.addEventListener('reset',()=>setTimeout(filterCatalog));
  filters.addEventListener('submit',event=>{event.preventDefault();cursors=[null];loadLedger().catch(error=>{status.textContent=error.message;});});
  document.getElementById('inventory-previous').addEventListener('click',()=>{if(cursors.length>1){cursors.pop();loadLedger().catch(error=>{status.textContent=error.message;});}});
  document.getElementById('inventory-next').addEventListener('click',()=>{if(next){cursors.push(next);loadLedger().catch(error=>{status.textContent=error.message;});}});
  document.getElementById('inventory-create').addEventListener('click',()=>editItem(null));document.getElementById('addon-create').addEventListener('click',()=>editAddon(null));
  document.getElementById('inventory-close').addEventListener('click',()=>dialog.close());document.getElementById('inventory-refresh').addEventListener('click',refresh);refresh();
})();
