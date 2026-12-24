import {$,el} from '../core/utils.js';
import {bus} from '../core/bus.js';
import {Audio} from '../assets/audio.js';
let open=false;
export function initChat(){
  $('chatSend').onclick=send;
  $('chatInput').addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.key==='Enter')send();
    if(e.key==='Escape')close();
  });
  $('chatChip').onclick=()=>{if(bus.playing)openChat()};
}
export function isOpen(){return open}
export function openChat(){
  if(!bus.netActive)return;
  open=true;bus.uiBlocked=true;
  $('chatbar').classList.remove('hidden');
  [...$('chatlog').children].forEach(c=>c.classList.remove('fade'));
  $('chatInput').focus();
}
export function close(){
  open=false;bus.uiBlocked=false;
  $('chatbar').classList.add('hidden');$('chatInput').blur();
}
function send(){
  const v=$('chatInput').value.trim();$('chatInput').value='';
  if(v)bus.emit('chat:send',v);
  close();
}
export function addChat(name,msg,color,sys){
  const log=$('chatlog'),d=el('div','chatmsg'+(sys?' sys':''));
  if(sys)d.textContent=msg;
  else{const b=el('b',null,name+': ');b.style.color=color||'#9fe870';d.appendChild(b);d.appendChild(document.createTextNode(msg))}
  log.appendChild(d);
  while(log.children.length>8)log.firstChild.remove();
  setTimeout(()=>{if(!open)d.classList.add('fade')},12000);
  if(!sys)Audio.netS();
}
export function clearChat(){$('chatlog').innerHTML=''}
