import * as THREE from 'three';
import {H} from '../core/constants.js';
import {B,OPAQUE,CUTOUT,FLORA,GLOWB} from '../data/blocks.js';
import {uvPush,blockTile} from '../gfx/textures.js';
import {hash2} from './noise.js';
import {getBE} from './blockentities.js';
export const FACES=[
 {dir:[-1,0,0],shade:.62,corners:[{pos:[0,1,0],uv:[0,1]},{pos:[0,0,0],uv:[0,0]},{pos:[0,1,1],uv:[1,1]},{pos:[0,0,1],uv:[1,0]}]},
 {dir:[1,0,0],shade:.62,corners:[{pos:[1,1,1],uv:[0,1]},{pos:[1,0,1],uv:[0,0]},{pos:[1,1,0],uv:[1,1]},{pos:[1,0,0],uv:[1,0]}]},
 {dir:[0,-1,0],shade:.5,corners:[{pos:[1,0,1],uv:[1,0]},{pos:[0,0,1],uv:[0,0]},{pos:[1,0,0],uv:[1,1]},{pos:[0,0,0],uv:[0,1]}]},
 {dir:[0,1,0],shade:1,corners:[{pos:[0,1,1],uv:[1,1]},{pos:[1,1,1],uv:[0,1]},{pos:[0,1,0],uv:[1,0]},{pos:[1,1,0],uv:[0,0]}]},
 {dir:[0,0,-1],shade:.8,corners:[{pos:[1,0,0],uv:[0,0]},{pos:[0,0,0],uv:[1,0]},{pos:[1,1,0],uv:[0,1]},{pos:[0,1,0],uv:[1,1]}]},
 {dir:[0,0,1],shade:.8,corners:[{pos:[0,0,1],uv:[0,0]},{pos:[1,0,1],uv:[1,0]},{pos:[0,1,1],uv:[0,1]},{pos:[1,1,1],uv:[1,1]}]}];
FACES.forEach((f,fi)=>{
  f.fi=fi;const ax=f.dir.findIndex(v=>v!==0),ts=[0,1,2].filter(a=>a!==ax);
  f.corners.forEach(c=>{const s1=c.pos[ts[0]]===1?1:-1,s2=c.pos[ts[1]]===1?1:-1,o1=[0,0,0],o2=[0,0,0];
    o1[ts[0]]=s1;o2[ts[1]]=s2;c.ao={s1:o1,s2:o2,c:[o1[0]+o2[0],o1[1]+o2[1],o1[2]+o2[2]]}});
});
export const DIR_FACE=[5,1,4,0];
const buf=()=>({pos:[],nor:[],uv:[],col:[],idx:[]});
function makeGeo(b){
  if(!b.idx.length)return null;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(b.pos,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(b.nor,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(b.col,3));
  g.setIndex(b.idx);g.computeBoundingSphere();return g;
}
export function buildChunk(ch,world,materials){
  ch.meshes.forEach(m=>{world.scene.remove(m);m.geometry.dispose()});ch.meshes=[];
  const{cx,cz,data}=ch,bx=cx*16,bz=cz*16;
  const heights=new Int16Array(256).fill(-1);
  for(let lz=0;lz<16;lz++)for(let lx=0;lx<16;lx++)
    for(let y=H-1;y>=0;y--){const id=data[lx+lz*16+y*256];if(OPAQUE[id]||id===B.LEAF){heights[lx+lz*16]=y;break}}
  ch.heights=heights;
  const op=buf(),cut=buf(),wat=buf(),glo=buf();
  const getL=(x,y,z)=>{
    if(y<0)return B.BEDROCK;if(y>=H)return B.AIR;
    if(x>=0&&x<16&&z>=0&&z<16)return data[x+z*16+y*256];
    return world.getBlock(bx+x,y,bz+z);
  };
  const emit=(out,x,y,z,f,ti,sky,aoOn,waterTop)=>{
    const nd=out.pos.length/3,ao=[3,3,3,3];
    const px=bx+x+f.dir[0],py=y+f.dir[1],pz=bz+z+f.dir[2];
    for(let i=0;i<4;i++){
      const c=f.corners[i],vy=(waterTop&&c.pos[1]===1)?.88:c.pos[1];
      out.pos.push(x+c.pos[0],y+vy,z+c.pos[2]);out.nor.push(f.dir[0],f.dir[1],f.dir[2]);
      uvPush(out.uv,ti,c.uv[0],c.uv[1]);
      if(aoOn){
        const s1=world.opaqueAt(px+c.ao.s1[0],py+c.ao.s1[1],pz+c.ao.s1[2])?1:0;
        const s2=world.opaqueAt(px+c.ao.s2[0],py+c.ao.s2[1],pz+c.ao.s2[2])?1:0;
        const cc=world.opaqueAt(px+c.ao.c[0],py+c.ao.c[1],pz+c.ao.c[2])?1:0;
        ao[i]=(s1&&s2)?0:3-(s1+s2+cc);
      }
      const br=f.shade*(.55+.15*ao[i])*sky;out.col.push(br,br,br);
    }
    if(ao[0]+ao[3]>ao[1]+ao[2])out.idx.push(nd,nd+1,nd+3,nd,nd+3,nd+2);
    else out.idx.push(nd,nd+1,nd+2,nd+2,nd+1,nd+3);
  };
  for(let y=0;y<H;y++)for(let lz=0;lz<16;lz++)for(let lx=0;lx<16;lx++){
    const id=data[lx+lz*16+y*256];if(!id)continue;
    const topY=heights[lx+lz*16],sky=y>=topY?1:Math.max(.32,1-(topY-y)*.085);
    if(FLORA[id]){
      const ox=(hash2(bx+lx,bz+lz,world.seed+21)-.5)*.24,oz=(hash2(bx+lx,bz+lz,world.seed+22)-.5)*.24;
      const ti=blockTile(id,0);
      for(const q of[[[.15,.15],[.85,.85]],[[.15,.85],[.85,.15]]]){
        const nd=cut.pos.length/3,p=[[q[0][0],0,q[0][1]],[q[1][0],0,q[1][1]],[q[0][0],1,q[0][1]],[q[1][0],1,q[1][1]]],uv=[[0,0],[1,0],[0,1],[1,1]];
        for(let i=0;i<4;i++){cut.pos.push(lx+p[i][0]+ox,y+p[i][1],lz+p[i][2]+oz);cut.nor.push(0,1,0);uvPush(cut.uv,ti,uv[i][0],uv[i][1]);cut.col.push(sky,sky,sky)}
        cut.idx.push(nd,nd+1,nd+2,nd+2,nd+1,nd+3);
      }
      continue;
    }
    const isWater=id===B.WATER,isGlow=GLOWB[id];
    const waterTop=isWater&&getL(lx,y+1,lz)!==B.WATER;
    const be=(id===B.FURNACE||id===B.CHEST||id===B.CRAFT)?getBE(bx+lx,y,bz+lz):null;
    const frontFace=be?DIR_FACE[be.dir||0]:-1;
    for(const f of FACES){
      const n=getL(lx+f.dir[0],y+f.dir[1],lz+f.dir[2]);
      if(OPAQUE[n])continue;
      if(n===id&&(isWater||id===B.GLASS||id===B.LEAF))continue;
      if(isWater&&n!==B.AIR&&!FLORA[n]&&n!==B.GLASS&&n!==B.LEAF)continue;
      const ctx={front:f.fi===frontFace,lit:be?(be.burn>0):false};
      const ti=blockTile(id,f.fi,ctx);
      if(isWater)emit(wat,lx,y,lz,f,ti,sky*.95,false,waterTop);
      else if(isGlow){
        const nd=glo.pos.length/3;
        for(const c of f.corners){glo.pos.push(lx+c.pos[0],y+c.pos[1],lz+c.pos[2]);glo.nor.push(...f.dir);uvPush(glo.uv,ti,c.uv[0],c.uv[1]);glo.col.push(1,1,1)}
        glo.idx.push(nd,nd+1,nd+2,nd+2,nd+1,nd+3);
      }else emit(CUTOUT[id]?cut:op,lx,y,lz,f,ti,sky,true,false);
    }
  }
  const add=(b,mat,order)=>{const g=makeGeo(b);if(!g)return;const m=new THREE.Mesh(g,mat);m.position.set(bx,0,bz);if(order)m.renderOrder=order;world.scene.add(m);ch.meshes.push(m)};
  add(op,materials.opaque,0);add(cut,materials.cutout,0);add(glo,materials.glow,0);add(wat,materials.water,1);
}
