import {scene,camera} from '../gfx/renderer.js';
import {$,el,mod} from '../core/utils.js';
import {bus} from '../core/bus.js';
import {store,loadScript} from '../core/storage.js';
import {H} from '../core/constants.js';
import {makeAvatar,disposeAvatar} from '../gfx/avatar.js';
import {world,setBlock,flattenEdits,applyEdits,clearWorld,buildArea} from '../world/world.js';
import {player,resetPlayerMotion} from '../player/player.js';
import {Audio} from '../assets/audio.js';
import {addChat} from '../ui/chat.js';
export const Net={
  active:false,isHost:false,peer:null,hostConn:null,conns:new Map(),players:new Map(),
  code:'',myName:store.get('vc_name','Игрок'+((Math.random()*90+10)|0)),myColor:'#7fe030',myId:'',
  sendT:0,syncT:0,rates:new Map(),
  log(msg,cls){const box=$('mpStatus'),d=el('div',cls,msg);box.appendChild(d);while(box.children.length>30)box.firstChild.remove();box.scrollTop=box.scrollHeight},
  colorFor(id){let h=0;for(let i=0;i<id.length;i++)h=(h*31+id.charCodeAt(i))|0;return `hsl(${mod(h,360)},62%,55%)`},
  async lib(){await loadScript('https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js','Peer')},
  async host(startWorld){
    if(this.active)return;
    this.myName=($('mpName').value.trim()||this.myName).slice(0,16);store.set('vc_name',this.myName);
    if(startWorld)await startWorld();
    try{await this.lib()}catch(e){this.log('PeerJS недоступен (CDN/сеть).','err');return}
    const attempt=n=>{
      const code=Array.from({length:6},()=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[(Math.random()*31)|0]).join('');
      const peer=new Peer('voxelcraft-'+code,{debug:0});this.peer=peer;
      peer.on('open',()=>{
        this.active=true;this.isHost=true;this.code=code;this.myId=peer.id;this.myColor=this.colorFor(peer.id);
        bus.emit('net:joined');this.log('Комната '+code+' создана!','ok');
        bus.emit('toast','net','🌐','Комната создана',code);Audio.chime();this.refreshUI();
      });
      peer.on('connection',c=>this.hostConn_(c));
      peer.on('error',err=>{
        if(err.type==='unavailable-id'&&n<3){try{peer.destroy()}catch(e){}attempt(n+1);return}
        this.log('Ошибка: '+err.type,'err');
      });
      peer.on('disconnected',()=>{try{peer.reconnect()}catch(e){}});
    };
    attempt(0);
  },
  hostConn_(conn){
    conn.on('data',m=>{
      if(!m||typeof m!=='object')return;
      if(m.t==='hello'){
        const name=String(m.name||'Игрок').slice(0,16),color=this.colorFor(conn.peer);
        this.conns.set(conn.peer,conn);this.addPlayer(conn.peer,name,color);
        conn.send({t:'welcome',seed:world.seed,spawn:bus.spawn,time:bus.time,day:bus.day,hostName:this.myName,
          edits:flattenEdits(),players:this.snapshot()});
        this.broadcast({t:'join',id:conn.peer,name,color},conn.peer);
        this.log(name+' присоединился','ok');addChat('',name+' присоединился к миру','',true);Audio.netS();this.refreshUI();
      }else if(m.t==='state'){
        const p=this.players.get(conn.peer);
        if(p){p.tx=m.x;p.ty=m.y;p.tz=m.z;p.tyaw=m.yaw;p.tpitch=m.pitch;p.spd=m.spd||0;p.seen=performance.now()}
      }else if(m.t==='edit'){
        if(this.rateOk(conn.peer)&&this.validEdit(m)){setBlock(m.x,m.y,m.z,m.id,true);this.broadcast({...m,by:conn.peer},conn.peer)}
      }else if(m.t==='chat'){
        const p=this.players.get(conn.peer),text=String(m.msg||'').slice(0,160);
        if(p&&text){this.broadcast({t:'chat',name:p.name,msg:text,color:p.color});addChat(p.name,text,p.color)}
      }
    });
    conn.on('close',()=>this.dropGuest(conn.peer));
    conn.on('error',()=>this.dropGuest(conn.peer));
  },
  dropGuest(id){
    const p=this.players.get(id);this.conns.delete(id);
    if(p){this.removePlayer(id);this.broadcast({t:'leave',id});this.log(p.name+' отключился');addChat('',p.name+' покинул мир','',true);this.refreshUI()}
  },
  rateOk(id){
    const now=performance.now(),a=this.rates.get(id)||[];
    while(a.length&&now-a[0]>1000)a.shift();a.push(now);this.rates.set(id,a);return a.length<40;
  },
  validEdit(m){
    return Number.isInteger(m.x)&&Number.isInteger(m.y)&&Number.isInteger(m.z)&&m.y>=1&&m.y<H&&
      Number.isInteger(m.id)&&m.id>=0&&m.id<32&&Math.abs(m.x-player.x)<400&&Math.abs(m.z-player.z)<400;
  },
  async join(code){
    if(this.active)this.disconnect();
    code=String(code||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'');
    if(code.length<4){this.log('Введите код комнаты.','err');return}
    this.myName=($('mpName').value.trim()||this.myName).slice(0,16);store.set('vc_name',this.myName);
    try{await this.lib()}catch(e){this.log('PeerJS недоступен.','err');return}
    this.log('Подключение к '+code+'…');
    const peer=new Peer({debug:0});this.peer=peer;this.code=code;
    peer.on('open',()=>{
      this.myId=peer.id;this.myColor=this.colorFor(peer.id);
      const conn=peer.connect('voxelcraft-'+code,{reliable:true});this.hostConn=conn;
      conn.on('open',()=>{conn.send({t:'hello',name:this.myName});this.log('Получение мира…','ok')});
      conn.on('data',m=>this.guestData(m));
      conn.on('close',()=>{if(this.active){this.log('Хост отключился.','err');bus.emit('toast','net','🌐','Хост отключился','Продолжаете в одиночку');this.shutdown()}});
      conn.on('error',()=>this.log('Ошибка соединения.','err'));
      setTimeout(()=>{if(!this.active&&this.peer===peer){this.log('Комната не отвечает.','err');try{peer.destroy()}catch(e){}}},12000);
    });
    peer.on('error',err=>this.log(err.type==='peer-unavailable'?'Комната не найдена.':'Ошибка: '+err.type,'err'));
    peer.on('disconnected',()=>{try{peer.reconnect()}catch(e){}});
  },
  async guestData(m){
    if(!m||typeof m!=='object')return;
    if(m.t==='welcome'){
      this.active=true;this.isHost=false;
      bus.emit('net:world',m);
      this.addPlayer('host',m.hostName||'Хост',this.colorFor('voxelcraft-'+this.code));
      for(const p of m.players||[])if(p.id!==this.myId)this.addPlayer(p.id,p.name,p.color);
      this.log('В мире хоста!','ok');bus.emit('toast','net','🌐','Подключено','Комната '+this.code);
      Audio.chime();bus.emit('net:joined');this.refreshUI();
    }else if(m.t==='sync'){
      bus.emit('net:time',m.time,m.day);
      const seen=new Set();
      for(const s of m.p||[]){
        const[id,x,y,z,yaw,pitch,spd]=s;if(id===this.myId)continue;seen.add(id);
        const p=this.players.get(id)||this.addPlayer(id,'Игрок',this.colorFor(id));
        p.tx=x;p.ty=y;p.tz=z;p.tyaw=yaw;p.tpitch=pitch;p.spd=spd||0;p.seen=performance.now();
      }
      for(const[id,p]of this.players)if(!seen.has(id)&&id!=='host'&&performance.now()-p.seen>6000)this.removePlayer(id);
      const h=this.players.get('host');if(h)h.seen=performance.now();
    }else if(m.t==='edit'){if(this.validEdit(m))setBlock(m.x,m.y,m.z,m.id,true)}
    else if(m.t==='chat')addChat(String(m.name).slice(0,16),String(m.msg).slice(0,160),m.color);
    else if(m.t==='join'){if(m.id!==this.myId){this.addPlayer(m.id,m.name,m.color);addChat('',m.name+' присоединился','',true);Audio.netS();this.refreshUI()}}
    else if(m.t==='leave'){const p=this.players.get(m.id);if(p){addChat('',p.name+' покинул мир','',true);this.removePlayer(m.id);this.refreshUI()}}
  },
  snapshot(){const out=[{id:this.myId,name:this.myName,color:this.myColor}];for(const[id,p]of this.players)out.push({id,name:p.name,color:p.color});return out},
  broadcast(m,except){for(const[id,c]of this.conns)if(id!==except&&c.open)try{c.send(m)}catch(e){}},
  sendEdit(x,y,z,id){
    if(this.isHost)this.broadcast({t:'edit',x,y,z,id,by:this.myId});
    else if(this.hostConn?.open)try{this.hostConn.send({t:'edit',x,y,z,id})}catch(e){}
  },
  sendChat(msg){
    if(this.isHost)this.broadcast({t:'chat',name:this.myName,msg,color:this.myColor});
    else if(this.hostConn?.open)try{this.hostConn.send({t:'chat',msg})}catch(e){}
  },
  tick(dt){
    this.sendT+=dt;this.syncT+=dt;
    const spd=Math.hypot(player.vx,player.vz);
    if(this.sendT>.1){
      this.sendT=0;
      if(!this.isHost&&this.hostConn?.open)
        try{this.hostConn.send({t:'state',x:player.x,y:player.y,z:player.z,yaw:player.yaw,pitch:player.pitch,spd})}catch(e){}
    }
    if(this.isHost&&this.syncT>.1){
      this.syncT=0;
      const p=[[this.myId,player.x,player.y,player.z,player.yaw,player.pitch,spd]];
      for(const[id,pl]of this.players)p.push([id,pl.tx,pl.ty,pl.tz,pl.tyaw,pl.tpitch,pl.spd]);
      this.broadcast({t:'sync',p,time:bus.time,day:bus.day});
      const now=performance.now();
      for(const[id,pl]of this.players)if(now-pl.seen>12000){const c=this.conns.get(id);if(c)try{c.close()}catch(e){}this.dropGuest(id)}
    }
    this.updateAvatars(dt);
  },
  addPlayer(id,name,color){
    if(this.players.has(id))return this.players.get(id);
    const avatar=makeAvatar(name,color);
    avatar.position.set(bus.spawn.x,bus.spawn.y,bus.spawn.z);scene.add(avatar);
    const p={id,name,color,avatar,tx:bus.spawn.x,ty:bus.spawn.y,tz:bus.spawn.z,tyaw:0,tpitch:0,spd:0,phase:0,seen:performance.now()};
    this.players.set(id,p);this.refreshUI();return p;
  },
  removePlayer(id){
    const p=this.players.get(id);if(!p)return;
    scene.remove(p.avatar);disposeAvatar(p.avatar);this.players.delete(id);
  },
  updateAvatars(dt){
    const k=1-Math.exp(-12*dt);
    for(const[,p]of this.players){
      const a=p.avatar;
      a.position.x+=(p.tx-a.position.x)*k;a.position.y+=(p.ty-a.position.y)*k;a.position.z+=(p.tz-a.position.z)*k;
      let dy=p.tyaw-a.rotation.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));a.rotation.y+=dy*k;
      const u=a.userData;u.head.rotation.x=Math.max(-1.2,Math.min(1.2,p.tpitch));
      p.phase+=p.spd*dt*2.1;const amp=Math.min(1,p.spd/4.3)*.7;
      u.armL.rotation.x=Math.sin(p.phase)*amp;u.armR.rotation.x=-Math.sin(p.phase)*amp;
      u.legL.rotation.x=-Math.sin(p.phase)*amp;u.legR.rotation.x=Math.sin(p.phase)*amp;
      u.tag.visible=a.position.distanceTo(camera.position)<48;
    }
  },
  refreshUI(){
    $('mpName').value=this.myName;
    $('hostInfo').classList.toggle('hidden',!(this.active&&this.isHost));
    $('roomCode').textContent=this.code||'——————';
    $('btnDisconnect').classList.toggle('hidden',!this.active);
    $('btnHost').disabled=this.active;$('btnJoin').disabled=this.active;$('joinCode').disabled=this.active;
    const chip=$('netChip');
    chip.classList.toggle('hidden',!this.active);chip.classList.toggle('on',this.active);
    chip.textContent='🌐 '+(this.players.size+1);
    $('chatChip').classList.toggle('hidden',!(this.active&&bus.playing));
    const list=$('playerList');list.innerHTML='';
    const mk=(name,color,tag,me)=>{
      const d=el('div','plr'+(me?' me':''));
      const sw=el('span','sw');sw.style.background=color;d.appendChild(sw);
      d.appendChild(el('span',null,name));
      if(tag)d.appendChild(el('span','tag',tag));
      list.appendChild(d);
    };
    if(this.active){mk(this.myName,this.myColor,this.isHost?'ХОСТ':'ВЫ',true);for(const[,p]of this.players)mk(p.name,p.color,p.id==='host'?'ХОСТ':'')}
  },
  disconnect(){if(this.active)this.log('Отключено.');this.shutdown()},
  shutdown(){
    this.active=false;this.isHost=false;
    for(const[,p]of this.players)this.removePlayer(p.id);
    this.players.clear();this.conns.clear();
    try{this.peer?.destroy()}catch(e){}
    this.peer=null;this.hostConn=null;this.code='';
    bus.emit('net:changed');this.refreshUI();
  }
};
export function initNetUI(){
  $('mpName').value=Net.myName;
  $('btnHost').onclick=()=>{Audio.click();bus.emit('net:host')};
  $('btnJoin').onclick=()=>{Audio.click();Net.join($('joinCode').value)};
  $('btnDisconnect').onclick=()=>{Audio.click();Net.disconnect()};
  $('btnCopyCode').onclick=async()=>{try{await navigator.clipboard.writeText(Net.code);Net.log('Код скопирован','ok')}catch(e){Net.log('Код: '+Net.code)}};
  $('btnCopyLink').onclick=async()=>{
    const url=location.origin+location.pathname+'?room='+Net.code;
    try{await navigator.clipboard.writeText(url);Net.log('Ссылка скопирована!','ok');bus.emit('toast','net','🔗','Приглашение готово','Отправьте ссылку другу')}
    catch(e){Net.log(url)}
  };
  Net.refreshUI();
}
