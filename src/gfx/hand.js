import * as THREE from 'three';
import {camera} from './renderer.js';
import {atlasTex,uvPush,blockTile,tiles,T,itemSprite} from './textures.js';
import {FACES} from '../world/mesher.js';
import {CUTOUT,FLORA,GLOWB} from '../data/blocks.js';
import {isBlockItem,itemDef} from '../data/items.js';
const group=new THREE.Group();
const mats={op:null,cut:null,glo:null};
let mesh=null,armMat=null,swing=1,itemTexCache=new Map();
function blockGeo(id){
  const b={pos:[],nor:[],uv:[],col:[],idx:[]};
  if(FLORA[id]){const ti=blockTile(id,0);
    for(const q of[[[.15,.15],[.85,.85]],[[.15,.85],[.85,.15]]]){
      const nd=b.pos.length/3,p=[[q[0][0],0,q[0][1]],[q[1][0],0,q[1][1]],[q[0][0],1,q[0][1]],[q[1][0],1,q[1][1]]],uv=[[0,0],[1,0],[0,1],[1,1]];
      for(let i=0;i<4;i++){b.pos.push(p[i][0]-.5,p[i][1]-.5,p[i][2]-.5);b.nor.push(0,1,0);uvPush(b.uv,ti,uv[i][0],uv[i][1]);b.col.push(1,1,1)}
      b.idx.push(nd,nd+1,nd+2,nd+2,nd+1,nd+3)}
  }else for(const f of FACES){
    const nd=b.pos.length/3,ti=blockTile(id,f.fi,{front:true,lit:false});
    for(const c of f.corners){b.pos.push(c.pos[0]-.5,c.pos[1]-.5,c.pos[2]-.5);b.nor.push(...f.dir);uvPush(b.uv,ti,c.uv[0],c.uv[1]);const br=.55+.45*f.shade;b.col.push(br,br,br)}
    b.idx.push(nd,nd+1,nd+2,nd+2,nd+1,nd+3)}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(b.pos,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(b.nor,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(b.col,3));
  g.setIndex(b.idx);return g;
}
export function initHand(){
  camera.add(group);group.position.set(.58,-.5,-.85);
  mats.op=new THREE.MeshLambertMaterial({map:atlasTex,vertexColors:true,depthTest:false,fog:false});
  mats.cut=new THREE.MeshLambertMaterial({map:atlasTex,vertexColors:true,alphaTest:.5,side:THREE.DoubleSide,depthTest:false,fog:false});
  mats.glo=new THREE.MeshBasicMaterial({map:atlasTex,vertexColors:true,depthTest:false,fog:false});
  const at=new THREE.CanvasTexture(tiles[T.ARM]);
  at.magFilter=THREE.NearestFilter;at.minFilter=THREE.NearestFilter;at.colorSpace=THREE.SRGBColorSpace;
  armMat=new THREE.MeshLambertMaterial({map:at,depthTest:false,fog:false});
}
export function refreshHandMaterials(){
  Object.values(mats).forEach(m=>{if(m){m.map=atlasTex;m.needsUpdate=true}});
  itemTexCache.forEach(t=>t.dispose());itemTexCache.clear();
}
export function setHandItem(stack){
  if(mesh){group.remove(mesh);mesh.geometry.dispose();if(mesh.material&&mesh.material.__own){mesh.material.map?.dispose();mesh.material.dispose()}mesh=null}
  if(stack&&isBlockItem(stack.id)){
    const mat=GLOWB[stack.id]?mats.glo:CUTOUT[stack.id]?mats.cut:mats.op;
    mesh=new THREE.Mesh(blockGeo(stack.id),mat);mesh.scale.setScalar(.34);mesh.rotation.set(.12,.5,0);
  }else if(stack){
    let tex=itemTexCache.get(stack.id);
    if(!tex){tex=new THREE.CanvasTexture(itemSprite(stack.id));tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.NearestFilter;tex.colorSpace=THREE.SRGBColorSpace;itemTexCache.set(stack.id,tex)}
    const m=new THREE.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.4,side:THREE.DoubleSide,depthTest:false,fog:false});
    m.__own=true;
    mesh=new THREE.Mesh(new THREE.PlaneGeometry(.5,.5),m);mesh.rotation.set(0,-.5,-.6);mesh.position.set(0,0,0);
  }else{
    mesh=new THREE.Mesh(new THREE.BoxGeometry(.2,.55,.2),armMat);mesh.rotation.set(.5,.15,.1);mesh.position.set(.05,-.1,.1);
  }
  mesh.renderOrder=999;group.add(mesh);
}
export function swingHand(){swing=0}
export function updateHand(dt,bobPhase,bobA){
  if(swing<1)swing=Math.min(1,swing+dt*4.5);
  const s=Math.sin(swing*Math.PI);
  group.position.set(.58,-.5+Math.sin(bobPhase*2)*.02*bobA-s*.14,-.85-s*.18);
  group.rotation.set(-s*1.05,s*.35,0);
}
export function setHandVisible(v){group.visible=v}
