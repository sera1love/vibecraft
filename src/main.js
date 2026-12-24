import * as THREE from 'three';
import {$,showError,clamp,mod} from './core/utils.js';
import {bus} from './core/bus.js';
import {settings,saveSettings,IS_TOUCH} from './core/settings.js';
import {STEP,H,DAY_LENGTH} from './core/constants.js';
import {B,BLOCKS,PLACEABLE,containerOf} from './data/blocks.js';
import {itemDef,makeStack,isTool,itemName,maxStack} from './data/items.js';
import {initRenderer,scene,camera,renderer,resize} from './gfx/renderer.js';
import {initAtlasTexture,TP,atlasTex} from './gfx/textures.js';
import {initSky,updateSky,sky} from './gfx/sky.js';
import {initParticles,updateParticles,spawnParticles} from './gfx/particles.js';
import {initHand,setHandItem,updateHand,swingHand,setHandVisible,refreshHandMaterials} from './gfx/hand.js';
import {world,initWorld,getBlock,setBlock,updateChunks,buildArea,clearWorld,applyEdits,raycast} from './world/world.js';
import {initBlockEntities,tickBlockEntities,clearBE,createBE,getBE} from './world/blockentities.js';
import {initDrops,updateDrops,spawnDrop,clearDrops,dropCount} from './world/drops.js';
import {player,pstate,stepPlayer,findSpawn,resetPlayerMotion,groundHeight} from './player/player.js';
import {initControls,input,pollInput,requestLock,exitLock,isLocked,clearKeys,touchMineTick} from './player/controls.js';
import {initInteract,updateInteract,useTarget,pickBlock,resetInteract,currentTarget} from './player/interact.js';
import {inv,selected,setSelected,addItem,clearInv,changed,countOf,consume,serialize as invSerialize} from './inventory/inventory.js';
import {initInventoryUI,openInventory,closeInventory,isOpen as invOpen,render as renderInv} from './inventory/ui.js';
import {returnCraftItems,setCraftSize} from './inventory/crafting.js';
import {initHUD,refreshHotbar,refreshHearts,refreshHUDIcons,refreshIcons,showItemName,pulseSlot,toast,hurtFlash,updateHints,resetHints,showHint,refreshClock,refreshDebug,refreshResources} from './ui/hud.js';
import {initChat,addChat,openChat,isOpen as chatOpen,clearChat} from './ui/chat.js';
import {initScreens,showScreen,setLoad,refreshModeButtons,updateContinue,setPauseInfo,setDeathStats,setSoundIcon,checkAch,renderAch} from './ui/screens.js';
import {Audio,PackMusic} from './assets/audio.js';
import {AssetPack,initPackUI} from './assets/pack.js';
import {Net,initNetUI} from './net/net.js';
import {saveGame,loadSave,applySave} from './save.js';

const S={
  state:'boot',mode:'surv',worldStarted:false,time:.08,day:1,
  spawn:{x:8.5,y:40,z:8.5},newMode:'surv',overlayReturn:null,debug:false,
  counters:{mined:0,placed:0,wood:0,stone:0,planks:0,table:0,tools:0,smelt:0,iron:0,diamond:0,chest:0,minY:999,maxY:-999,night:0,swim:0,mp:0},
  playerSnapshot:()=>({x:player.x,y:player.y,z:player.z,yaw:player.yaw,pitch:player.pitch,hp:player.hp}),
  resetCounters(){this.counters={mined:0,placed:0,wood:0,stone:0,planks:0,table:0,tools:0,smelt:0,iron:0,diamond:0,chest:0,minY:999,maxY:-999,night:0,swim:0,mp:0}}
};
Object.defineProperty(bus,'playing',{get:()=>S.state==='playing'});
Object.defineProperty(bus,'mode',{get:()=>S.mode});
Object.defineProperty(bus,'time',{get:()=>S.time});
Object.defineProperty(bus,'day',{get:()=>S.day});
Object.defineProperty(bus,'spawn',{get:()=>S.spawn});
Object.defineProperty(bus,'netActive',{get:()=>Net.active});
Object.defineProperty(bus,'sneaking',{get:()=>pstate.sneak});
bus.uiBlocked=false;

let fps=0,fpsC=0,fpsT=0,hudT=0,saveT=0,achT=0,acc=0,last=performance.now();
const urlParams=new URLSearchParams(location.search);
const roomParam=(urlParams.get('room')||'').toUpperCase().replace(/[^A-Z0-9]/g,'');

function setState(s){S.state=s}
function goMenu(){saveGame(S);setState('menu');exitLock();showScreen('menu');updateContinue();setHandVisible(false)}
function startPlay(){
  S.worldStarted=true;
  setHandItem(selected());refreshHotbar();refreshHearts();refreshResources();
  if(IS_TOUCH){setState('playing');showScreen(null);setHandVisible(true)}
  else{setState('starting');showScreen(null);setHandVisible(true);requestLock()}
  Audio.init();Audio.resume();
}
function pauseGame(){
  if(S.state!=='playing'&&S.state!=='starting')return;
  setState('paused');saveGame(S);
  setPauseInfo(`Добыто: ${S.counters.mined} • Поставлено: ${S.counters.placed} • День ${S.day}`,world.seed,S.mode);
  renderAch(S.counters);showScreen('pause');exitLock();clearKeys();
}
function resumeGame(){
  Audio.click();
  if(IS_TOUCH){setState('playing');showScreen(null)}
  else{setState('starting');showScreen(null);requestLock()}
}
function openOverlay(name){
  S.overlayReturn=S.state==='playing'?'playing':S.state==='paused'?'pause':S.state==='menu'?'menu':'pause';
  if(S.state==='playing'||S.state==='starting')pauseGame();
  setState('overlay');showScreen(name);
  if(name==='mp')Net.refreshUI();else AssetPack.refreshUI();
}
function closeOverlay(){
  const r=S.overlayReturn;S.overlayReturn=null;
  if(r==='playing')resumeGame();
  else if(r==='menu'){setState('menu');showScreen('menu')}
  else{setState('paused');showScreen('pause')}
}
function resetCountersAndInv(){S.resetCounters();clearInv();clearBE();clearDrops();clearChat()}
async function newWorld(seedStr,mode){
  if(Net.active)Net.disconnect();
  clearWorld();resetCountersAndInv();resetInteract();
  world.seed=parseSeed(seedStr);S.mode=mode;S.time=.08;S.day=1;
  player.hp=20;resetPlayerMotion();player.yaw=Math.PI*.25;player.pitch=-.08;
  S.spawn=findSpawn(world.seed);player.x=S.spawn.x;player.y=S.spawn.y;player.z=S.spawn.z;
  S.worldStarted=true;setState('loading');showScreen('loading');
  await buildArea(player.x,player.z,settings.r,p=>setLoad(p,'Генерация ландшафта… '+(p*100|0)+'%'));
  resetHints();setCraftSize(2);startPlay();saveGame(S);
}
async function continueWorld(){
  const s=loadSave();if(!s)return;
  clearWorld();clearDrops();resetInteract();
  applySave(s);
  S.mode=s.mode;S.time=s.time;S.day=s.day;S.spawn=s.spawn||findSpawn(world.seed);
  Object.assign(player,s.player);resetPlayerMotion();
  S.counters=Object.assign({},S.counters,s.counters);
  S.worldStarted=true;setState('loading');showScreen('loading');
  await buildArea(player.x,player.z,settings.r,p=>setLoad(p,'Загрузка мира… '+(p*100|0)+'%'));
  setCraftSize(2);startPlay();
}
function parseSeed(str){
  str=String(str||'').trim();
  if(!str)return(Math.random()*99999)|0;
  if(/^-?\d+$/.test(str))return parseInt(str,10)|0;
  let h=0;for(let i=0;i<str.length;i++)h=Math.imul(h,31)+str.charCodeAt(i)|0;return h;
}
function toggleFly(){
  if(S.mode!=='creat'){toast('info','🕊','Полёт','Доступен в творчестве');Audio.deny();return}
  player.fly=!player.fly;player.vy=0;pstate.fall=0;Audio.flyS(player.fly);
  $('btnFly').classList.toggle('on',player.fly);
  toast('info','🕊','Режим полёта',player.fly?'Включён':'Выключен');
}
function dropSelected(all){
  const st=selected();if(!st||S.mode==='creat')return;
  const n=all?st.n:1;
  spawnDrop(player.x,player.y+1.2,player.z,{...st,n},-Math.sin(player.yaw)*3.5,2.2,-Math.cos(player.yaw)*3.5);
  st.n-=n;if(st.n<=0)inv.hotbar[inv.selected]=null;
  changed();Audio.pop();
}

/* ---------- wiring ---------- */
function wire(){
  bus.on('toast',toast);
  bus.on('hurt',hurtFlash);
  bus.on('hp',refreshHearts);
  bus.on('death',()=>{
    setState('dead');setDeathStats(S.counters.mined,S.day,countOf(103));showScreen('death');exitLock();clearKeys();
  });
  bus.on('achievement',()=>Audio.chime());
  bus.on('tool-break',()=>Audio.toolBreak());
  bus.on('swing',swingHand);
  bus.on('look',(dx,dy)=>{
    const s=.0022*settings.sens;
    player.yaw-=dx*s;player.pitch=clamp(player.pitch-dy*s,-1.55,1.55);
  });
  bus.on('scroll',d=>{setSelected(mod(inv.selected+d,9));showItemName(selected()?.id||0);Audio.click()});
  bus.on('slot',i=>{setSelected(i);if(selected())showItemName(selected().id);Audio.click();pulseSlot(i)});
  bus.on('jump',()=>{pstate.jumpBuf=.12});
  bus.on('fly',toggleFly);
  bus.on('debug',()=>{S.debug=!S.debug});
  bus.on('mute',()=>{settings.muted=!settings.muted;saveSettings();Audio.init();Audio.setVol();setSoundIcon(settings.muted)});
  bus.on('use',()=>{if(S.state==='playing'&&!bus.uiBlocked)useTarget()});
  bus.on('pick',()=>{if(S.state==='playing')pickBlock()});
  bus.on('pick-block',id=>{
    inv.hotbar[inv.selected]=makeStack(id,maxStack(id));changed();showItemName(id);Audio.click();
  });
  bus.on('drop',all=>{if(S.state==='playing'&&!bus.uiBlocked)dropSelected(all)});
  bus.on('inventory',()=>{
    if(S.state!=='playing'&&S.state!=='paused')return;
    if(invOpen())closeInventory();else{exitLock();clearKeys();openInventory('player')}
  });
  bus.on('recipes',()=>{
    if(S.state!=='playing')return;
    exitLock();clearKeys();openInventory('player');
  });
  bus.on('chatkey',()=>{if(Net.active&&S.state==='playing'&&!invOpen())openChat()});
  bus.on('chat:send',msg=>{Net.sendChat(msg);addChat(Net.myName,msg,Net.myColor)});
  bus.on('open-container',(type,x,y,z)=>{exitLock();clearKeys();openInventory(type,x,y,z)});
  bus.on('ui-open',()=>{setState('inventory');exitLock()});
  bus.on('ui-close',()=>{if(S.state==='inventory'){if(IS_TOUCH){setState('playing');showScreen(null)}else{setState('starting');showScreen(null);requestLock()}}});
  bus.on('escape',()=>{
    if(chatOpen()){return}
    if(invOpen()){closeInventory();return}
    if(S.state==='overlay'){closeOverlay();return}
    if(S.state==='playing'||S.state==='starting'){pauseGame();return}
    if(S.state==='paused'){resumeGame();return}
  });
  bus.on('canvas:click',()=>{if(S.state==='starting'&&!IS_TOUCH)requestLock()});
  bus.on('lock',locked=>{
    if(locked&&S.state==='starting'){setState('playing');showScreen(null)}
    else if(!locked&&S.state==='playing'&&!invOpen()&&!chatOpen())pauseGame();
  });
  bus.on('screen',name=>{setHandVisible(name===null||name==='pause')});
  bus.on('inv:changed',()=>{setHandItem(selected());refreshResources()});
  bus.on('mined',(id,harvest)=>{
    S.counters.mined++;
    if(id===B.LOG)S.counters.wood++;
    if(id===B.COBBLE||id===B.STONE)S.counters.stone++;
    if(id===B.DIAMOND_ORE&&harvest)S.counters.diamond++;
    checkAch(S.counters);
    if(S.counters.mined===1)showHint('Нажмите E — инвентарь и крафт 2×2. Бревно → 4 доски.');
  });
  bus.on('placed',id=>{
    S.counters.placed++;
    if(id===B.CRAFT)S.counters.table=1;
    if(id===B.CHEST)S.counters.chest=1;
    checkAch(S.counters);
    if(id===B.CRAFT)showHint('Верстак готов! ПКМ по нему — крафт 3×3 и книга рецептов.');
  });
  bus.on('crafted',(id,n)=>{
    Audio.craft();
    if(id===B.PLANK)S.counters.planks=1;
    if(isTool(id))S.counters.tools++;
    checkAch(S.counters);
  });
  bus.on('smelt',id=>{
    S.counters.smelt++;if(id===102)S.counters.iron++;
    checkAch(S.counters);
  });
  bus.on('block:set',(x,y,z,id,remote)=>{if(!remote&&Net.active)Net.sendEdit(x,y,z,id)});
  bus.on('net:joined',()=>{S.counters.mp=1;checkAch(S.counters);Net.refreshUI()});
  bus.on('net:changed',()=>Net.refreshUI());
  bus.on('net:host',async()=>{
    if(!S.worldStarted)await newWorld($('seedInput').value,S.newMode);
    Net.host();
  });
  bus.on('net:world',async m=>{
    clearWorld();clearDrops();resetCountersAndInv();
    world.seed=m.seed;S.spawn=m.spawn;applyEdits(m.edits);
    S.time=m.time;S.day=m.day;S.worldStarted=true;
    player.x=S.spawn.x;player.y=S.spawn.y+2;player.z=S.spawn.z;
    resetPlayerMotion();player.hp=20;
    setState('loading');showScreen('loading');
    await buildArea(player.x,player.z,settings.r,p=>setLoad(p,'Мир хоста… '+(p*100|0)+'%'));
    startPlay();
  });
  bus.on('net:time',(t,d)=>{if(!Net.isHost){S.time=t;S.day=d}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.state==='playing')pauseGame()});
  addEventListener('beforeunload',()=>saveGame(S));
}
function initScreenHandlers(){
  initScreens({
    click:()=>Audio.click(),
    mode:m=>{S.newMode=m;refreshModeButtons(m);Audio.click()},
    create:async()=>{
      Audio.init();Audio.click();
      const sd=parseSeed($('seedInput').value);
      if(sd===world.seed&&S.worldStarted&&!Net.active&&S.counters.placed===0&&S.counters.mined===0){
        S.mode=S.newMode;player.hp=20;startPlay();saveGame(S);return;
      }
      await newWorld($('seedInput').value,S.newMode);
    },
    continue:()=>{Audio.click();continueWorld()},
    resume:resumeGame,quit:goMenu,pause:()=>{Audio.click();pauseGame()},
    inventory:()=>bus.emit('inventory'),
    mute:()=>bus.emit('mute'),
    mp:()=>{Audio.click();openOverlay('mp')},
    pack:()=>{Audio.click();openOverlay('assets')},
    closeOverlay:()=>{Audio.click();closeOverlay()},
    toggleMode:()=>{
      S.mode=S.mode==='surv'?'creat':'surv';
      if(S.mode==='surv')player.fly=false;
      setPauseInfo(`Добыто: ${S.counters.mined} • Поставлено: ${S.counters.placed} • День ${S.day}`,world.seed,S.mode);
      refreshHotbar();refreshHearts();setHandItem(selected());Audio.click();saveGame(S);
      if(invOpen())renderInv();
    },
    copySeed:async()=>{
      const url=location.origin+location.pathname+'?seed='+world.seed+'&mode='+S.mode;
      try{await navigator.clipboard.writeText(url);toast('info','🔗','Ссылка скопирована','Поделитесь миром')}
      catch(e){toast('info','🔗','Сид мира',String(world.seed))}
    },
    respawn:()=>{
      player.hp=20;player.x=S.spawn.x;player.y=S.spawn.y;player.z=S.spawn.z;resetPlayerMotion();refreshHearts();
      if(IS_TOUCH){setState('playing');showScreen(null)}else{setState('starting');showScreen(null);requestLock()}
    },
    deathMenu:()=>{player.hp=20;player.x=S.spawn.x;player.y=S.spawn.y;player.z=S.spawn.z;goMenu()},
    renderDist:()=>{world.lastCenter=''},
    volume:()=>Audio.setVol(),
    renderAch:()=>renderAch(S.counters)
  });
}

/* ---------- loop ---------- */
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min((now-last)/1000,.1);last=now;
  fpsC++;fpsT+=dt;if(fpsT>=.5){fps=Math.round(fpsC/fpsT);fpsC=0;fpsT=0}
  const active=S.state==='playing'&&!bus.uiBlocked;
  if(active){
    acc+=dt;let n=0;
    const inp=pollInput();
    while(acc>=STEP&&n<5){stepPlayer(STEP,inp,S.mode);acc-=STEP;n++}
    if(n===5)acc=0;
    updateInteract(dt,input,S.mode);
    touchMineTick(now);
    updateHints(dt);
    saveT+=dt;if(saveT>15){saveT=0;saveGame(S)}
    achT+=dt;
    if(achT>1){
      achT=0;
      S.counters.minY=Math.min(S.counters.minY,player.y);
      S.counters.maxY=Math.max(S.counters.maxY,player.y);
      if(sky.elev<-.85)S.counters.night=1;
      if(pstate.underwater)S.counters.swim+=1;
      checkAch(S.counters);
    }
  }else acc=0;
  if(S.worldStarted&&S.state!=='menu'&&S.state!=='loading')tickBlockEntities(dt);
  if(S.worldStarted)updateDrops(dt,player,active||S.state==='inventory');
  if(Net.active&&S.worldStarted)Net.tick(dt);
  updateCamera(dt);
  if(S.state==='playing'||S.state==='menu'){
    if(!Net.active||Net.isHost){S.time+=dt/DAY_LENGTH;if(S.time>=1){S.time-=1;S.day++}}
  }
  updateSky(dt,{time:S.time,underwater:pstate.underwater&&S.state==='playing',cave:S.state==='playing'&&player.y<groundHeight()-3});
  Audio.elev=sky.elev;
  updateChunks(player.x,player.z,settings.r,S.state==='playing'?5:8);
  updateParticles(dt);
  hudT+=dt;
  if(hudT>.25){
    hudT=0;
    if(S.state==='playing'||S.state==='paused'||S.state==='inventory'){
      refreshClock(S.time,S.day,sky.elev);
      refreshDebug({full:S.debug,fps,chunks:world.chunks.size,calls:renderer.info.render.calls,tris:renderer.info.render.triangles,
        seed:world.seed,mode:S.mode==='creat'?'творчество':'выживание',fly:player.fly,pack:AssetPack.name||'встроенный',tp:TP,
        net:Net.active?(Net.isHost?'хост':'гость')+' '+Net.code:'соло',drops:dropCount(),
        items:inv.main.concat(inv.hotbar).filter(Boolean).length});
    }
  }
  $('waterfx').style.opacity=pstate.underwater&&S.state==='playing'?1:0;
  renderer.render(scene,camera);
}
let menuAng=0;
function updateCamera(dt){
  if(S.state==='menu'||S.state==='loading'||S.state==='boot'){
    menuAng+=dt*.05;
    camera.position.set(S.spawn.x+Math.cos(menuAng)*26,S.spawn.y+11+Math.sin(menuAng*.7)*2,S.spawn.z+Math.sin(menuAng)*26);
    camera.lookAt(S.spawn.x,S.spawn.y+2,S.spawn.z);
    if(camera.fov!==settings.fov){camera.fov=settings.fov;camera.updateProjectionMatrix()}
    return;
  }
  const eye=pstate.sneak?1.45:1.62;
  const hs=Math.hypot(player.vx,player.vz);
  const bobA=settings.bob&&player.onGround&&hs>.5?Math.min(1,hs/4.3):0;
  const bobY=Math.sin(pstate.bobPhase*2)*.045*bobA,bobX=Math.sin(pstate.bobPhase)*.02*bobA;
  const shX=(Math.random()-.5)*pstate.shake*.14,shY=(Math.random()-.5)*pstate.shake*.14;
  camera.position.set(player.x+bobX+shX,player.y+eye+bobY-pstate.landDip+shY,player.z);
  camera.rotation.set(player.pitch,player.yaw,Math.sin(pstate.bobPhase)*.004*bobA);
  if(Math.abs(camera.fov-pstate.fov)>.01){camera.fov=pstate.fov;camera.updateProjectionMatrix()}
  updateHand(dt,pstate.bobPhase,bobA);
}

/* ---------- boot ---------- */
async function boot(){
  try{initRenderer($('c'))}catch(e){showError('WebGL недоступен в этом браузере.');return}
  initAtlasTexture();
  initWorld(scene);initBlockEntities(world);
  initSky();initParticles(getBlock);initHand();initInteract();
  initDrops(getBlock,addItem);
  initHUD();initChat();initInventoryUI();initPackUI();initNetUI();initScreenHandlers();
  initControls($('c'));wire();
  refreshModeButtons(S.newMode);setSoundIcon(settings.muted);
  world.seed=parseSeed(urlParams.get('seed')||String((Math.random()*99999)|0));
  $('seedInput').value=urlParams.get('seed')||String(world.seed);
  if(urlParams.get('mode')==='creat'){S.newMode='creat';refreshModeButtons('creat')}
  setLoad(0,'Поиск ресурспака…');
  let loaded=false;
  try{loaded=await AssetPack.tryRepo()}catch(e){}
  if(!loaded){try{await AssetPack.restore()}catch(e){}}
  refreshIcons();setHandItem(selected());
  S.spawn=findSpawn(world.seed);player.x=S.spawn.x;player.y=S.spawn.y;player.z=S.spawn.z;
  setLoad(0,'Генерация ландшафта…');
  await buildArea(player.x,player.z,settings.r,p=>setLoad(p,'Генерация ландшафта… '+(p*100|0)+'%'));
  setState('menu');showScreen('menu');updateContinue();
  if(roomParam){
    $('joinCode').value=roomParam;
    $('inviteBanner').classList.remove('hidden');
    $('inviteBanner').textContent='🌐 Приглашение в комнату '+roomParam+' — нажмите «Войти»';
    setTimeout(()=>openOverlay('mp'),400);
  }
  document.addEventListener('pointerdown',()=>{Audio.init();Audio.resume()});
  requestAnimationFrame(frame);
}
boot().catch(e=>{console.error(e);showError('Ошибка запуска: '+(e.message||e))});
