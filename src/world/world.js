import * as THREE from 'three';
import {CHUNK,H} from '../core/constants.js';
import {B,OPAQUE} from '../data/blocks.js';
import {bus} from '../core/bus.js';
import {generateChunkData,heightAt} from './worldgen.js';
import {buildChunk} from './mesher.js';
import {atlasTex} from '../gfx/textures.js';
import {resetParticles} from '../gfx/particles.js';
export const world={
  seed:1337,scene:null,chunks:new Map(),edits:new Map(),
  materials:null,lastCenter:'',queue:[],pruneT:0,
  getBlock,opaqueAt,setBlock,remeshAt,ensureData,height:(x,z)=>heightAt(x,z,world.seed)
};
const ck=(cx,cz)=>(cx+2048)*4096+(cz+2048);
export function initWorld(scene){
  world.scene=scene;
  world.materials={
    opaque:new THREE.MeshLambertMaterial({map:atlasTex,vertexColors:true}),
    cutout:new THREE.MeshLambertMaterial({map:atlasTex,vertexColors:true,alphaTest:.5,side:THREE.DoubleSide}),
    water:new THREE.MeshLambertMaterial({map:atlasTex,vertexColors:true,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide}),
    glow:new THREE.MeshBasicMaterial({map:atlasTex,vertexColors:true})
  };
}
export function refreshWorldMaterials(){Object.values(world.materials).forEach(m=>{m.map=atlasTex;m.needsUpdate=true})}
export function ensureData(cx,cz){
  const key=ck(cx,cz);let ch=world.chunks.get(key);if(ch)return ch;
  const data=generateChunkData(cx,cz,world.seed,world.edits.get(key));
  ch={cx,cz,data,meshes:[],heights:null};world.chunks.set(key,ch);return ch;
}
export function getBlock(x,y,z){
  if(y<0)return B.BEDROCK;if(y>=H)return B.AIR;
  const cx=Math.floor(x/16),cz=Math.floor(z/16);
  return ensureData(cx,cz).data[(x-cx*16)+(z-cz*16)*16+y*256];
}
export function opaqueAt(x,y,z){if(y<0)return true;if(y>=H)return false;return OPAQUE[getBlock(x,y,z)]}
export function remeshAt(x,y,z){
  const cx=Math.floor(x/16),cz=Math.floor(z/16);
  const ch=world.chunks.get(ck(cx,cz));if(ch&&ch.meshes.length)buildChunk(ch,world,world.materials);
}
export function setBlock(x,y,z,id,remote=false){
  if(y<1||y>=H)return false;
  const cx=Math.floor(x/16),cz=Math.floor(z/16),lx=x-cx*16,lz=z-cz*16;
  const ch=ensureData(cx,cz),idx=lx+lz*16+y*256;
  if(ch.data[idx]===id)return false;
  ch.data[idx]=id;
  const key=ck(cx,cz);let ed=world.edits.get(key);if(!ed){ed=new Map();world.edits.set(key,ed)}
  ed.set(idx,id);
  buildChunk(ch,world,world.materials);
  if(lx===0)remeshAt(x-1,y,z);if(lx===15)remeshAt(x+1,y,z);
  if(lz===0)remeshAt(x,y,z-1);if(lz===15)remeshAt(x,y,z+1);
  bus.emit('block:set',x,y,z,id,remote);
  return true;
}
export function raycast(o,d,max){
  let x=Math.floor(o.x),y=Math.floor(o.y),z=Math.floor(o.z);
  const sx=Math.sign(d.x),sy=Math.sign(d.y),sz=Math.sign(d.z);
  const dx=Math.abs(d.x)<1e-9?1e9:Math.abs(1/d.x),dy=Math.abs(d.y)<1e-9?1e9:Math.abs(1/d.y),dz=Math.abs(d.z)<1e-9?1e9:Math.abs(1/d.z);
  let tx=sx>0?(x+1-o.x)*dx:(o.x-x)*dx,ty=sy>0?(y+1-o.y)*dy:(o.y-y)*dy,tz=sz>0?(z+1-o.z)*dz:(o.z-z)*dz;
  let face=[0,0,0],t=0;
  for(let i=0;i<180;i++){
    const id=getBlock(x,y,z);
    if(id!==B.AIR&&id!==B.WATER)return{x,y,z,id,face};
    if(tx<ty&&tx<tz){x+=sx;t=tx;tx+=dx;face=[-sx,0,0]}
    else if(ty<tz){y+=sy;t=ty;ty+=dy;face=[0,-sy,0]}
    else{z+=sz;t=tz;tz+=dz;face=[0,0,-sz]}
    if(t>max)return null;
  }
  return null;
}
function needed(cx,cz,R){const l=[];for(let dz=-R;dz<=R;dz++)for(let dx=-R;dx<=R;dx++)if(dx*dx+dz*dz<=R*R+1)l.push([cx+dx,cz+dz,dx*dx+dz*dz]);return l.sort((a,b)=>a[2]-b[2])}
export function updateChunks(px,pz,R,budget){
  const cx=Math.floor(px/16),cz=Math.floor(pz/16),key=cx+','+cz+','+R;
  if(key!==world.lastCenter){
    world.lastCenter=key;
    world.queue=needed(cx,cz,R).filter(([x,z])=>{const c=world.chunks.get(ck(x,z));return!c||!c.meshes.length});
  }
  const t0=performance.now();
  while(world.queue.length&&performance.now()-t0<budget){
    const[x,z]=world.queue.shift(),ch=ensureData(x,z);
    if(!ch.meshes.length)buildChunk(ch,world,world.materials);
  }
  if(++world.pruneT>120){
    world.pruneT=0;
    for(const[k,ch]of world.chunks){
      const dx=ch.cx-cx,dz=ch.cz-cz;
      if(dx*dx+dz*dz>(R+2)*(R+2)){ch.meshes.forEach(m=>{world.scene.remove(m);m.geometry.dispose()});world.chunks.delete(k)}
    }
  }
}
export async function buildArea(px,pz,R,onP){
  const cx=Math.floor(px/16),cz=Math.floor(pz/16),list=needed(cx,cz,R);
  for(let i=0;i<list.length;i++){
    const[x,z]=list[i],ch=ensureData(x,z);
    if(!ch.meshes.length)buildChunk(ch,world,world.materials);
    if(i%6===0){onP&&onP(i/list.length);await new Promise(r=>setTimeout(r,0))}
  }
  onP&&onP(1);world.lastCenter='';world.queue=[];
}
export async function remeshAll(onP){
  const list=[...world.chunks.values()].filter(c=>c.meshes.length);
  for(let i=0;i<list.length;i++){buildChunk(list[i],world,world.materials);
    if(i%6===0){onP&&onP(i/list.length);await new Promise(r=>setTimeout(r,0))}}
  onP&&onP(1);
}
export function clearWorld(){
  for(const[,ch]of world.chunks)ch.meshes.forEach(m=>{world.scene.remove(m);m.geometry.dispose()});
  world.chunks.clear();world.edits.clear();world.lastCenter='';world.queue=[];resetParticles();
}
export function flattenEdits(){
  const out=[];
  for(const[key,map]of world.edits){
    const cx=Math.floor(key/4096)-2048,cz=key%4096-2048;
    for(const[idx,id]of map){const y=(idx/256)|0,rem=idx%256,lz=(rem/16)|0,lx=rem%16;out.push([cx*16+lx,y,cz*16+lz,id])}
  }
  return out;
}
export function applyEdits(arr){
  for(const[x,y,z,id]of arr||[]){
    const cx=Math.floor(x/16),cz=Math.floor(z/16),key=ck(cx,cz);
    let ed=world.edits.get(key);if(!ed){ed=new Map();world.edits.set(key,ed)}
    ed.set((x-cx*16)+(z-cz*16)*16+y*256,id);
  }
}
