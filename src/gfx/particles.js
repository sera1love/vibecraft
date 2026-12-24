import * as THREE from 'three';
import {scene} from './renderer.js';
import {settings,IS_TOUCH} from '../core/settings.js';
import {clamp} from '../core/utils.js';
import {SOLID} from '../data/blocks.js';
const MAX=IS_TOUCH?150:360;
let mesh,dummy,color,parts=[],getBlockFn=()=>0;
export function initParticles(getBlock){
  getBlockFn=getBlock;
  mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(.09,.09,.09),new THREE.MeshBasicMaterial(),MAX);
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(mesh);
  dummy=new THREE.Object3D();color=new THREE.Color();
  for(let i=0;i<MAX;i++){parts.push({life:0,max:1,x:0,y:0,z:0,vx:0,vy:0,vz:0});
    dummy.position.set(0,-100,0);dummy.scale.setScalar(0);dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,color.setRGB(1,1,1))}
}
export function spawnParticles(x,y,z,rgb,n,spd=3){
  if(!settings.part||!mesh)return;let s=0;
  for(let i=0;i<MAX&&s<n;i++){const p=parts[i];if(p.life>0)continue;
    p.max=p.life=.4+Math.random()*.5;
    p.x=x+(Math.random()-.5)*.7;p.y=y+(Math.random()-.5)*.7;p.z=z+(Math.random()-.5)*.7;
    p.vx=(Math.random()-.5)*spd;p.vy=Math.random()*spd*.9+1;p.vz=(Math.random()-.5)*spd;
    mesh.setColorAt(i,color.setRGB(clamp(rgb[0]*(.8+Math.random()*.4),0,1),clamp(rgb[1]*(.8+Math.random()*.4),0,1),clamp(rgb[2]*(.8+Math.random()*.4),0,1)));s++}
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
}
export function updateParticles(dt){
  if(!mesh)return;let any=false;
  for(let i=0;i<MAX;i++){const p=parts[i];if(p.life<=0)continue;any=true;
    p.life-=dt;p.vy-=20*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
    if(p.vy<0&&SOLID[getBlockFn(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z))]){p.vy*=-.3;p.vx*=.6;p.vz*=.6;p.y=Math.floor(p.y)+1.01}
    const s=p.life<=0?0:clamp(p.life/p.max,0,1);
    dummy.position.set(p.x,p.y,p.z);dummy.scale.setScalar(s);dummy.rotation.set(p.life*5,p.life*7,0);dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);
    if(p.life<=0){dummy.position.set(0,-100,0);dummy.scale.setScalar(0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)}}
  if(any)mesh.instanceMatrix.needsUpdate=true;
}
export function resetParticles(){parts.forEach(p=>p.life=0)}
