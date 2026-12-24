import {GRAVITY,JUMP_V,TERMINAL,P_HALF,P_HEIGHT,EPS,SEA,H} from '../core/constants.js';
import {clamp} from '../core/utils.js';
import {B,SOLID} from '../data/blocks.js';
import {getBlock} from '../world/world.js';
import {heightAt} from '../world/worldgen.js';
import {world} from '../world/world.js';
import {settings} from '../core/settings.js';
import {bus} from '../core/bus.js';
import {Audio} from '../assets/audio.js';
import {spawnParticles} from '../gfx/particles.js';
import {tileAvg,blockTile} from '../gfx/textures.js';
export const player={x:8.5,y:40,z:8.5,vx:0,vy:0,vz:0,yaw:Math.PI*.25,pitch:-.08,hp:20,onGround:false,fly:false};
export const pstate={inWater:false,underwater:false,fall:0,coyote:0,jumpBuf:0,bobPhase:0,walkDist:0,landDip:0,shake:0,sprint:false,sneak:false,fov:settings.fov};
let dmgT=99,regenT=0;
export function findSpawn(seed){
  for(let r=0;r<48;r++)for(let a=0;a<Math.max(1,r*6);a++){
    const ang=a/(r*6||1)*Math.PI*2,x=8+Math.round(Math.cos(ang)*r),z=8+Math.round(Math.sin(ang)*r);
    const h=heightAt(x,z,seed);if(h>SEA+1&&h<44)return{x:x+.5,y:h+1.02,z:z+.5};
  }
  return{x:8.5,y:heightAt(8,8,seed)+8,z:8.5};
}
function moveAxis(axis,d){
  if(d===0)return;
  if(axis===0)player.x+=d;else if(axis===1)player.y+=d;else player.z+=d;
  const x0=Math.floor(player.x-P_HALF+EPS),x1=Math.floor(player.x+P_HALF-EPS);
  const y0=Math.floor(player.y+EPS),y1=Math.floor(player.y+P_HEIGHT-EPS);
  const z0=Math.floor(player.z-P_HALF+EPS),z1=Math.floor(player.z+P_HALF-EPS);
  for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
    if(!SOLID[getBlock(x,y,z)])continue;
    if(axis===0){player.x=d>0?x-P_HALF-EPS:x+1+P_HALF+EPS;player.vx=0}
    else if(axis===1){if(d<0){player.y=y+1+EPS;player.onGround=true}else player.y=y-P_HEIGHT-EPS;player.vy=0}
    else{player.z=d>0?z-P_HALF-EPS:z+1+P_HALF+EPS;player.vz=0}
    return;
  }
}
export function damage(n){
  if(bus.mode==='creat')return;
  player.hp=Math.max(0,player.hp-n);dmgT=0;pstate.shake=.35;Audio.hurt();
  bus.emit('hurt');bus.emit('hp');
  if(player.hp<=0)bus.emit('death');
}
export function stepPlayer(dt,input,mode){
  pstate.coyote-=dt;pstate.jumpBuf-=dt;dmgT+=dt;
  const feet=getBlock(Math.floor(player.x),Math.floor(player.y+.1),Math.floor(player.z));
  const eye=getBlock(Math.floor(player.x),Math.floor(player.y+1.55),Math.floor(player.z));
  const wasWater=pstate.inWater;pstate.inWater=feet===B.WATER;pstate.underwater=eye===B.WATER;
  if(pstate.inWater&&!wasWater&&player.vy<-5){Audio.splash();spawnParticles(player.x,player.y+.5,player.z,tileAvg[blockTile(B.WATER,0)]||[.3,.5,.9],16,3)}
  Audio.underwater(pstate.underwater);
  let ix=input.ix,iy=input.iy;const il=Math.hypot(ix,iy);if(il>1){ix/=il;iy/=il}
  pstate.sneak=input.sneak&&!player.fly;
  pstate.sprint=(input.sprint&&iy>0)||input.joyMag>.92;
  const speed=player.fly?(pstate.sprint?22:11):pstate.inWater?3.2:pstate.sneak?1.4:pstate.sprint?5.8:4.3;
  const fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw),rx=Math.cos(player.yaw),rz=-Math.sin(player.yaw);
  const tx=(fx*iy+rx*ix)*speed,tz=(fz*iy+rz*ix)*speed;
  const acc=player.fly?10:player.onGround?14:pstate.inWater?8:5;
  player.vx+=(tx-player.vx)*Math.min(1,acc*dt);
  player.vz+=(tz-player.vz)*Math.min(1,acc*dt);
  if(player.fly){
    const ty=(input.jump?9:0)+(input.sneak?-9:0);
    player.vy+=(ty-player.vy)*Math.min(1,10*dt);
  }else if(pstate.inWater){
    player.vy-=7*dt;if(input.jump)player.vy+=16*dt;player.vy=clamp(player.vy,-4,4.5);
  }else{
    player.vy-=GRAVITY*dt;player.vy=Math.max(player.vy,-TERMINAL);
    if(pstate.jumpBuf>0&&(player.onGround||pstate.coyote>0)){player.vy=JUMP_V;pstate.jumpBuf=0;pstate.coyote=0;player.onGround=false}
  }
  const wasGround=player.onGround;player.onGround=false;
  moveAxis(0,player.vx*dt);moveAxis(2,player.vz*dt);moveAxis(1,player.vy*dt);
  player.x=clamp(player.x,-30000,30000);player.z=clamp(player.z,-30000,30000);
  if(player.onGround){
    pstate.coyote=.1;
    if(!wasGround){
      if(pstate.fall>3.5&&!pstate.inWater&&!player.fly&&mode==='surv')damage(Math.round(pstate.fall-3));
      if(pstate.fall>1){
        Audio.land(pstate.fall);pstate.landDip=Math.min(.28,pstate.fall*.045);
        if(pstate.fall>2){const b=getBlock(Math.floor(player.x),Math.floor(player.y-.5),Math.floor(player.z));
          spawnParticles(player.x,player.y+.1,player.z,tileAvg[blockTile(b,2)]||[.5,.5,.5],8,2)}
      }
      pstate.fall=0;
    }
  }else if(player.vy<0&&!pstate.inWater&&!player.fly)pstate.fall+=-player.vy*dt;
  if(pstate.inWater||player.fly)pstate.fall=0;
  const hs=Math.hypot(player.vx,player.vz);
  if(player.onGround&&hs>.5){
    pstate.bobPhase+=hs*dt*1.7;pstate.walkDist+=hs*dt;
    if(pstate.walkDist>2.2){pstate.walkDist=0;Audio.step(getBlock(Math.floor(player.x),Math.floor(player.y-.01),Math.floor(player.z)))}
  }
  if(mode==='surv'&&player.hp<20&&dmgT>6){regenT+=dt;if(regenT>3){regenT=0;player.hp=Math.min(20,player.hp+1);bus.emit('hp')}}
  pstate.landDip*=Math.exp(-8*dt);pstate.shake=Math.max(0,pstate.shake-dt*2.2);
  const targetFov=settings.fov+(pstate.sprint&&hs>4?(player.fly?14:9):0);
  pstate.fov+=(targetFov-pstate.fov)*Math.min(1,8*dt);
}
export function groundHeight(){return heightAt(Math.floor(player.x),Math.floor(player.z),world.seed)}
export function resetPlayerMotion(){player.vx=player.vy=player.vz=0;pstate.fall=0;player.fly=false}
