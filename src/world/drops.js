import * as THREE from 'three';
import {scene,camera} from '../gfx/renderer.js';
import {MAX_DROPS} from '../core/constants.js';
import {SOLID} from '../data/blocks.js';
import {iconFor} from '../gfx/icons.js';
import {itemName,maxStack} from '../data/items.js';
import {bus} from '../core/bus.js';
const drops=[];const texCache=new Map();
let getBlockFn=()=>0,addFn=()=>0;
export function initDrops(getBlock,addItem){getBlockFn=getBlock;addFn=addItem}
function spriteMat(id){
  let m=texCache.get(id);
  if(!m){const t=new THREE.TextureLoader().load(iconFor(id));t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.colorSpace=THREE.SRGBColorSpace;
    m=new THREE.SpriteMaterial({map:t,transparent:true,alphaTest:.3});texCache.set(id,m)}
  return m;
}
export function spawnDrop(x,y,z,stack,vx=0,vy=2,vz=0){
  if(!stack||stack.n<=0)return;
  if(drops.length>=MAX_DROPS){const old=drops.shift();scene.remove(old.sprite)}
  const s=new THREE.Sprite(spriteMat(stack.id));
  s.scale.set(.36,.36,.36);s.position.set(x,y,z);scene.add(s);
  drops.push({sprite:s,stack:{...stack},x,y,z,vx,vy,vz,age:0,pick:0});
}
export function updateDrops(dt,player,canPick){
  for(let i=drops.length-1;i>=0;i--){
    const d=drops[i];d.age+=dt;d.pick=Math.max(0,d.pick-dt);
    d.vy-=18*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;
    if(SOLID[getBlockFn(Math.floor(d.x),Math.floor(d.y-.18),Math.floor(d.z))]){
      d.y=Math.floor(d.y-.18)+1.2;d.vy=0;d.vx*=.7;d.vz*=.7;
    }
    const dx=player.x-d.x,dy=player.y+.9-d.y,dz=player.z-d.z,dist=Math.hypot(dx,dy,dz);
    if(canPick&&d.pick<=0&&dist<2.2){
      d.vx+=dx/dist*14*dt;d.vy+=dy/dist*10*dt;d.vz+=dz/dist*14*dt;
      if(dist<.9){
        const left=addFn(d.stack);
        if(left<d.stack.n){
          bus.emit('pickup',d.stack.id,d.stack.n-left);
          scene.remove(d.sprite);drops.splice(i,1);continue;
        }else d.pick=1.5;
      }
    }
    d.sprite.position.set(d.x,d.y+Math.sin(d.age*3)*.06,d.z);
    const sc=.34+Math.sin(d.age*4)*.02;d.sprite.scale.set(sc,sc,sc);
    if(d.age>240){scene.remove(d.sprite);drops.splice(i,1)}
  }
}
export function clearDrops(){drops.forEach(d=>scene.remove(d.sprite));drops.length=0}
export function dropCount(){return drops.length}
