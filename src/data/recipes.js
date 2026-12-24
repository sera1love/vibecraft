import {B} from './blocks.js';
import {I} from './items.js';
import {COOK_TIME} from '../core/constants.js';
export const RECIPES=[];
function shaped(name,pattern,key,out,grid=3){
  const p=pattern.map(r=>[...r].map(ch=>ch===' '?0:key[ch]));
  RECIPES.push({id:name,name,kind:'shaped',pattern:p,w:p[0].length,h:p.length,grid,out,
    needs:countNeeds(p)});
}
function shapeless(name,ids,out,grid=2){
  const needs={};ids.forEach(i=>needs[i]=(needs[i]||0)+1);
  RECIPES.push({id:name,name,kind:'shapeless',ids,grid,out,needs});
}
function countNeeds(p){const n={};p.forEach(r=>r.forEach(id=>{if(id)n[id]=(n[id]||0)+1}));return n}
shapeless('Доски',[B.LOG],{id:B.PLANK,n:4},2);
shaped('Палки',['P','P'],{P:B.PLANK},{id:I.STICK,n:4},2);
shaped('Верстак',['PP','PP'],{P:B.PLANK},{id:B.CRAFT,n:1},2);
shaped('Каменные кирпичи',['SS','SS'],{S:B.STONE},{id:B.STONE_BRICK,n:4},2);
shaped('Сундук',['PPP','P P','PPP'],{P:B.PLANK},{id:B.CHEST,n:1},3);
shaped('Печь',['CCC','C C','CCC'],{C:B.COBBLE},{id:B.FURNACE,n:1},3);
shaped('Светокамень',[' C ','CSC',' C '],{C:I.COAL,S:B.SAND},{id:B.GLOW,n:2},3);
const MATS=[[B.PLANK,0],[B.COBBLE,1],[I.IRON_INGOT,2],[I.DIAMOND,3]];
const SHAPES=[['pickaxe',['MMM',' S ',' S '],110],['axe',['MM','MS',' S'],114],['shovel',['M','S','S'],118],['sword',['M','M','S'],122]];
MATS.forEach(([mat,ti])=>SHAPES.forEach(([type,pat,base])=>{
  shaped(type+'_'+ti,pat,{M:mat,S:I.STICK},{id:base+ti,n:1},3);
}));
export const SMELTING=new Map([
  [B.SAND,{id:B.GLASS,n:1}],[B.COBBLE,{id:B.STONE,n:1}],
  [B.IRON_ORE,{id:I.IRON_INGOT,n:1}],[B.LOG,{id:I.COAL,n:1}]
]);
export const FUELS=new Map([
  [I.COAL,8],[B.PLANK,1.5],[B.LOG,1.5],[I.STICK,.5],[B.CRAFT,1.5],[B.CHEST,1.5]
]);
export const smeltResult=id=>SMELTING.get(id)||null;
export const fuelItems=id=>FUELS.get(id)||0;
export const burnSeconds=id=>fuelItems(id)*COOK_TIME;
function trim(slots,size){
  let r0=size,r1=-1,c0=size,c1=-1;
  for(let r=0;r<size;r++)for(let c=0;c<size;c++){const s=slots[r*size+c];if(s&&s.n>0){r0=Math.min(r0,r);r1=Math.max(r1,r);c0=Math.min(c0,c);c1=Math.max(c1,c)}}
  if(r1<0)return null;
  const out=[];for(let r=r0;r<=r1;r++){const row=[];for(let c=c0;c<=c1;c++){const s=slots[r*size+c];row.push(s&&s.n>0?s.id:0)}out.push(row)}
  return out;
}
function eqPattern(a,b,mirror){
  if(a.length!==b.length||a[0].length!==b[0].length)return false;
  for(let r=0;r<a.length;r++)for(let c=0;c<a[r].length;c++){
    const v=b[r][mirror?b[r].length-1-c:c];if(a[r][c]!==v)return false}
  return true;
}
export function matchRecipe(slots,size){
  const g=trim(slots,size);if(!g)return null;
  const flat=slots.filter(s=>s&&s.n>0).map(s=>s.id).sort((a,b)=>a-b);
  for(const r of RECIPES){
    if(r.grid>size)continue;
    if(r.kind==='shaped'){if(eqPattern(g,r.pattern,false)||eqPattern(g,r.pattern,true))return r}
    else{const need=[...r.ids].sort((a,b)=>a-b);
      if(need.length===flat.length&&need.every((v,i)=>v===flat[i]))return r}
  }
  return null;
}
export function recipeLabel(r){return r.out.n>1?`${r.out.n}× `:''}
export function canAfford(r,countOf){for(const id in r.needs)if(countOf(+id)<r.needs[id])return false;return true}
