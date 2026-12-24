import {atlas,TP,uvRect,tiles,blockTile,itemSprite} from './textures.js';
import {isBlockItem,itemDef} from '../data/items.js';
import {FLORA,B} from '../data/blocks.js';
const cache=new Map();
function texTri(g,img,s0,s1,s2,d0,d1,d2){
  const ux=s1[0]-s0[0],uy=s1[1]-s0[1],vx=s2[0]-s0[0],vy=s2[1]-s0[1],det=ux*vy-vx*uy;if(!det)return;
  const Ux=d1[0]-d0[0],Uy=d1[1]-d0[1],Vx=d2[0]-d0[0],Vy=d2[1]-d0[1];
  const a=(Ux*vy-Vx*uy)/det,c=(Vx*ux-Ux*vx)/det,b=(Uy*vy-Vy*uy)/det,d=(Vy*ux-Uy*vx)/det;
  const e=d0[0]-a*s0[0]-c*s0[1],f=d0[1]-b*s0[0]-d*s0[1];
  g.save();g.beginPath();g.moveTo(d0[0],d0[1]);g.lineTo(d1[0],d1[1]);g.lineTo(d2[0],d2[1]);g.closePath();g.clip();
  g.transform(a,b,c,d,e,f);g.drawImage(img,0,0);g.restore();
}
function quad(g,ti,p00,p10,p11,p01,sh){
  const r=uvRect(ti),s00=[r.x,r.y],s10=[r.x+TP,r.y],s11=[r.x+TP,r.y+TP],s01=[r.x,r.y+TP];
  texTri(g,atlas,s00,s10,s11,p00,p10,p11);texTri(g,atlas,s00,s11,s01,p00,p11,p01);
  if(sh>0){g.save();g.beginPath();g.moveTo(p00[0],p00[1]);g.lineTo(p10[0],p10[1]);g.lineTo(p11[0],p11[1]);g.lineTo(p01[0],p01[1]);g.closePath();g.fillStyle=`rgba(0,0,10,${sh})`;g.fill();g.restore()}
}
export function iconFor(id){
  if(cache.has(id))return cache.get(id);
  const c=document.createElement('canvas');c.width=c.height=48;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  if(!isBlockItem(id)||FLORA[id]||id===B.GLASS){
    const src=isBlockItem(id)?tiles[blockTile(id,0)]:itemSprite(id);
    if(src)g.drawImage(src,3,3,42,42);
  }else{
    const Tp=[24,3],R=[45,13.5],Bt=[24,24],L=[3,13.5],L2=[3,34.5],B2=[24,45],R2=[45,34.5];
    const front={front:true,lit:false};
    quad(g,blockTile(id,2,front),L,Tp,R,Bt,0);
    quad(g,blockTile(id,5,front),L,Bt,B2,L2,.28);
    quad(g,blockTile(id,1,front),Bt,R,R2,B2,.45);
  }
  const url=c.toDataURL();cache.set(id,url);return url;
}
export function flatTileIcon(ti,sz=20){
  const c=document.createElement('canvas');c.width=c.height=sz;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  if(tiles[ti])g.drawImage(tiles[ti],0,0,sz,sz);return c.toDataURL();
}
export function clearIconCache(){cache.clear()}
export function itemTooltip(id){
  const d=itemDef(id);if(!d)return{name:'—',desc:''};
  const lines=[];
  if(d.tool){lines.push(`Инструмент: <b>${d.tool.ru}</b>`);lines.push(`Скорость: <b>×${d.tool.speed}</b>`);lines.push(`Прочность: <b>${d.tool.durability}</b>`)}
  else if(d.block)lines.push('Блок — ставится ПКМ');
  else lines.push('Материал для крафта');
  return{name:d.name,desc:lines.join('<br>')};
}
function heartURL(kind){
  const P=['.XX.XX.','XXXXXXX','XXXXXXX','.XXXXX.','..XXX..','...X...'];
  const c=document.createElement('canvas');c.width=23;c.height=20;const g=c.getContext('2d');
  const draw=(col,off,half)=>{for(let y=0;y<6;y++)for(let x=0;x<7;x++){if(P[y][x]!=='X')continue;if(half&&x>3)continue;g.fillStyle=col;g.fillRect(x*3+off,y*3+off,3,3)}};
  draw('#000',2,false);
  if(kind==='empty'){draw('#3d3d3d',0,false);g.fillStyle='#565656';g.fillRect(3,3,3,3)}
  else if(kind==='half'){draw('#3d3d3d',0,false);draw('#e83b3b',0,true);g.fillStyle='#ff8a8a';g.fillRect(3,3,3,3)}
  else{draw('#e83b3b',0,false);g.fillStyle='#ff8a8a';g.fillRect(3,3,3,3);g.fillRect(12,3,3,3)}
  return c.toDataURL();
}
export const HEART={full:heartURL('full'),half:heartURL('half'),empty:heartURL('empty')};
