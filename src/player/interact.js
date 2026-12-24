import * as THREE from 'three';
import {scene,camera} from '../gfx/renderer.js';
import {REACH,H,P_HALF,P_HEIGHT} from '../core/constants.js';
import {B,BLOCKS,FLORA,PLACEABLE,containerOf} from '../data/blocks.js';
import {toolOf,isBlockItem,itemName} from '../data/items.js';
import {world,raycast,setBlock} from '../world/world.js';
import {crackCanvases,tileAvg,blockTile} from '../gfx/textures.js';
import {spawnParticles} from '../gfx/particles.js';
import {swingHand} from '../gfx/hand.js';
import {Audio} from '../assets/audio.js';
import {bus} from '../core/bus.js';
import {inv,selected,addItem,consumeSelected,damageSelectedTool,makeStackSafe} from '../inventory/inventory.js';
import {createBE,removeBE,blockEntityFor} from '../world/blockentities.js';
import {spawnDrop} from '../world/drops.js';
import {player} from './player.js';
import {mod,clamp} from '../core/utils.js';
let selBox,crackBox,crackMats;
let progress=0,cell=null,target=null,placeT=0;
export function initInteract(){
  selBox=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.002,1.002,1.002)),new THREE.LineBasicMaterial({color:0,transparent:true,opacity:.7}));
  selBox.visible=false;selBox.renderOrder=3;scene.add(selBox);
  crackMats=crackCanvases.map(c=>{const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;
    return new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})});
  crackBox=new THREE.Mesh(new THREE.BoxGeometry(1.004,1.004,1.004),crackMats[0]);
  crackBox.visible=false;crackBox.renderOrder=2;scene.add(crackBox);
}
const dir=new THREE.Vector3();
export function currentTarget(){camera.updateMatrixWorld();camera.getWorldDirection(dir);return raycast(camera.position,dir,REACH)}
export function miningTime(id,mode){
  if(mode==='creat')return .12;
  const b=BLOCKS[id];if(!b||!isFinite(b.hardness))return Infinity;
  const st=selected(),tool=st?toolOf(st.id):null;
  const match=tool&&b.tool&&tool.type===b.tool;
  const canHarvest=!b.tier||(match&&tool.tier>=b.tier);
  const mult=match?tool.speed:1;
  return b.hardness*(canHarvest?1.5:5)/mult;
}
export function canHarvest(id,mode){
  if(mode==='creat')return true;
  const b=BLOCKS[id];if(!b||!b.tier)return true;
  const st=selected(),tool=st?toolOf(st.id):null;
  return !!(tool&&b.tool&&tool.type===b.tool&&tool.tier>=b.tier);
}
function breakBlock(t,mode){
  const b=BLOCKS[t.id];if(!b||!isFinite(b.hardness))return;
  const harvest=canHarvest(t.id,mode);
  const be=removeBE(t.x,t.y,t.z);
  if(!setBlock(t.x,t.y,t.z,B.AIR))return;
  if(be&&be.slots)be.slots.forEach(s=>{if(s)spawnDrop(t.x+.5,t.y+.5,t.z+.5,s,(Math.random()-.5)*2,2.5,(Math.random()-.5)*2)});
  if(mode==='surv'){
    if(harvest){
      const dropId=b.drop;
      const st={id:dropId,n:1};
      const left=addItem(st);
      if(left>0)spawnDrop(t.x+.5,t.y+.5,t.z+.5,{id:dropId,n:left},0,2,0);
      else bus.emit('pickup',dropId,1);
      Audio.pop();
    }else{
      bus.emit('toast','info','⛏','Нужен инструмент получше',b.tool==='pickaxe'?`Кирка уровня ${b.tier}+`:'Подходящий инструмент');
    }
    damageSelectedTool(1);
  }
  spawnParticles(t.x+.5,t.y+.5,t.z+.5,tileAvg[blockTile(t.id,2)]||[.5,.5,.5],22,3.2);
  Audio.breakS(t.id);
  bus.emit('mined',t.id,harvest);
}
function placeBlock(t,mode){
  const st=selected();
  if(!st||!isBlockItem(st.id)||!PLACEABLE.has(st.id))return false;
  const id=st.id;
  let x=t.x,y=t.y,z=t.z;
  if(!FLORA[t.id]){x+=t.face[0];y+=t.face[1];z+=t.face[2]}
  if(y<1||y>=H)return false;
  const cur=world.getBlock(x,y,z);
  if(cur!==B.AIR&&cur!==B.WATER&&!FLORA[cur])return false;
  if(FLORA[id]&&![B.GRASS,B.DIRT].includes(world.getBlock(x,y-1,z))){Audio.deny();return false}
  if(!FLORA[id]&&x<player.x+P_HALF&&x+1>player.x-P_HALF&&y<player.y+P_HEIGHT&&y+1>player.y&&z<player.z+P_HALF&&z+1>player.z-P_HALF)return false;
  if(!setBlock(x,y,z,id))return false;
  const cont=blockEntityFor(id);
  if(cont){const dirIdx=mod(Math.round(player.yaw/(Math.PI/2)),4);createBE(x,y,z,cont,dirIdx)}
  if(mode==='surv')consumeSelected(1);
  Audio.place(id);
  spawnParticles(x+.5,y+.5,z+.5,tileAvg[blockTile(id,2)]||[.5,.5,.5],6,1.6);
  swingHand();bus.emit('placed',id);
  return true;
}
export function useTarget(){
  const t=currentTarget();if(!t)return;
  const cont=containerOf(t.id);
  if(cont&&!player.fly&&!bus.sneaking){
    swingHand();Audio.click();
    bus.emit('open-container',cont,t.x,t.y,t.z);
    return;
  }
  if(placeBlock(t,bus.mode))placeT=.25;
}
export function pickBlock(){
  const t=currentTarget();if(!t||!PLACEABLE.has(t.id))return;
  bus.emit('pick-block',t.id);
}
export function updateInteract(dt,input,mode){
  target=currentTarget();
  selBox.visible=!!target;
  if(target)selBox.position.set(target.x+.5,target.y+.5,target.z+.5);
  if(input.mining&&target&&isFinite(BLOCKS[target.id]?.hardness??Infinity)){
    if(!cell||cell.x!==target.x||cell.y!==target.y||cell.z!==target.z){cell={x:target.x,y:target.y,z:target.z};progress=0}
    progress+=dt/miningTime(target.id,mode);
    crackBox.visible=true;crackBox.material=crackMats[clamp(progress*10|0,0,9)];
    crackBox.position.set(target.x+.5,target.y+.5,target.z+.5);
    if(progress>=1){breakBlock(target,mode);progress=0;cell=null;crackBox.visible=false}
  }else{progress=0;cell=null;crackBox.visible=false}
  if(input.placing){placeT-=dt;if(placeT<=0&&target){if(placeBlock(target,mode))placeT=.25;else placeT=.2}}
}
export function resetInteract(){progress=0;cell=null;if(crackBox)crackBox.visible=false;if(selBox)selBox.visible=false}
