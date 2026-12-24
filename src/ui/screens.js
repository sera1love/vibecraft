import {$,el} from '../core/utils.js';
import {bus} from '../core/bus.js';
import {settings,saveSettings,IS_TOUCH} from '../core/settings.js';
import {store} from '../core/storage.js';
import {setCloudsVisible} from '../gfx/sky.js';
import {PackMusic} from '../assets/audio.js';
import {iconFor} from '../gfx/icons.js';
import {itemName} from '../data/items.js';
const SCREENS=['loading','menu','pause','assets','mp','death','error'];
export const ACH=[
 {id:'mine1',icon:'⛏️',name:'Каменный век',desc:'Добудьте первый блок',goal:1,get:c=>c.mined},
 {id:'wood',icon:'🌲',name:'Лесоруб',desc:'Добудьте 10 брёвен',goal:10,get:c=>c.wood},
 {id:'planks',icon:'🪵',name:'Столяр',desc:'Скрафтите доски',goal:1,get:c=>c.planks},
 {id:'table',icon:'🧰',name:'Мастерская',desc:'Поставьте верстак',goal:1,get:c=>c.table},
 {id:'tool',icon:'🔨',name:'Первый инструмент',desc:'Скрафтите любой инструмент',goal:1,get:c=>c.tools},
 {id:'stone',icon:'🪨',name:'Каменщик',desc:'Добудьте 25 булыжника',goal:25,get:c=>c.stone},
 {id:'furnace',icon:'🔥',name:'Плавильщик',desc:'Выплавьте что-нибудь в печи',goal:1,get:c=>c.smelt},
 {id:'iron',icon:'⚙️',name:'Железный век',desc:'Выплавьте 5 слитков',goal:5,get:c=>c.iron},
 {id:'diamond',icon:'💎',name:'АЛМАЗЫ!',desc:'Найдите алмаз',goal:1,get:c=>c.diamond},
 {id:'rich',icon:'👑',name:'Сокровищница',desc:'Добудьте 5 алмазов',goal:5,get:c=>c.diamond},
 {id:'chest',icon:'📦',name:'Хранитель',desc:'Поставьте сундук',goal:1,get:c=>c.chest},
 {id:'build',icon:'🏗️',name:'Архитектор',desc:'Поставьте 50 блоков',goal:50,get:c=>c.placed},
 {id:'deep',icon:'🕳️',name:'В глубины',desc:'Спуститесь ниже Y=10',goal:1,get:c=>c.minY<=10?1:0},
 {id:'peak',icon:'🏔️',name:'Выше облаков',desc:'Поднимитесь выше Y=60',goal:1,get:c=>c.maxY>=60?1:0},
 {id:'night',icon:'🌙',name:'Ночной дозор',desc:'Встретьте полночь',goal:1,get:c=>c.night},
 {id:'swim',icon:'🌊',name:'Аквалангист',desc:'15 с под водой',goal:15,get:c=>c.swim},
 {id:'friend',icon:'🤝',name:'Не один',desc:'Поиграйте в мультиплеере',goal:1,get:c=>c.mp}];
let unlocked=new Set(store.get('vc_ach',[]));
export function checkAch(counters){
  for(const a of ACH){
    if(unlocked.has(a.id))continue;
    if(a.get(counters)>=a.goal){
      unlocked.add(a.id);store.set('vc_ach',[...unlocked]);
      bus.emit('toast','ach',a.icon,'Достижение получено!',a.name);
      bus.emit('achievement');
    }
  }
}
export function renderAch(counters){
  const list=$('achList');list.innerHTML='';
  ACH.forEach(a=>{
    const done=unlocked.has(a.id),v=Math.min(a.goal,a.get(counters)),pct=Math.round(v/a.goal*100);
    const row=el('div','ach'+(done?' done':''));
    row.innerHTML=`<div class="ai">${a.icon}</div><div style="flex:1"><div class="an"></div><div class="ad"></div>${!done&&a.goal>1?`<div class="ap"><i style="width:${pct}%"></i></div>`:''}</div>`;
    row.querySelector('.an').textContent=a.name+(done?' ✓':'');
    row.querySelector('.ad').textContent=a.desc;
    list.appendChild(row);
  });
}
export function showScreen(name){
  SCREENS.forEach(s=>$(s).classList.toggle('hidden',s!==name));
  const inGame=name===null;
  $('hud').classList.toggle('hidden',!(inGame||name==='pause'));
  $('topbar').classList.toggle('hidden',name==='loading'||name==='error');
  $('clock').classList.toggle('hidden',name==='menu');
  $('btnMenu').classList.toggle('hidden',name==='menu');
  $('btnInv').classList.toggle('hidden',!inGame);
  $('touch').classList.toggle('hidden',!(inGame&&IS_TOUCH));
  $('chatChip').classList.toggle('hidden',!(bus.netActive&&inGame));
  bus.emit('screen',name);
}
export function setLoad(p,txt){$('loadBar').style.width=(p*100).toFixed(0)+'%';$('loadStatus').textContent=txt}
export function initScreens(handlers){
  $('btnReload').onclick=()=>location.reload();
  $('btnDice').onclick=()=>{$('seedInput').value=String((Math.random()*99999)|0);handlers.click()};
  $('modeSurv').onclick=()=>{handlers.mode('surv')};
  $('modeCreat').onclick=()=>{handlers.mode('creat')};
  $('btnCreate').onclick=handlers.create;
  $('btnContinue').onclick=handlers.continue;
  $('btnResume').onclick=handlers.resume;
  $('btnQuit').onclick=handlers.quit;
  $('btnMode').onclick=handlers.toggleMode;
  $('btnCopy').onclick=handlers.copySeed;
  $('btnRespawn').onclick=handlers.respawn;
  $('btnDeathMenu').onclick=handlers.deathMenu;
  $('btnMenu').onclick=handlers.pause;
  $('btnInv').onclick=handlers.inventory;
  $('btnSound').onclick=handlers.mute;
  $('btnMpMenu').onclick=handlers.mp;
  $('btnMpPause').onclick=handlers.mp;
  $('btnPackMenu').onclick=handlers.pack;
  $('btnPackPause').onclick=handlers.pack;
  $('btnPackClose').onclick=handlers.closeOverlay;
  $('btnMpClose').onclick=handlers.closeOverlay;
  $('netChip').onclick=handlers.mp;
  $('packChip').onclick=handlers.pack;
  const TABS=[['tabMain','paneMain'],['tabSet','paneSet'],['tabAch','paneAch']];
  TABS.forEach(([t,p],i)=>$(t).onclick=()=>{
    TABS.forEach(([t2,p2],k)=>{$(t2).classList.toggle('on',k===i);$(p2).classList.toggle('hidden',k!==i)});
    if(i===2)handlers.renderAch();
  });
  const bindRange=(id,val,fn,fmt)=>{const e=$(id);e.addEventListener('input',()=>{fn(+e.value);$(val).textContent=fmt(+e.value);saveSettings()})};
  $('setR').value=settings.r;$('valR').textContent=settings.r;
  bindRange('setR','valR',v=>{settings.r=v;handlers.renderDist()},v=>v);
  $('setFov').value=settings.fov;$('valFov').textContent=settings.fov;
  bindRange('setFov','valFov',v=>{settings.fov=v},v=>v);
  $('setSens').value=settings.sens*100;$('valSens').textContent=(settings.sens*100|0)+'%';
  bindRange('setSens','valSens',v=>{settings.sens=v/100},v=>v+'%');
  $('setVol').value=settings.vol*100;$('valVol').textContent=(settings.vol*100|0)+'%';
  bindRange('setVol','valVol',v=>{settings.vol=v/100;handlers.volume()},v=>v+'%');
  const bindTgl=(id,key,fn)=>{const e=$(id);e.checked=settings[key];e.addEventListener('change',()=>{settings[key]=e.checked;saveSettings();fn&&fn()})};
  bindTgl('tglMusic','music',()=>PackMusic.refresh());
  bindTgl('tglClouds','clouds',()=>setCloudsVisible(settings.clouds));
  bindTgl('tglPart','part');bindTgl('tglBob','bob');bindTgl('tglHints','hints');
  if(IS_TOUCH)$('touchNote').classList.remove('hidden');
  const SPL=['Теперь с крафтом!','Верстак 3×3!','Печи и сундуки!','Копай глубже!','Инвентарь 36 слотов!','С друзьями!','Алмазы ждут!'];
  $('splash').textContent=SPL[(Math.random()*SPL.length)|0];
}
export function refreshModeButtons(mode){
  $('modeSurv').classList.toggle('on',mode==='surv');
  $('modeCreat').classList.toggle('on',mode==='creat');
  $('modeDesc').textContent=mode==='surv'?'Гравитация, урон, инструменты изнашиваются, крафт по рецептам':'Бесконечные предметы, мгновенная добыча, полёт (F), каталог в инвентаре';
}
export function updateContinue(){
  const s=store.get('vc_save',null);
  $('btnContinue').classList.toggle('hidden',!s);
  $('contSub').classList.toggle('hidden',!s);
  if(s)$('contSub').textContent=`Сид ${s.seed} • День ${s.day} • ${s.mode==='surv'?'выживание':'творчество'} • ${s.inv?(s.inv.main||[]).concat(s.inv.hotbar||[]).filter(Boolean).length:0} предметов`;
}
export function setPauseInfo(stats,seed,mode){
  $('pauseStats').textContent=stats;
  $('pauseSeed').textContent='Сид: '+seed;
  $('btnMode').textContent='Режим: '+(mode==='surv'?'Выживание':'Творчество')+' ⇄';
}
export function setDeathStats(mined,day,diamond){
  $('deathStats').innerHTML=`Блоков добыто: <b>${mined}</b> • Прожито дней: <b>${day}</b><br>Алмазов: <b>${diamond}</b>`;
}
export function setSoundIcon(muted){$('btnSound').textContent=muted?'🔇':'🔊'}
