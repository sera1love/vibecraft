import {bus} from '../core/bus.js';
import {IS_TOUCH} from '../core/settings.js';
import {$} from '../core/utils.js';
export const input={keys:new Set(),ix:0,iy:0,jump:false,sneak:false,sprint:false,joyMag:0,mining:false,placing:false};
let canvas=null,locked=false,lastW=0,lastSpace=0,sprintLatch=false,touchSneak=false;
let lookTouch=null,joyTouch=null,joyBase={x:0,y:0},joy={x:0,y:0,mag:0};
export function isLocked(){return locked}
export function requestLock(){
  if(IS_TOUCH)return;
  try{const p=canvas.requestPointerLock();if(p&&p.catch)p.catch(()=>bus.emit('toast','info','🖱','Захват мыши','Кликните по экрану ещё раз'))}
  catch(e){bus.emit('toast','info','🖱','Захват мыши','Кликните по экрану ещё раз')}
}
export function exitLock(){if(document.pointerLockElement)document.exitPointerLock()}
export function clearKeys(){input.keys.clear();input.mining=false;input.placing=false;sprintLatch=false;input.jump=false}
export function initControls(cv){
  canvas=cv;
  document.addEventListener('pointerlockchange',()=>{
    locked=document.pointerLockElement===canvas;bus.emit('lock',locked);
  });
  document.addEventListener('pointerlockerror',()=>bus.emit('toast','info','🖱','Захват мыши','Кликните по экрану ещё раз'));
  canvas.addEventListener('click',()=>bus.emit('canvas:click'));
  document.addEventListener('mousemove',e=>{
    if(!locked||!bus.playing||bus.uiBlocked)return;
    bus.emit('look',e.movementX,e.movementY);
  });
  document.addEventListener('mousedown',e=>{
    if(!bus.playing||(!locked&&!IS_TOUCH)||bus.uiBlocked)return;
    if(e.button===0){input.mining=true;bus.emit('swing')}
    else if(e.button===2){bus.emit('use');input.placing=true}
    else if(e.button===1){e.preventDefault();bus.emit('pick')}
  });
  document.addEventListener('mouseup',e=>{if(e.button===0)input.mining=false;if(e.button===2)input.placing=false});
  document.addEventListener('contextmenu',e=>{if(bus.playing||e.target===canvas)e.preventDefault()});
  document.addEventListener('wheel',e=>{
    if(!bus.playing||bus.uiBlocked)return;e.preventDefault();bus.emit('scroll',e.deltaY>0?1:-1);
  },{passive:false});
  document.addEventListener('keydown',e=>{
    if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName)){
      if(e.key==='Escape')bus.emit('escape');
      return;
    }
    if(e.code==='KeyM'&&!e.repeat){bus.emit('mute');return}
    if(e.code==='Escape'){bus.emit('escape');return}
    if(!bus.playing)return;
    if(bus.uiBlocked&&e.code!=='KeyE'&&e.code!=='KeyB')return;
    if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','F3','Tab'].includes(e.code))e.preventDefault();
    input.keys.add(e.code);
    if(e.repeat)return;
    const now=performance.now()/1000;
    if(e.code==='Space'){if(now-lastSpace<.3)bus.emit('fly');lastSpace=now;pstateJump()}
    if(e.code==='KeyW'){if(now-lastW<.28)sprintLatch=true;lastW=now}
    if(e.code==='KeyF')bus.emit('fly');
    if(e.code==='F3')bus.emit('debug');
    if(e.code==='KeyE')bus.emit('inventory');
    if(e.code==='KeyB')bus.emit('recipes');
    if(e.code==='KeyT'||e.code==='Enter')bus.emit('chatkey');
    if(e.code==='KeyQ')bus.emit('drop',e.ctrlKey);
    if(e.code.startsWith('Digit')){const n=+e.code.slice(5);if(n>=1&&n<=9)bus.emit('slot',n-1)}
  });
  document.addEventListener('keyup',e=>{
    input.keys.delete(e.code);
    if(e.code==='Space')input.jump=false;
    if(e.code==='KeyW')sprintLatch=false;
  });
  initTouch();
}
function pstateJump(){input.jump=true;bus.emit('jump')}
export function pollInput(){
  const k=input.keys;
  const kx=(k.has('KeyD')||k.has('ArrowRight')?1:0)-(k.has('KeyA')||k.has('ArrowLeft')?1:0);
  const ky=(k.has('KeyW')||k.has('ArrowUp')?1:0)-(k.has('KeyS')||k.has('ArrowDown')?1:0);
  input.ix=kx+joy.x;input.iy=ky+joy.y;
  input.sneak=k.has('ShiftLeft')||k.has('ShiftRight')||touchSneak;
  input.sprint=sprintLatch;input.joyMag=joy.mag;
  return input;
}
function initTouch(){
  const zone=$('joyZone'),base=$('joyBase'),knob=$('joyKnob');
  zone.addEventListener('touchstart',e=>{e.preventDefault();if(joyTouch!==null)return;
    const t=e.changedTouches[0];joyTouch=t.identifier;joyBase={x:t.clientX,y:t.clientY};
    base.style.display='block';base.style.left=t.clientX+'px';base.style.top=t.clientY+'px'},{passive:false});
  zone.addEventListener('touchmove',e=>{e.preventDefault();
    for(const t of e.changedTouches){if(t.identifier!==joyTouch)continue;
      let dx=t.clientX-joyBase.x,dy=t.clientY-joyBase.y;const l=Math.hypot(dx,dy),max=48;
      if(l>max){dx=dx/l*max;dy=dy/l*max}
      knob.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`;
      joy={x:dx/max,y:-dy/max,mag:Math.min(1,l/max)}}},{passive:false});
  const joyEnd=e=>{for(const t of e.changedTouches){if(t.identifier!==joyTouch)continue;
    joyTouch=null;joy={x:0,y:0,mag:0};base.style.display='none';knob.style.transform='translate(-50%,-50%)'}};
  zone.addEventListener('touchend',joyEnd);zone.addEventListener('touchcancel',joyEnd);
  canvas.addEventListener('touchstart',e=>{
    if(!bus.playing||bus.uiBlocked)return;e.preventDefault();
    for(const t of e.changedTouches)if(!lookTouch)lookTouch={id:t.identifier,x:t.clientX,y:t.clientY,t0:performance.now(),moved:0,mining:false};
  },{passive:false});
  canvas.addEventListener('touchmove',e=>{
    if(!bus.playing)return;e.preventDefault();
    for(const t of e.changedTouches){if(!lookTouch||t.identifier!==lookTouch.id)continue;
      const dx=t.clientX-lookTouch.x,dy=t.clientY-lookTouch.y;
      lookTouch.x=t.clientX;lookTouch.y=t.clientY;lookTouch.moved+=Math.abs(dx)+Math.abs(dy);
      bus.emit('look',dx*1.9,dy*1.9)}
  },{passive:false});
  const lookEnd=e=>{for(const t of e.changedTouches){if(!lookTouch||t.identifier!==lookTouch.id)continue;
    const dur=performance.now()-lookTouch.t0;
    if(!lookTouch.mining&&dur<230&&lookTouch.moved<14)bus.emit('use');
    input.mining=false;lookTouch=null}};
  canvas.addEventListener('touchend',lookEnd);canvas.addEventListener('touchcancel',lookEnd);
  const hold=(id,on,off)=>{const el=$(id);
    el.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();on()},{passive:false});
    el.addEventListener('touchend',e=>{e.preventDefault();off&&off()},{passive:false});
    el.addEventListener('touchcancel',()=>off&&off())};
  let lastTap=0;
  hold('btnJump',()=>{const n=performance.now()/1000;if(n-lastTap<.3)bus.emit('fly');lastTap=n;pstateJump()},()=>{input.jump=false});
  hold('btnDown',()=>{touchSneak=true},()=>{touchSneak=false});
  hold('btnFly',()=>bus.emit('fly'));
}
export function touchMineTick(now){
  if(lookTouch&&!lookTouch.mining&&now-lookTouch.t0>260){lookTouch.mining=true;input.mining=true;bus.emit('swing')}
}
