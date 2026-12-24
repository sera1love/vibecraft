import {matchRecipe} from '../data/recipes.js';
import {makeStack,maxStack,itemDef} from '../data/items.js';
import {inv,addTo,changed,countOf,consume} from './inventory.js';
import {bus} from '../core/bus.js';
export const craft={size:2,slots:Array(4).fill(null)};
export function setCraftSize(n){craft.size=n;craft.slots=Array(n*n).fill(null)}
export function currentRecipe(){return matchRecipe(craft.slots,craft.size)}
export function resultStack(){const r=currentRecipe();return r?makeStack(r.out.id,r.out.n):null}
export function consumeOnce(){
  for(let i=0;i<craft.slots.length;i++){
    const s=craft.slots[i];if(s){s.n--;if(s.n<=0)craft.slots[i]=null}
  }
  changed();
}
export function takeResult(toCursor){
  const r=currentRecipe();if(!r)return false;
  const out=makeStack(r.out.id,r.out.n);
  if(toCursor){
    const c=inv.cursor;
    if(c&&(c.id!==out.id||c.n+out.n>maxStack(c.id)))return false;
    if(c)c.n+=out.n;else inv.cursor=out;
    consumeOnce();bus.emit('crafted',r.out.id,r.out.n);return true;
  }
  const left=addTo(inv.hotbar,out);
  if(left>0)addTo(inv.main,{...out,n:left});
  consumeOnce();bus.emit('crafted',r.out.id,r.out.n);return true;
}
export function craftAll(){
  let guard=0,made=0;
  while(currentRecipe()&&guard++<512){
    const r=currentRecipe(),out=makeStack(r.out.id,r.out.n);
    const left=addTo(inv.hotbar,out);
    const rest=left>0?addTo(inv.main,{...out,n:left}):0;
    if(rest>0)break;
    consumeOnce();made+=r.out.n;
  }
  if(made)bus.emit('crafted',currentRecipe()?.out.id||0,made);
  return made;
}
export function returnCraftItems(){
  for(let i=0;i<craft.slots.length;i++){
    const s=craft.slots[i];if(!s)continue;
    const left=addTo(inv.hotbar,s);
    if(left>0)addTo(inv.main,{...s,n:left});
    craft.slots[i]=null;
  }
  changed();
}
export function canFill(r){
  if(r.grid>craft.size)return false;
  for(const id in r.needs)if(countOf(+id)<r.needs[id])return false;
  return true;
}
export function fillRecipe(r){
  if(r.grid>craft.size)return{ok:false,reason:'Нужен верстак 3×3'};
  returnCraftItems();
  for(const id in r.needs)if(countOf(+id)<r.needs[id])return{ok:false,reason:'Не хватает материалов'};
  const place=(idx,id)=>{consume(+id,1);craft.slots[idx]={id:+id,n:1}};
  if(r.kind==='shaped'){
    for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++){const id=r.pattern[y][x];if(id)place(y*craft.size+x,id)}
  }else{
    let i=0;for(const id of r.ids){place(i++,id)}
  }
  changed();return{ok:true};
}
