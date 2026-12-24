import {CHUNK,H,SEA} from '../core/constants.js';
import {clamp} from '../core/utils.js';
import {B} from '../data/blocks.js';
import {hash2,hash3,fbm2,noise3} from './noise.js';
export function heightAt(x,z,seed){
  const c=fbm2(x*.0045,z*.0045,3,seed),d=fbm2(x*.02+37,z*.02+11,4,seed+1);
  let m=fbm2(x*.008+91,z*.008+53,3,seed+2);m=Math.max(0,m-.12);
  return clamp(Math.floor(30+c*9+d*4+m*m*72),4,H-10);
}
export function treeAt(x,z,seed){
  const h=heightAt(x,z,seed);if(h<=SEA+1||h>=44)return 0;
  const dens=fbm2(x*.01+5,z*.01,2,seed+3)>.1?.03:.004;
  return hash2(x,z,seed+777)<dens?4+((hash2(x,z,seed+778)*3)|0):0;
}
export function floraAt(x,z,seed){const r=hash2(x,z,seed+555);if(r<.012)return r<.006?B.POPPY:B.DANDELION;if(r<.1)return B.TALLGRASS;return 0}
export function generateChunkData(cx,cz,seed,edits){
  const data=new Uint8Array(256*H),bx=cx*CHUNK,bz=cz*CHUNK;
  for(let lz=0;lz<16;lz++)for(let lx=0;lx<16;lx++){
    const wx=bx+lx,wz=bz+lz,h=heightAt(wx,wz,seed),beach=h<=SEA+1,snowy=h>=46;
    for(let y=0;y<=h;y++){
      let id;
      if(y===0||(y===1&&hash3(wx,y,wz,seed+9)<.5))id=B.BEDROCK;
      else if(y===h)id=beach?B.SAND:snowy?B.SNOW:B.GRASS;
      else if(y>=h-3)id=beach?B.SAND:B.DIRT;
      else{
        id=B.STONE;const r=hash3(wx,y,wz,seed+31);
        if(y<=13&&r<.006)id=B.DIAMOND_ORE;
        else if(y<=28&&r<.014)id=B.IRON_ORE;
        else if(y<=48&&r<.024)id=B.COAL_ORE;
        else if(y<=20&&r>.9975)id=B.GLOW;
        if(y>=4&&y<=h-4&&!(h<=SEA&&y>h-6)&&noise3(wx*.075,y*.11,wz*.075,seed+99)>.68)id=B.AIR;
      }
      data[lx+lz*16+y*256]=id;
    }
    for(let y=h+1;y<=SEA;y++)data[lx+lz*16+y*256]=B.WATER;
    if(!beach&&!snowy&&h+1<H){const f=floraAt(wx,wz,seed);if(f)data[lx+lz*16+(h+1)*256]=f}
  }
  for(let tz=bz-2;tz<bz+18;tz++)for(let tx=bx-2;tx<bx+18;tx++){
    const th=treeAt(tx,tz,seed);if(!th)continue;
    const h=heightAt(tx,tz,seed),base=h+1;
    const put=(wx,wy,wz,id,air)=>{const lx=wx-bx,lz=wz-bz;if(lx<0||lx>15||lz<0||lz>15||wy<1||wy>=H)return;
      const i=lx+lz*16+wy*256;if(air&&data[i]!==B.AIR)return;data[i]=id};
    for(let y=base;y<base+th;y++)put(tx,y,tz,B.LOG,false);
    for(let ly=base+th-2;ly<=base+th+1;ly++){
      const top=ly>=base+th,rad=top?1:2;
      for(let dx=-rad;dx<=rad;dx++)for(let dz=-rad;dz<=rad;dz++){
        if(top&&Math.abs(dx)+Math.abs(dz)>1)continue;
        if(Math.abs(dx)===rad&&Math.abs(dz)===rad&&hash3(tx+dx,ly,tz+dz,seed+5)<.5)continue;
        if(dx===0&&dz===0&&ly<base+th)continue;
        put(tx+dx,ly,tz+dz,B.LEAF,true);
      }
    }
  }
  if(edits)for(const[i,id]of edits)data[i]=id;
  return data;
}
