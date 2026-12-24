import {$,el,clockString} from '../core/utils.js';
import {bus} from '../core/bus.js';
import {inv} from '../inventory/inventory.js';
import {itemName,itemDef,maxStack} from '../data/items.js';
import {iconFor,HEART,flatTileIcon,clearIconCache} from '../gfx/icons.js';
import {T} from '../gfx/textures.js';
import {player} from '../player/player.js';
import {settings} from '../core/settings.js';
let hp=20,nameT=null;
export function initHUD(){
  const bar=$('hotbar');bar.innerHTML='';
  for(let i=0;i<9;i++){
    const s=el('div','hslot');s.dataset.i=i;
    s.innerHTML=`<span class="key">${i+1}</span><img class="pix" alt=""><span class="cnt"></span>`;
    s.addEventListener('click',()=>bus.emit('slot',i));
    bar.appendChild(s);
  }
  bus.on('inv:changed',refreshHotbar);
  bus.on('hp',refreshHearts);
  bus.on('pickup',showPickup);
  bus.on('pack:applied',refreshIcons);
  refreshIcons();refreshHotbar();refreshHearts();
}
export function refreshIcons(){
  $('tbLogo').querySelector('img').src=iconFor(1);
  $('chipCoal').querySelector('img').src=iconFor(101);
  $('chipIron').querySelector('img').src=iconFor(102);
  $('chipDiam').querySelector('img').src=iconFor(103);
  $('loading').style.backgroundImage=`url(${flatTileIcon(T.DIRT,64)})`;
  let fav=document.querySelector('link[rel=icon]');
  if(!fav){fav=document.createElement('link');fav.rel='icon';document.head.appendChild(fav)}
  fav.href=iconFor(1);
  clearIconCache();refreshHotbar();
}
export function refreshHotbar(){
  const bar=$('hotbar');
  [...bar.children].forEach((s,i)=>{
    const st=inv.hotbar[i];
    s.classList.toggle('sel',i===inv.selected);
    const img=s.querySelector('img');
    if(st){img.src=iconFor(st.id);img.style.opacity=1}
    else{img.removeAttribute('src');img.style.opacity=0}
    s.querySelector('.cnt').textContent=st?(bus.mode==='creat'?'∞':(st.n>1?st.n:'')):'';
    let dur=s.querySelector('.dur');
    if(st&&st.dur!==undefined){
      const d=itemDef(st.id);
      if(d?.tool&&st.dur<d.tool.durability){
        if(!dur){dur=el('div','dur');dur.appendChild(el('i'));s.appendChild(dur)}
        const p=Math.max(0,st.dur/d.tool.durability);
        dur.firstElementChild.style.width=(p*100)+'%';
        dur.firstElementChild.style.background=`hsl(${p*120},80%,45%)`;
      }else if(dur)dur.remove();
    }else if(dur)dur.remove();
  });
  refreshResources();
}
export function refreshResources(){
  const count=id=>inv.hotbar.concat(inv.main).reduce((a,s)=>a+(s&&s.id===id?s.n:0),0);
  $('resCoal').textContent=count(101);
  $('resIron').textContent=count(102);
  $('resDiam').textContent=count(103);
}
export function pulseSlot(i){const s=$('hotbar').children[i];if(!s)return;s.classList.remove('pop');void s.offsetWidth;s.classList.add('pop')}
export function refreshHearts(){
  const h=$('hearts');
  if(bus.mode==='creat'){h.classList.add('hidden');return}
  h.classList.remove('hidden');h.classList.toggle('low',player.hp<=6);
  let html='';
  for(let i=0;i<10;i++){const v=player.hp-i*2;html+=`<img class="pix" src="${v>=2?HEART.full:v===1?HEART.half:HEART.empty}">`}
  h.innerHTML=html;
}
export function showItemName(id){
  const n=$('blockname');n.textContent=itemName(id);n.classList.add('show');
  clearTimeout(nameT);nameT=setTimeout(()=>n.classList.remove('show'),1300);
}
export function showPickup(id,n){
  const box=$('pickups');
  const d=el('div','pickup');
  d.innerHTML=`<img class="pix" src="${iconFor(id)}" alt=""><span></span>`;
  d.querySelector('span').textContent=`+${n} ${itemName(id)}`;
  box.appendChild(d);
  while(box.children.length>5)box.firstChild.remove();
  setTimeout(()=>{d.classList.add('out');setTimeout(()=>d.remove(),600)},1800);
  if(id===101||id===102||id===103){
    const chip=id===101?$('chipCoal'):id===102?$('chipIron'):$('chipDiam');
    chip.classList.remove('pop');void chip.offsetWidth;chip.classList.add('pop');
  }
}
export function toast(kind,icon,title,name){
  const t=el('div','toast'+(kind==='info'?' info':kind==='net'?' net':''));
  t.innerHTML='<div class="ticon"></div><div><div class="tt"></div><div class="tn"></div></div>';
  t.querySelector('.ticon').textContent=icon;t.querySelector('.tt').textContent=title;t.querySelector('.tn').textContent=name;
  const box=$('toasts');box.appendChild(t);
  while(box.children.length>3)box.firstChild.remove();
  setTimeout(()=>{t.classList.add('out');setTimeout(()=>t.remove(),450)},4200);
}
export function hurtFlash(){
  const f=$('hurtfx');f.classList.remove('show');void f.offsetWidth;f.classList.add('show');
  const h=$('hearts');h.classList.remove('shake');void h.offsetWidth;h.classList.add('shake');
}
let hintIdx=0,hintT=0;
const HINTS=[
  'ЛКМ — добывать, ПКМ — ставить. Начните с дерева!',
  'E — инвентарь. Бревно → доски → палки → верстак.',
  'Поставьте верстак и нажмите по нему ПКМ — крафт 3×3.',
  'Кирка открывает камень. Каменная кирка — железо.',
  'Печь: руда сверху, топливо снизу. Песок → стекло.',
  'Сундук хранит 27 стаков. Q — выбросить предмет.',
  'Алмазы ниже Y=14, нужна железная кирка.',
  'T — чат, меню → Мультиплеер — игра с друзьями.'
];
export function updateHints(dt){
  if(!settings.hints){$('hint').classList.add('hidden');return}
  hintT+=dt;
  if(hintT>8&&hintIdx<HINTS.length){
    const h=$('hint');h.textContent=HINTS[hintIdx++];h.classList.remove('hidden');h.style.opacity=1;hintT=0;
  }
  if(hintIdx>=HINTS.length&&hintT>5)$('hint').style.opacity=0;
}
export function resetHints(){hintIdx=0;hintT=0}
export function showHint(text){const h=$('hint');h.textContent=text;h.classList.remove('hidden');h.style.opacity=1;hintT=-6}
export function refreshClock(time,day,elev){$('clock').textContent=`${elev>0?'☀️':'🌙'} ${clockString(time)} • Д${day}`}
export function refreshDebug(o){
  const d=$('debug');
  if(o.full){
    d.innerHTML=`VoxelCraft v3.0 • ${o.fps} fps<br>XYZ: ${player.x.toFixed(1)} / ${player.y.toFixed(1)} / ${player.z.toFixed(1)}<br>Чанков: ${o.chunks} • вызовов: ${o.calls}<br>Треугольников: ${o.tris.toLocaleString('ru')}<br>Сид: ${o.seed} • ${o.mode}${o.fly?' • полёт':''}<br>Пак: ${o.pack} • TP ${o.tp}px<br>Сеть: ${o.net} • дропов: ${o.drops}<br>Предметов: ${o.items}/36`;
    $('resbar').classList.add('hidden');
  }else{
    d.textContent=`XYZ ${player.x.toFixed(0)} / ${player.y.toFixed(0)} / ${player.z.toFixed(0)} • ${o.fps} fps`;
    $('resbar').classList.remove('hidden');
  }
}
