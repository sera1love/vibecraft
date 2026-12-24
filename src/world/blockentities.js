import {key3} from '../core/utils.js';
import {COOK_TIME} from '../core/constants.js';
import {B} from '../data/blocks.js';
import {smeltResult,burnSeconds,fuelItems} from '../data/recipes.js';
import {maxStack} from '../data/items.js';
import {bus} from '../core/bus.js';
const map=new Map();
let worldRef=null;
export function initBlockEntities(world){worldRef=world}
export function getBE(x,y,z){return map.get(key3(x,y,z))||null}
export function createBE(x,y,z,type,dir=0){
  let be;
  if(type==='chest')be={type,x,y,z,dir,slots:Array(27).fill(null)};
  else if(type==='furnace')be={type,x,y,z,dir,slots:[null,null,null],burn:0,burnMax:0,cook:0};
  else be={type,x,y,z,dir,slots:[]};
  map.set(key3(x,y,z),be);return be;
}
export function removeBE(x,y,z){const be=map.get(key3(x,y,z));map.delete(key3(x,y,z));return be}
export function allBE(){return [...map.values()]}
export function clearBE(){map.clear()}
export function serializeBE(){return allBE().map(b=>({...b,slots:(b.slots||[]).map(s=>s?{...s}:null)}))}
export function loadBE(list){clearBE();(list||[]).forEach(b=>{if(!b.slots)b.slots=[];map.set(key3(b.x,b.y,b.z),b)})}
export function slotAccepts(be,i,stack){
  if(!be||be.type!=='furnace')return true;
  if(i===0)return !!smeltResult(stack.id);
  if(i===1)return fuelItems(stack.id)>0;
  return false;
}
function trySmelt(be){
  const inp=be.slots[0],out=be.slots[2];
  if(!inp)return null;
  const res=smeltResult(inp.id);if(!res)return null;
  if(out&&(out.id!==res.id||out.n>=maxStack(out.id)))return null;
  return res;
}
export function tickBlockEntities(dt){
  let changed=false;
  for(const be of map.values()){
    if(be.type!=='furnace')continue;
    const res=trySmelt(be),wasLit=be.burn>0;
    if(be.burn>0)be.burn=Math.max(0,be.burn-dt);
    if(res){
      if(be.burn<=0){
        const fuel=be.slots[1];
        if(fuel&&fuelItems(fuel.id)>0){
          be.burnMax=be.burn=burnSeconds(fuel.id);
          fuel.n--;if(fuel.n<=0)be.slots[1]=null;
          changed=true;
        }
      }
      if(be.burn>0){
        be.cook+=dt;
        if(be.cook>=COOK_TIME){
          be.cook=0;
          const out=be.slots[2];
          if(out)out.n+=res.n;else be.slots[2]={id:res.id,n:res.n};
          be.slots[0].n--;if(be.slots[0].n<=0)be.slots[0]=null;
          changed=true;bus.emit('smelt',res.id);
        }
      }
    }else be.cook=Math.max(0,be.cook-dt*2);
    const lit=be.burn>0;
    if(lit!==wasLit&&worldRef){worldRef.remeshAt(be.x,be.y,be.z);changed=true}
    if(lit)changed=true;
  }
  if(changed)bus.emit('be:tick');
}
export function beProgress(be){return be&&be.type==='furnace'?Math.min(1,be.cook/COOK_TIME):0}
export function beFuel(be){return be&&be.burnMax>0?Math.max(0,be.burn/be.burnMax):0}
export function blockEntityFor(id){return id===B.CHEST?'chest':id===B.FURNACE?'furnace':id===B.CRAFT?'craft':null}
