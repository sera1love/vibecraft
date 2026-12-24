import {$,el,clamp} from '../core/utils.js';
import {bus} from '../core/bus.js';
import {inv,slotClick,changed,countOf,addItem,addTo} from './inventory.js';
import {craft,setCraftSize,currentRecipe,resultStack,takeResult,craftAll,returnCraftItems,fillRecipe,canFill} from './crafting.js';
import {RECIPES,smeltResult,fuelItems} from '../data/recipes.js';
import {CATALOG,itemName,itemDef,maxStack,makeStack} from '../data/items.js';
import {iconFor,itemTooltip,clearIconCache} from '../gfx/icons.js';
import {getBE,slotAccepts,beProgress,beFuel} from '../world/blockentities.js';
import {spawnDrop} from '../world/drops.js';
import {player} from '../player/player.js';
import {Audio} from '../assets/audio.js';
let open=false,container=null,be=null,hover=null,bookVisible=true,creativeVisible=false;
const grids={};
export function isOpen(){return open}
export function initInventoryUI(){
  grids.main=$('invMain');grids.hotbar=$('invHotbar');grids.craft=$('craftGrid');grids.chest=$('chestGrid');grids.creative=$('creativeGrid');
  buildGrid(grids.main,'main',27);buildGrid(grids.hotbar,'hotbar',9);buildGrid(grids.chest,'chest',27);
  document.addEventListener('mousemove',e=>{
    const c=$('cursorItem');
    if(!c.classList.contains('hidden')){c.style.left=e.clientX+'px';c.style.top=e.clientY+'px'}
    const t=$('tooltip');
    if(!t.classList.contains('hidden')){
      t.style.left=Math.min(innerWidth-t.offsetWidth-10,e.clientX+16)+'px';
      t.style.top=Math.min(innerHeight-t.offsetHeight-10,e.clientY+16)+'px';
    }
  });
  $('inventory').addEventListener('mousedown',e=>{
    const s=e.target.closest('.slot');if(!s)return;
    e.preventDefault();
    handleClick(s.dataset.c,+s.dataset.i,e.button,e.shiftKey);
  });
  $('inventory').addEventListener('mouseover',e=>{
    const s=e.target.closest('.slot');if(!s){hideTooltip();return}
    hover={c:s.dataset.c,i:+s.dataset.i,id:s.dataset.id?+s.dataset.id:null};
    showTooltip(hover);
  });
  $('inventory').addEventListener('mouseout',e=>{if(!e.relatedTarget||!e.relatedTarget.closest?.('.slot'))hideTooltip()});
  $('invClose').onclick=()=>closeInventory();
  $('btnBookToggle').onclick=()=>{bookVisible=!bookVisible;creativeVisible=false;render()};
  $('btnCreativeToggle').onclick=()=>{creativeVisible=!creativeVisible;bookVisible=!creativeVisible;render()};
  $('recipeSearch').oninput=()=>renderRecipes();
  $('creativeSearch').oninput=()=>renderCreative();
  $('recipeList').addEventListener('click',e=>{
    const r=e.target.closest('.recipe');if(!r)return;
    const res=fillRecipe(RECIPES[+r.dataset.idx]);
    if(!res.ok)bus.emit('toast','info','📖','Не получилось',res.reason);else Audio.click();
    render();
  });
  $('creativeGrid').addEventListener('mousedown',e=>{
    const s=e.target.closest('.slot');if(!s)return;
    e.preventDefault();
    const id=+s.dataset.id,st=makeStack(id,maxStack(id));
    if(e.shiftKey){addItem(st);Audio.pop()}else{inv.cursor=st;changed()}
    render();
  });
  document.addEventListener('keydown',e=>{
    if(!open)return;
    if(e.target&&/INPUT/.test(e.target.tagName))return;
    if(e.code==='KeyE'||e.code==='Escape'){
      e.preventDefault();e.stopImmediatePropagation();closeInventory();return;
    }
    if(e.code==='KeyQ'&&hover){e.preventDefault();dropHovered(e.ctrlKey);return}
    if(e.code.startsWith('Digit')&&hover){
      const n=+e.code.slice(5);if(n<1||n>9)return;
      const list=listOf(hover.c);if(!list||hover.c==='hotbar')return;
      const tmp=list[hover.i];list[hover.i]=inv.hotbar[n-1];inv.hotbar[n-1]=tmp;changed();render();
    }
  });
  bus.on('inv:changed',()=>{if(open)render()});
  bus.on('be:tick',()=>{if(open&&container==='furnace')renderFurnace()});
  bus.on('pack:applied',()=>{clearIconCache();if(open)render()});
}
function buildGrid(root,key,count){
  root.innerHTML='';
  for(let i=0;i<count;i++){const d=el('div','slot');d.dataset.c=key;d.dataset.i=i;root.appendChild(d)}
}
function listOf(key){
  if(key==='main')return inv.main;
  if(key==='hotbar')return inv.hotbar;
  if(key==='craft')return craft.slots;
  if(key==='chest'||key==='furnace')return be?.slots||null;
  return null;
}
function handleClick(key,index,button,shift){
  if(key==='creative')return;
  if(key==='result'){
    if(shift)craftAll();else takeResult(true);
    Audio.click();render();return;
  }
  const list=listOf(key);if(!list)return;
  if(key==='furnace'&&index===2){
    const s=list[2];if(!s)return;
    if(shift){
      let left=addTo(inv.hotbar,s);
      if(left>0)left=addTo(inv.main,{...s,n:left});
      if(left<=0)list[2]=null;else s.n=left;
    }else if(inv.cursor){
      if(inv.cursor.id!==s.id){Audio.deny();return}
      const take=Math.min(maxStack(s.id)-inv.cursor.n,s.n);
      if(take<=0){Audio.deny();return}
      inv.cursor.n+=take;s.n-=take;if(s.n<=0)list[2]=null;
    }else{inv.cursor=s;list[2]=null}
    changed();Audio.pop();render();return;
  }
  if(inv.cursor&&key==='furnace'&&!slotAccepts(be,index,inv.cursor)){Audio.deny();return}
  if(shift&&(key==='chest'||key==='furnace')){
    const s=list[index];if(!s)return;
    let left=addTo(inv.hotbar,s);
    if(left>0)left=addTo(inv.main,{...s,n:left});
    if(left<=0)list[index]=null;else s.n=left;
    changed();Audio.click();render();return;
  }
  if(shift&&(key==='main'||key==='hotbar')&&be){
    const s=list[index];if(!s)return;
    if(container==='chest'){
      const left=addTo(be.slots,s);
      if(left<=0)list[index]=null;else s.n=left;
    }else if(container==='furnace'){
      const target=smeltResult(s.id)?0:(fuelItems(s.id)>0?1:-1);
      if(target<0){Audio.deny();return}
      const cur=be.slots[target];
      if(!cur){be.slots[target]=s;list[index]=null}
      else if(cur.id===s.id){
        const add=Math.min(maxStack(s.id)-cur.n,s.n);
        cur.n+=add;s.n-=add;if(s.n<=0)list[index]=null;
      }else{Audio.deny();return}
    }
    changed();Audio.click();render();return;
  }
  slotClick(list,index,button,shift);
  Audio.click();render();
}
function dropHovered(all){
  const list=listOf(hover.c);if(!list)return;
  const s=list[hover.i];if(!s)return;
  const n=all?s.n:1;
  spawnDrop(player.x,player.y+1.2,player.z,{...s,n},-Math.sin(player.yaw)*3,2,-Math.cos(player.yaw)*3);
  s.n-=n;if(s.n<=0)list[hover.i]=null;
  changed();Audio.pop();render();
}
function paintSlot(node,stack){
  node.innerHTML='';
  if(!stack)return;
  const img=el('img','pix');img.src=iconFor(stack.id);img.alt='';node.appendChild(img);
  if(stack.n>1)node.appendChild(el('span','cnt',String(stack.n)));
  if(stack.dur!==undefined){
    const d=itemDef(stack.id);
    if(d?.tool&&stack.dur<d.tool.durability){
      const bar=el('div','dur'),fill=el('i'),p=clamp(stack.dur/d.tool.durability,0,1);
      fill.style.width=(p*100)+'%';fill.style.background=`hsl(${p*120},80%,45%)`;
      bar.appendChild(fill);node.appendChild(bar);
    }
  }
}
function showTooltip(h){
  let stack=null;
  if(h.c==='result')stack=resultStack();
  else if(h.c==='creative')stack=h.id?makeStack(h.id,1):null;
  else{const list=listOf(h.c);stack=list?list[h.i]:null}
  if(!stack){hideTooltip();return}
  const info=itemTooltip(stack.id),t=$('tooltip');
  t.innerHTML='<div class="tn"></div><div class="td"></div>';
  t.querySelector('.tn').textContent=info.name+(stack.n>1?` ×${stack.n}`:'');
  let desc=info.desc;
  if(stack.dur!==undefined){const d=itemDef(stack.id);desc+=`<br>Износ: <b>${stack.dur}/${d.tool.durability}</b>`}
  if(h.c==='result')desc+='<br><span class="tw">ЛКМ — забрать · Shift — всё</span>';
  if(h.c==='creative')desc+='<br><span class="tw">ЛКМ — стак · Shift — в инвентарь</span>';
  t.querySelector('.td').innerHTML=desc;
  t.classList.remove('hidden');
}
function hideTooltip(){$('tooltip').classList.add('hidden')}
function renderCursor(){
  const c=$('cursorItem');
  if(!inv.cursor){c.classList.add('hidden');return}
  c.classList.remove('hidden');
  c.innerHTML=`<img class="pix" src="${iconFor(inv.cursor.id)}" alt="">`+(inv.cursor.n>1?`<span class="cnt">${inv.cursor.n}</span>`:'');
}
function renderFurnace(){
  if(!be)return;
  $('furnaceBox').querySelectorAll('.slot').forEach(n=>paintSlot(n,be.slots[+n.dataset.i]));
  $('furFlame').firstElementChild.style.height=(beFuel(be)*100)+'%';
  const p=beProgress(be);
  $('furArrow').style.width=(p*100)+'%';
  $('furPct').textContent=Math.round(p*100)+'%';
}
function renderRecipes(){
  const q=($('recipeSearch').value||'').toLowerCase(),list=$('recipeList');
  list.innerHTML='';
  RECIPES.forEach((r,idx)=>{
    const name=itemName(r.out.id);
    if(q&&!name.toLowerCase().includes(q))return;
    const ok=canFill(r)&&r.grid<=craft.size;
    const row=el('div','recipe '+(ok?'can':'cant'));row.dataset.idx=idx;
    const img=el('img','ri pix');img.src=iconFor(r.out.id);row.appendChild(img);
    const box=el('div');box.style.flex='1';
    box.appendChild(el('div','rn',(r.out.n>1?r.out.n+'× ':'')+name));
    const need=el('div','rneed');
    for(const id in r.needs){
      const have=countOf(+id),req=r.needs[id];
      const s=el('span',have<req?'miss':'');
      const i2=el('img','pix');i2.src=iconFor(+id);s.appendChild(i2);
      s.appendChild(document.createTextNode(`${have}/${req}`));
      need.appendChild(s);
    }
    box.appendChild(need);row.appendChild(box);
    row.appendChild(el('span','gridTag',r.grid+'×'+r.grid));
    list.appendChild(row);
  });
  if(!list.children.length)list.appendChild(el('div','note','Ничего не найдено'));
}
function renderCreative(){
  const q=($('creativeSearch').value||'').toLowerCase(),g=grids.creative;
  g.innerHTML='';
  CATALOG.forEach(id=>{
    const d=itemDef(id);if(!d)return;
    if(q&&!d.name.toLowerCase().includes(q))return;
    const s=el('div','slot');s.dataset.c='creative';s.dataset.i=0;s.dataset.id=id;
    paintSlot(s,makeStack(id,1));g.appendChild(s);
  });
}
export function render(){
  const title=container==='chest'?'Сундук':container==='furnace'?'Печь':container==='craft'?'Верстак':'Инвентарь';
  $('invTitle').textContent=title;
  $('craftLabel').textContent='Крафт '+craft.size+'×'+craft.size;
  $('containerArea').classList.toggle('hidden',!be||container==='craft');
  $('chestGrid').classList.toggle('hidden',container!=='chest');
  $('furnaceBox').classList.toggle('hidden',container!=='furnace');
  if(container==='chest')$('containerLabel').textContent='Сундук — 27 слотов';
  if(container==='furnace')$('containerLabel').textContent='Печь — плавка и топливо';
  grids.craft.style.gridTemplateColumns=`repeat(${craft.size},1fr)`;
  if(grids.craft.children.length!==craft.slots.length)buildGrid(grids.craft,'craft',craft.slots.length);
  [...grids.main.children].forEach((n,i)=>paintSlot(n,inv.main[i]));
  [...grids.hotbar.children].forEach((n,i)=>{paintSlot(n,inv.hotbar[i]);n.classList.toggle('hot',i===inv.selected)});
  [...grids.craft.children].forEach((n,i)=>paintSlot(n,craft.slots[i]));
  if(container==='chest')[...grids.chest.children].forEach((n,i)=>paintSlot(n,be.slots[i]));
  if(container==='furnace')renderFurnace();
  const res=resultStack(),rnode=$('craftResult');
  paintSlot(rnode,res);rnode.classList.add('result');rnode.classList.toggle('ready',!!res);
  $('craftOutName').textContent=res?itemName(res.id):'—';
  const hint=$('craftHint');
  if(res){hint.textContent='ЛКМ — забрать результат, Shift+ЛКМ — скрафтить всё';hint.classList.add('ok')}
  else{hint.textContent=craft.size===2?'Для сложных рецептов поставьте верстак и нажмите по нему ПКМ':'Положите материалы или выберите рецепт справа';hint.classList.remove('ok')}
  $('invStats').innerHTML=`Режим: <b>${bus.mode==='creat'?'Творчество':'Выживание'}</b><br>Здоровье: <span class="hp"><b>${player.hp}/20</b></span><br>Предметов: <b>${inv.main.concat(inv.hotbar).filter(Boolean).length}/36</b><br>В руке: <b>${inv.hotbar[inv.selected]?itemName(inv.hotbar[inv.selected].id):'руки'}</b>`;
  $('btnCreativeToggle').classList.toggle('hidden',bus.mode!=='creat');
  $('bookPanel').classList.toggle('hidden',!bookVisible||creativeVisible);
  $('creativePanel').classList.toggle('hidden',!creativeVisible);
  renderCursor();renderRecipes();if(creativeVisible)renderCreative();
}
export function openInventory(type='player',x=0,y=0,z=0){
  container=type==='player'?null:type;
  be=container?getBE(x,y,z):null;
  if(container&&!be)container=null;
  setCraftSize(container==='craft'?3:2);
  open=true;bookVisible=true;creativeVisible=false;hover=null;
  $('recipeSearch').value='';$('creativeSearch').value='';
  $('inventory').classList.remove('hidden');
  bus.uiBlocked=true;
  bus.emit('ui-open','inventory');
  render();
}
export function closeInventory(){
  if(!open)return;
  returnCraftItems();
  if(inv.cursor){
    const s=inv.cursor;inv.cursor=null;
    const left=addTo(inv.hotbar,s);
    const rest=left>0?addTo(inv.main,{...s,n:left}):0;
    if(rest>0)spawnDrop(player.x,player.y+1.2,player.z,{...s,n:rest},0,2,0);
    changed();
  }
  open=false;container=null;be=null;hover=null;
  $('inventory').classList.add('hidden');
  $('cursorItem').classList.add('hidden');hideTooltip();
  bus.uiBlocked=false;
  bus.emit('ui-close','inventory');
}
export function refreshAfterPack(){clearIconCache();if(open)render()}
