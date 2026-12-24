import * as THREE from 'three';
import {mulberry32,clamp} from '../core/utils.js';
import {B} from '../data/blocks.js';
export const T={GRASS_TOP:0,GRASS_SIDE:1,DIRT:2,STONE:3,COBBLE:4,SAND:5,LOG_S:6,LOG_T:7,PLANK:8,LEAF:9,GLASS:10,
  BRICK:11,WATER:12,BEDROCK:13,GLOW:14,COAL:15,IRON:16,DIAMOND:17,SNOW_T:18,SNOW_S:19,POPPY:20,DANDELION:21,
  TALLGRASS:22,ARM:23,CRAFT_T:24,CRAFT_S:25,CRAFT_F:26,FUR_S:27,FUR_F:28,FUR_T:29,CHEST_S:30,CHEST_F:31,
  CHEST_T:32,STONE_BRICK:33,FUR_ON:34};
export const TILE_NAMES=['Трава верх','Трава бок','Земля','Камень','Булыжник','Песок','Бревно бок','Бревно торец','Доски','Листва','Стекло','Кирпичи','Вода','Бедрок','Светокамень','Уголь','Железо','Алмазы','Снег','Снежный бок','Мак','Одуванчик','Высокая трава','Рука','Верстак верх','Верстак бок','Верстак лицо','Печь бок','Печь лицо','Печь верх','Сундук бок','Сундук лицо','Сундук верх','Кам. кирпичи','Печь (горит)'];
const COLS=16,ROWS=3;
export let TP=16;
export const tiles=[];
export const atlas=document.createElement('canvas');
export let atlasTex=null;
export const tileAvg={};
let tileSeed=1234;
function tc(fn){const c=document.createElement('canvas');c.width=c.height=TP;const g=c.getContext('2d');g.save();g.scale(TP/16,TP/16);fn(g,mulberry32(tileSeed++));g.restore();return c}
function nf(g,r,h,s,l,v){for(let y=0;y<16;y++)for(let x=0;x<16;x++){g.fillStyle=`hsl(${h+(r()-.5)*8},${s}%,${clamp(l+(r()-.5)*v,0,100)}%)`;g.fillRect(x,y,1,1)}}
function sp(g,r,n,h,s,l,z=1){for(let i=0;i<n;i++){g.fillStyle=`hsl(${h},${s}%,${l+(r()-.5)*10}%)`;g.fillRect((r()*16)|0,(r()*16)|0,z,z)}}
function planks(g,r){nf(g,r,32,44,52,8);for(let y=3;y<16;y+=4){g.fillStyle='hsl(30,45%,30%)';g.fillRect(0,y,16,1)}g.fillStyle='hsl(30,45%,34%)';g.fillRect(4,0,1,3);g.fillRect(11,4,1,3);g.fillRect(2,8,1,3);g.fillRect(13,12,1,3)}
export function genProcedural(){
  TP=16;tileSeed=1234;tiles.length=0;
  tiles[T.GRASS_TOP]=tc((g,r)=>{nf(g,r,96,48,44,14);sp(g,r,14,96,55,56)});
  tiles[T.DIRT]=tc((g,r)=>{nf(g,r,25,42,36,14);sp(g,r,10,25,40,26);sp(g,r,6,28,35,50)});
  tiles[T.GRASS_SIDE]=tc((g,r)=>{nf(g,r,25,42,36,14);for(let x=0;x<16;x++){const d=2+((r()*3)|0);for(let y=0;y<d;y++){g.fillStyle=`hsl(${96+(r()-.5)*8},48%,${40+(r()-.5)*12}%)`;g.fillRect(x,y,1,1)}}});
  tiles[T.STONE]=tc((g,r)=>{nf(g,r,220,4,52,12);for(let i=0;i<7;i++){g.fillStyle=`hsl(220,4%,${44+(r()-.5)*8}%)`;g.fillRect((r()*14)|0,(r()*14)|0,2,2)}});
  tiles[T.COBBLE]=tc((g,r)=>{nf(g,r,220,4,40,10);for(let i=0;i<6;i++){const x=(r()*12)|0,y=(r()*12)|0,w=3+((r()*3)|0),h=3+((r()*3)|0);g.fillStyle='hsl(220,4%,30%)';g.fillRect(x,y,w,h);g.fillStyle=`hsl(220,4%,${54+(r()-.5)*12}%)`;g.fillRect(x+1,y+1,w-1,h-1)}});
  tiles[T.SAND]=tc((g,r)=>{nf(g,r,48,52,74,10);sp(g,r,10,46,50,64)});
  tiles[T.LOG_S]=tc((g,r)=>{for(let x=0;x<16;x++){const d=x%4<2;for(let y=0;y<16;y++){g.fillStyle=`hsl(28,42%,${(d?26:33)+(r()-.5)*8}%)`;g.fillRect(x,y,1,1)}}});
  tiles[T.LOG_T]=tc((g,r)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5))|0;g.fillStyle=`hsl(30,40%,${d%2?30:42+(r()-.5)*6}%)`;g.fillRect(x,y,1,1)}});
  tiles[T.PLANK]=tc(planks);
  tiles[T.LEAF]=tc((g,r)=>{nf(g,r,110,46,30,20);for(let i=0;i<42;i++)g.clearRect((r()*16)|0,(r()*16)|0,1,1)});
  tiles[T.GLASS]=tc(g=>{g.clearRect(0,0,16,16);g.fillStyle='rgba(215,232,240,1)';g.fillRect(0,0,16,1);g.fillRect(0,15,16,1);g.fillRect(0,0,1,16);g.fillRect(15,0,1,16);g.fillStyle='rgba(255,255,255,.9)';g.fillRect(3,3,1,3);g.fillRect(4,2,2,1);g.fillRect(11,9,1,3)});
  tiles[T.BRICK]=tc((g,r)=>{nf(g,r,20,8,68,6);for(let row=0;row<4;row++){const y=row*4,off=row%2?4:0;for(let bx=-1;bx<3;bx++){g.fillStyle=`hsl(8,52%,${40+(r()-.5)*8}%)`;g.fillRect(bx*8+off+1,y+1,7,3)}}});
  tiles[T.WATER]=tc((g,r)=>{nf(g,r,212,64,50,10);for(let i=0;i<8;i++){g.fillStyle='hsl(210,70%,62%)';g.fillRect((r()*13)|0,(r()*16)|0,3,1)}});
  tiles[T.BEDROCK]=tc((g,r)=>nf(g,r,220,3,24,30));
  tiles[T.GLOW]=tc((g,r)=>{nf(g,r,44,88,58,14);for(let i=0;i<8;i++){g.fillStyle=`hsl(${40+r()*15},95%,${70+r()*12}%)`;g.fillRect((r()*13)|0,(r()*13)|0,2,2)}sp(g,r,6,32,90,46)});
  const ore=col=>tc((g,r)=>{nf(g,r,220,4,52,12);for(let i=0;i<5;i++){const x=1+((r()*12)|0),y=1+((r()*12)|0);g.fillStyle='hsl(220,4%,36%)';g.fillRect(x,y,3,3);g.fillStyle=col;g.fillRect(x,y,2,2);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x,y,1,1)}});
  tiles[T.COAL]=ore('#2b2b30');tiles[T.IRON]=ore('#d8af93');tiles[T.DIAMOND]=ore('#4aedd9');
  tiles[T.SNOW_T]=tc((g,r)=>nf(g,r,205,14,92,6));
  tiles[T.SNOW_S]=tc((g,r)=>{nf(g,r,25,42,36,14);for(let x=0;x<16;x++){const d=2+((r()*3)|0);for(let y=0;y<d;y++){g.fillStyle=`hsl(205,14%,${90+(r()-.5)*6}%)`;g.fillRect(x,y,1,1)}}});
  tiles[T.POPPY]=tc(g=>{g.clearRect(0,0,16,16);g.fillStyle='hsl(110,45%,34%)';g.fillRect(7,8,1,8);g.fillRect(8,11,2,1);g.fillStyle='hsl(0,75%,48%)';g.fillRect(5,3,5,4);g.fillRect(6,2,3,6);g.fillStyle='hsl(48,90%,55%)';g.fillRect(7,4,1,1)});
  tiles[T.DANDELION]=tc(g=>{g.clearRect(0,0,16,16);g.fillStyle='hsl(110,45%,34%)';g.fillRect(7,8,1,8);g.fillRect(6,12,1,1);g.fillStyle='hsl(48,95%,55%)';g.fillRect(5,3,5,4);g.fillRect(6,2,3,6);g.fillStyle='hsl(40,95%,45%)';g.fillRect(7,4,1,1)});
  tiles[T.TALLGRASS]=tc((g,r)=>{g.clearRect(0,0,16,16);for(const bx of[3,6,8,11,13]){const top=4+((r()*5)|0);for(let y=15;y>=top;y--){const x=bx+(r()<.3?(r()<.5?1:-1):0);g.fillStyle=`hsl(${100+(r()-.5)*14},46%,${36+(r()-.5)*14}%)`;g.fillRect(clamp(x,0,15),y,1,1)}}});
  tiles[T.ARM]=tc((g,r)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){g.fillStyle=y<7?`hsl(180,55%,${42+(r()-.5)*8}%)`:`hsl(28,42%,${68+(r()-.5)*8}%)`;g.fillRect(x,y,1,1)}});
  tiles[T.CRAFT_T]=tc((g,r)=>{planks(g,r);g.fillStyle='hsl(30,40%,28%)';g.fillRect(0,0,16,2);g.fillRect(0,0,2,16);g.fillRect(14,0,2,16);g.fillRect(0,14,16,2);g.fillStyle='hsl(30,35%,40%)';for(let i=3;i<13;i+=3){g.fillRect(i,3,1,10);g.fillRect(3,i,10,1)}});
  tiles[T.CRAFT_S]=tc((g,r)=>{planks(g,r);g.fillStyle='hsl(30,45%,26%)';g.fillRect(0,0,16,3);g.fillStyle='hsl(28,30%,44%)';g.fillRect(2,6,5,5);g.fillRect(9,7,5,4)});
  tiles[T.CRAFT_F]=tc((g,r)=>{planks(g,r);g.fillStyle='hsl(30,45%,26%)';g.fillRect(0,0,16,3);g.fillStyle='hsl(220,6%,55%)';g.fillRect(3,5,4,2);g.fillRect(9,5,4,2);g.fillStyle='hsl(28,40%,34%)';g.fillRect(4,7,2,6);g.fillRect(10,7,2,6)});
  const stoneBase=(g,r)=>nf(g,r,220,4,46,10);
  tiles[T.FUR_S]=tc((g,r)=>{stoneBase(g,r);g.fillStyle='hsl(220,4%,34%)';g.fillRect(0,0,16,2);g.fillRect(0,14,16,2)});
  tiles[T.FUR_T]=tc((g,r)=>{stoneBase(g,r);g.fillStyle='hsl(220,4%,36%)';g.fillRect(2,2,12,12)});
  tiles[T.FUR_F]=tc((g,r)=>{stoneBase(g,r);g.fillStyle='hsl(220,4%,30%)';g.fillRect(3,5,10,8);g.fillStyle='hsl(220,4%,18%)';g.fillRect(4,6,8,6);g.fillStyle='hsl(220,4%,52%)';g.fillRect(3,3,10,1)});
  tiles[T.FUR_ON]=tc((g,r)=>{stoneBase(g,r);g.fillStyle='hsl(220,4%,30%)';g.fillRect(3,5,10,8);g.fillStyle='hsl(24,90%,45%)';g.fillRect(4,6,8,6);g.fillStyle='hsl(45,95%,62%)';g.fillRect(5,9,6,3);g.fillStyle='hsl(50,100%,78%)';g.fillRect(6,10,4,2);g.fillStyle='hsl(220,4%,52%)';g.fillRect(3,3,10,1)});
  tiles[T.CHEST_S]=tc((g,r)=>{nf(g,r,30,45,40,8);g.fillStyle='hsl(30,45%,24%)';g.fillRect(0,0,16,1);g.fillRect(0,15,16,1);g.fillRect(0,0,1,16);g.fillRect(15,0,1,16);g.fillRect(0,5,16,1)});
  tiles[T.CHEST_T]=tc((g,r)=>{nf(g,r,30,45,44,8);g.fillStyle='hsl(30,45%,26%)';g.fillRect(0,0,16,1);g.fillRect(0,15,16,1);g.fillRect(0,0,1,16);g.fillRect(15,0,1,16)});
  tiles[T.CHEST_F]=tc((g,r)=>{nf(g,r,30,45,40,8);g.fillStyle='hsl(30,45%,24%)';g.fillRect(0,0,16,1);g.fillRect(0,15,16,1);g.fillRect(0,0,1,16);g.fillRect(15,0,1,16);g.fillRect(0,5,16,1);g.fillStyle='hsl(220,6%,62%)';g.fillRect(7,4,2,4);g.fillStyle='hsl(45,60%,55%)';g.fillRect(7,6,2,2)});
  tiles[T.STONE_BRICK]=tc((g,r)=>{nf(g,r,220,4,50,8);g.fillStyle='hsl(220,4%,34%)';g.fillRect(0,7,16,1);g.fillRect(0,15,16,1);g.fillRect(7,0,1,7);g.fillRect(3,8,1,8);g.fillRect(12,8,1,8)});
}
export function rebuildAtlas(){
  atlas.width=COLS*TP;atlas.height=ROWS*TP;
  const g=atlas.getContext('2d');g.imageSmoothingEnabled=false;g.clearRect(0,0,atlas.width,atlas.height);
  tiles.forEach((t,i)=>{if(t)g.drawImage(t,(i%COLS)*TP,((i/COLS)|0)*TP,TP,TP)});
  for(let i=0;i<tiles.length;i++){
    const t=tiles[i];if(!t){tileAvg[i]=[.5,.5,.5];continue}
    const d=t.getContext('2d').getImageData(TP/4|0,TP/4|0,Math.max(1,TP/2|0),Math.max(1,TP/2|0)).data;
    let r=0,gc=0,b=0,n=0;for(let p=0;p<d.length;p+=4){if(d[p+3]>128){r+=d[p];gc+=d[p+1];b+=d[p+2];n++}}
    n=n||1;tileAvg[i]=[r/n/255,gc/n/255,b/n/255];
  }
  if(atlasTex){atlasTex.image=atlas;atlasTex.needsUpdate=true}
}
export function initAtlasTexture(){
  rebuildAtlas();
  atlasTex=new THREE.CanvasTexture(atlas);
  atlasTex.magFilter=THREE.NearestFilter;atlasTex.minFilter=THREE.NearestFilter;
  atlasTex.generateMipmaps=false;atlasTex.colorSpace=THREE.SRGBColorSpace;
  return atlasTex;
}
export function uvRect(ti){return{x:(ti%COLS)*TP,y:((ti/COLS)|0)*TP}}
export function uvPush(arr,ti,cu,cv){
  const r=uvRect(ti),pad=TP/40;
  arr.push((r.x+pad+cu*(TP-2*pad))/atlas.width,1-(r.y+pad+(1-cv)*(TP-2*pad))/atlas.height);
}
export function blockTile(id,face,ctx){
  switch(id){
    case B.GRASS:return face===2?T.GRASS_TOP:face===3?T.DIRT:T.GRASS_SIDE;
    case B.SNOW:return face===2?T.SNOW_T:face===3?T.DIRT:T.SNOW_S;
    case B.LOG:return face===2||face===3?T.LOG_T:T.LOG_S;
    case B.DIRT:return T.DIRT;case B.STONE:return T.STONE;case B.COBBLE:return T.COBBLE;
    case B.SAND:return T.SAND;case B.PLANK:return T.PLANK;case B.LEAF:return T.LEAF;
    case B.GLASS:return T.GLASS;case B.BRICK:return T.BRICK;case B.WATER:return T.WATER;
    case B.BEDROCK:return T.BEDROCK;case B.GLOW:return T.GLOW;case B.COAL_ORE:return T.COAL;
    case B.IRON_ORE:return T.IRON;case B.DIAMOND_ORE:return T.DIAMOND;
    case B.POPPY:return T.POPPY;case B.DANDELION:return T.DANDELION;case B.TALLGRASS:return T.TALLGRASS;
    case B.STONE_BRICK:return T.STONE_BRICK;
    case B.CRAFT:return face===2?T.CRAFT_T:face===3?T.PLANK:(ctx&&ctx.front?T.CRAFT_F:T.CRAFT_S);
    case B.FURNACE:return face===2||face===3?T.FUR_T:(ctx&&ctx.front?(ctx.lit?T.FUR_ON:T.FUR_F):T.FUR_S);
    case B.CHEST:return face===2?T.CHEST_T:face===3?T.PLANK:(ctx&&ctx.front?T.CHEST_F:T.CHEST_S);
  }
  return T.STONE;
}
export const crackCanvases=(()=>{
  const out=[];
  for(let s=0;s<10;s++){const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');const r=mulberry32(777+s);
    g.strokeStyle='rgba(8,8,8,.85)';g.lineWidth=1;
    for(let i=0;i<(s+1)*2;i++){let x=4+r()*8,y=4+r()*8;g.beginPath();g.moveTo(x,y);for(let k=0;k<3;k++){x+=(r()-.5)*7;y+=(r()-.5)*7;g.lineTo(x,y)}g.stroke()}
    out.push(c)}
  return out;
})();
/* --- item sprites --- */
const spriteCache=new Map();
function spriteCanvas(draw){const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');draw(g);return c}
function px(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function handle(g){for(let i=0;i<8;i++)px(g,3+i,13-i,2,2,i%2?'#7a5230':'#8d6039')}
export function itemSprite(id){
  if(spriteCache.has(id))return spriteCache.get(id);
  let c;
  if(id===100)c=spriteCanvas(g=>{for(let i=0;i<9;i++)px(g,4+i,12-i,2,2,i%2?'#7a5230':'#96683d')});
  else if(id===101)c=spriteCanvas(g=>{px(g,4,5,8,7,'#26262b');px(g,3,7,10,4,'#1c1c20');px(g,5,4,6,2,'#33333a');px(g,5,6,2,2,'#4a4a52');px(g,9,9,2,2,'#101014')});
  else if(id===102)c=spriteCanvas(g=>{px(g,3,7,10,5,'#d8d8d8');px(g,4,6,8,1,'#f2f2f2');px(g,3,12,10,1,'#9a9a9a');px(g,5,8,3,2,'#ffffff')});
  else if(id===103)c=spriteCanvas(g=>{px(g,6,3,4,2,'#9ff5ea');px(g,4,5,8,4,'#4aedd9');px(g,5,9,6,3,'#2fc7b6');px(g,7,12,2,1,'#1f9c90');px(g,6,5,2,2,'#d9fffa')});
  else{
    const t=toolTierColor(id),type=toolType(id);
    c=spriteCanvas(g=>{
      handle(g);
      if(type==='pickaxe'){px(g,3,3,10,2,t);px(g,2,4,3,2,t);px(g,11,4,3,2,t);px(g,5,2,6,1,shade(t,1.25));px(g,7,5,2,2,shade(t,.7))}
      else if(type==='axe'){px(g,7,2,6,5,t);px(g,6,3,2,4,shade(t,.8));px(g,8,1,4,1,shade(t,1.25));px(g,10,7,3,1,shade(t,.7))}
      else if(type==='shovel'){px(g,7,2,5,6,t);px(g,8,1,3,1,shade(t,1.25));px(g,7,7,5,1,shade(t,.7))}
      else{for(let i=0;i<8;i++)px(g,6+i,8-i,2,2,t);px(g,5,9,4,2,'#6b5a3f');px(g,4,10,2,2,'#8d6039');px(g,12,2,2,2,shade(t,1.3))}
    });
  }
  spriteCache.set(id,c);return c;
}
function toolType(id){if(id>=110&&id<=113)return'pickaxe';if(id>=114&&id<=117)return'axe';if(id>=118&&id<=121)return'shovel';return'sword'}
function toolTierColor(id){const i=id%4;return['#a9793f','#9a9a9a','#e2e2e2','#4aedd9'][i]}
function shade(hex,f){const n=parseInt(hex.slice(1),16);const r=clamp(((n>>16)&255)*f,0,255)|0,g=clamp(((n>>8)&255)*f,0,255)|0,b=clamp((n&255)*f,0,255)|0;return`rgb(${r},${g},${b})`}
export function clearSpriteCache(){spriteCache.clear()}
export function setTP(v){TP=v}
