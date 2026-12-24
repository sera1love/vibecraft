import {makeStack,cloneStack,maxStack,itemDef,sameStack,itemName} from '../data/items.js';
import {bus} from '../core/bus.js';
export const inv={hotbar:Array(9).fill(null),main:Array(27).fill(null),cursor:null,selected:0};
export function changed(){bus.emit('inv:changed')}
export function selected(){return inv.hotbar[inv.selected]}
export function setSelected(i){inv.selected=i;changed()}
export function countOf(id){
  let n=0;for(const s of inv.hotbar)if(s&&s.id===id)n+=s.n;
  for(const s of inv.main)if(s&&s.id===id)n+=s.n;return n;
}
export function addTo(list,s){
  if(!s)return 0;let left=s.n;const max=maxStack(s.id);
  if(!itemDef(s.id)?.tool)for(let i=0;i<list.length&&left>0;i++){
    const t=list[i];if(t&&t.id===s.id&&t.n<max){const add=Math.min(max-t.n,left);t.n+=add;left-=add}
  }
  for(let i=0;i<list.length&&left>0;i++){
    if(!list[i]){const add=Math.min(max,left);list[i]={id:s.id,n:add};if(s.dur!==undefined)list[i].dur=s.dur;left-=add}
  }
  return left;
}
export function addItem(s){
  if(bus.mode==='creat'){changed();return 0}
  const left=addTo(inv.hotbar,s);
  const rest=left>0?addTo(inv.main,{...s,n:left}):0;
  changed();return rest;
}
export function makeStackSafe(id,n){return makeStack(id,n)}
export function consume(id,n){
  let need=n;
  for(const list of [inv.hotbar,inv.main])for(let i=0;i<list.length&&need>0;i++){
    const s=list[i];if(s&&s.id===id){const take=Math.min(s.n,need);s.n-=take;need-=take;if(s.n<=0)list[i]=null}
  }
  changed();return need===0;
}
export function consumeSelected(n=1){
  if(bus.mode==='creat')return;
  const s=inv.hotbar[inv.selected];if(!s)return;
  s.n-=n;if(s.n<=0)inv.hotbar[inv.selected]=null;changed();
}
export function damageSelectedTool(amount){
  if(bus.mode==='creat')return;
  const s=inv.hotbar[inv.selected];if(!s||s.dur===undefined)return;
  s.dur-=amount;
  if(s.dur<=0){inv.hotbar[inv.selected]=null;Audio_break();bus.emit('toast','info','💥','Инструмент сломался',itemName(s.id))}
  changed();
}
function Audio_break(){bus.emit('tool-break')}
export function removeId(id,n){return consume(id,n)}
export function clearInv(){inv.hotbar.fill(null);inv.main.fill(null);inv.cursor=null;inv.selected=0;changed()}
export function serialize(){return{hotbar:inv.hotbar.map(cloneStack),main:inv.main.map(cloneStack),selected:inv.selected}}
export function deserialize(d){
  if(!d)return;
  inv.hotbar=(d.hotbar||[]).slice(0,9).map(cloneStack);while(inv.hotbar.length<9)inv.hotbar.push(null);
  inv.main=(d.main||[]).slice(0,27).map(cloneStack);while(inv.main.length<27)inv.main.push(null);
  inv.selected=d.selected||0;inv.cursor=null;changed();
}
export function giveStarter(){
  clearInv();
  addItem(makeStack(6,8));addItem(makeStack(100,8));
}
export function quickMoveBetween(from,to,index){
  const s=from[index];if(!s)return false;
  const left=addTo(to,s);
  if(left<=0)from[index]=null;else s.n=left;
  changed();return left<s.n||left===0;
}
export function slotClick(list,index,button,shift){
  const cur=inv.cursor,slot=list[index];
  if(shift){
    if(!slot)return;
    const target=list===inv.hotbar?inv.main:inv.hotbar;
    let left=addTo(target,slot);
    if(left>0&&target===inv.hotbar)left=addTo(inv.main,{...slot,n:left});
    if(left<=0)list[index]=null;else slot.n=left;
    changed();return;
  }
  if(button===2){
    if(!cur){
      if(!slot)return;
      const half=Math.ceil(slot.n/2);
      inv.cursor={...slot,n:half};slot.n-=half;if(slot.n<=0)list[index]=null;
    }else{
      if(!slot){list[index]={...cur,n:1};cur.n--}
      else if(sameStack(slot,cur)&&slot.n<maxStack(slot.id)){slot.n++;cur.n--}
      else if(slot){list[index]=cur;inv.cursor=slot}
      if(inv.cursor&&inv.cursor.n<=0)inv.cursor=null;
    }
    changed();return;
  }
  if(!cur){
    if(slot){inv.cursor=slot;list[index]=null}
  }else{
    if(!slot){list[index]=cur;inv.cursor=null}
    else if(sameStack(slot,cur)){
      const max=maxStack(slot.id),add=Math.min(max-slot.n,cur.n);
      slot.n+=add;cur.n-=add;if(cur.n<=0)inv.cursor=null;
    }else{list[index]=cur;inv.cursor=slot}
  }
  changed();
}
