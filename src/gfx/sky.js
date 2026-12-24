import * as THREE from 'three';
import {scene,camera,bgColor} from './renderer.js';
import {settings} from '../core/settings.js';
import {clamp,smooth,mulberry32} from '../core/utils.js';
import {FACES} from '../world/mesher.js';
function glowSprite(inner,outer,px){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const gr=g.createRadialGradient(32,32,4,32,32,32);gr.addColorStop(0,inner);gr.addColorStop(.45,outer);gr.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=gr;g.fillRect(0,0,64,64);g.fillStyle=inner;g.fillRect(32-px/2,32-px/2,px,px);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
export const sky={elev:1,group:null,cloudDrift:0};
let hemi,sun,lamp,sunMesh,moonMesh,stars,starMat,cloudA,cloudB,cloudMat;
const daySky=new THREE.Color(0x87ceeb),nightSky=new THREE.Color(0x070b1e),duskSky=new THREE.Color(0xff9a5c);
const dayHemi=new THREE.Color(0xbcd9ff),nightHemi=new THREE.Color(0x2a3454);
const dayGround=new THREE.Color(0x6b5a3f),nightGround=new THREE.Color(0x1a1a2e);
const daySun=new THREE.Color(0xfff2d8),nightSun=new THREE.Color(0xcfd8ff),duskSun=new THREE.Color(0xff9a5c);
const cloudDay=new THREE.Color(0xffffff),cloudNight=new THREE.Color(0x3a4266),cloudDusk=new THREE.Color(0xffb08a);
const tmp=new THREE.Color(),tmp2=new THREE.Color(),sunDir=new THREE.Vector3(),neg=new THREE.Vector3();
export function initSky(){
  hemi=new THREE.HemisphereLight(0xbcd9ff,0x6b5a3f,.9);scene.add(hemi);
  sun=new THREE.DirectionalLight(0xfff2d8,1.2);scene.add(sun);scene.add(sun.target);
  lamp=new THREE.PointLight(0xffb066,0,18,2);scene.add(lamp);
  sky.group=new THREE.Group();scene.add(sky.group);
  sunMesh=new THREE.Mesh(new THREE.PlaneGeometry(74,74),new THREE.MeshBasicMaterial({map:glowSprite('#fff7d0','rgba(255,220,120,.55)',26),transparent:true,fog:false,depthWrite:false}));
  moonMesh=new THREE.Mesh(new THREE.PlaneGeometry(44,44),new THREE.MeshBasicMaterial({map:glowSprite('#e8ecff','rgba(160,180,255,.35)',18),transparent:true,fog:false,depthWrite:false}));
  sky.group.add(sunMesh,moonMesh);
  const pts=[],r=mulberry32(42);
  for(let i=0;i<650;i++){const th=r()*Math.PI*2,ph=Math.acos(r()*2-1);pts.push(430*Math.sin(ph)*Math.cos(th),430*Math.cos(ph),430*Math.sin(ph)*Math.sin(th))}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  starMat=new THREE.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false});
  stars=new THREE.Points(sg,starMat);sky.group.add(stars);
  const b={pos:[],idx:[]},cr=mulberry32(2024);
  for(let i=0;i<46;i++){const bx=(cr()-.5)*600,bz=(cr()-.5)*600,n=1+((cr()*3)|0);
    for(let k=0;k<n;k++){const x=bx+(cr()-.5)*24,z=bz+(cr()-.5)*18,w=10+cr()*18,d=8+cr()*14;
      for(const f of FACES){const nd=b.pos.length/3;for(const c of f.corners)b.pos.push(x+c.pos[0]*w,78+c.pos[1]*4,z+c.pos[2]*d);b.idx.push(nd,nd+1,nd+2,nd+2,nd+1,nd+3)}}}
  const cg=new THREE.BufferGeometry();cg.setAttribute('position',new THREE.Float32BufferAttribute(b.pos,3));cg.setIndex(b.idx);cg.computeBoundingSphere();
  cloudMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.78,depthWrite:false});
  cloudA=new THREE.Mesh(cg,cloudMat);cloudB=new THREE.Mesh(cg,cloudMat);
  cloudA.frustumCulled=false;cloudB.frustumCulled=false;scene.add(cloudA,cloudB);
  cloudA.visible=cloudB.visible=settings.clouds;
}
export function setCloudsVisible(v){if(cloudA)cloudA.visible=cloudB.visible=v}
export function updateSky(dt,ctx){
  const a=ctx.time*Math.PI*2;sky.elev=Math.sin(a);
  sunDir.set(Math.cos(a),Math.sin(a),.18).normalize();
  const dayF=smooth(clamp((sky.elev+.12)/.4,0,1));
  const duskF=Math.pow(1-Math.abs(sky.elev),4)*(sky.elev>-.18?1:0);
  tmp.copy(nightSky).lerp(daySky,dayF).lerp(duskSky,duskF*.45);
  if(ctx.underwater){tmp.set(0x1a4f9c);scene.fog.near=4;scene.fog.far=26}
  else{scene.fog.near=settings.r*16*.58;scene.fog.far=settings.r*16*.98}
  bgColor.copy(tmp);scene.fog.color.copy(tmp);
  hemi.color.copy(tmp2.copy(nightHemi).lerp(dayHemi,dayF));
  hemi.groundColor.copy(tmp2.copy(nightGround).lerp(dayGround,dayF));
  hemi.intensity=.28+dayF*.72;
  const dir=sky.elev>-.05?sunDir:neg.copy(sunDir).negate();
  sun.position.copy(camera.position).addScaledVector(dir,180);
  sun.target.position.copy(camera.position);
  sun.intensity=sky.elev>-.05?.25+dayF*1.05:.22;
  sun.color.copy(tmp2.copy(nightSun).lerp(daySun,dayF).lerp(duskSun,duskF*.6));
  lamp.intensity=Math.max((1-dayF)*.5,ctx.cave?.55:0);
  lamp.position.copy(camera.position);
  sky.group.position.copy(camera.position);
  sunMesh.position.copy(sunDir).multiplyScalar(440);sunMesh.quaternion.copy(camera.quaternion);
  moonMesh.position.copy(sunDir).multiplyScalar(-440);moonMesh.quaternion.copy(camera.quaternion);
  sunMesh.visible=sky.elev>-.2;moonMesh.visible=sky.elev<.2;
  starMat.opacity=(1-dayF)*.9;stars.rotation.y=ctx.time*Math.PI*2;
  cloudMat.color.copy(tmp2.copy(cloudNight).lerp(cloudDay,dayF).lerp(cloudDusk,duskF*.5));
  sky.cloudDrift+=dt*1.4;
  const px=camera.position.x,pz=camera.position.z;
  const baseX=px-640+((sky.cloudDrift%640)+640)%640,cz=Math.round(pz/640)*640;
  cloudA.position.set(baseX,0,cz);cloudB.position.set(baseX+640,0,cz);
}
