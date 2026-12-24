import * as THREE from 'three';
export function makeAvatar(name,color){
  const g=new THREE.Group(),skin='#e0ac69';
  const mk=c=>new THREE.MeshLambertMaterial({color:c});
  const fc=document.createElement('canvas');fc.width=fc.height=8;const fg=fc.getContext('2d');
  fg.fillStyle=skin;fg.fillRect(0,0,8,8);fg.fillStyle='#3b2a1a';fg.fillRect(0,0,8,2);
  fg.fillStyle='#fff';fg.fillRect(1,3,2,1);fg.fillRect(5,3,2,1);
  fg.fillStyle='#4a6cd4';fg.fillRect(2,3,1,1);fg.fillRect(5,3,1,1);
  fg.fillStyle='#7a4a32';fg.fillRect(2,6,4,1);
  const ft=new THREE.CanvasTexture(fc);ft.magFilter=THREE.NearestFilter;ft.minFilter=THREE.NearestFilter;ft.colorSpace=THREE.SRGBColorSpace;
  const skinM=mk(skin),shirtM=mk(color),pantsM=mk(new THREE.Color(color).multiplyScalar(.55));
  const headM=[skinM,skinM,mk('#3b2a1a'),skinM,skinM,new THREE.MeshLambertMaterial({map:ft})];
  const head=new THREE.Mesh(new THREE.BoxGeometry(.45,.45,.45),headM);head.position.y=1.52;g.add(head);
  const torso=new THREE.Mesh(new THREE.BoxGeometry(.5,.6,.25),shirtM);torso.position.y=1;g.add(torso);
  const limb=(w,h,d,mat,x,y)=>{const p=new THREE.Group();p.position.set(x,y,0);const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.y=-h/2;p.add(m);g.add(p);return p};
  const armL=limb(.18,.58,.2,shirtM,-.35,1.26),armR=limb(.18,.58,.2,shirtM,.35,1.26);
  const legL=limb(.22,.7,.22,pantsM,-.13,.7),legR=limb(.22,.7,.22,pantsM,.13,.7);
  const tc=document.createElement('canvas');let tg=tc.getContext('2d');
  tg.font='10px "Press Start 2P",monospace';const tw=Math.ceil(tg.measureText(name).width)+16;
  tc.width=tw;tc.height=22;tg=tc.getContext('2d');
  tg.fillStyle='rgba(6,9,14,.72)';tg.fillRect(0,0,tw,22);
  tg.font='10px "Press Start 2P",monospace';tg.fillStyle='#fff';tg.textBaseline='middle';tg.fillText(name,8,12);
  const tt=new THREE.CanvasTexture(tc);tt.colorSpace=THREE.SRGBColorSpace;
  const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:tt,depthTest:false,transparent:true}));
  tag.scale.set(tw/64,22/64,1);tag.position.y=2.02;tag.renderOrder=20;g.add(tag);
  g.userData={head,armL,armR,legL,legR,tag,mats:[skinM,shirtM,pantsM,...headM],texs:[ft,tt]};
  return g;
}
export function disposeAvatar(a){
  a.traverse(o=>{if(o.geometry)o.geometry.dispose()});
  (a.userData.mats||[]).forEach(m=>m.dispose&&m.dispose());
  (a.userData.texs||[]).forEach(t=>t.dispose());
}
