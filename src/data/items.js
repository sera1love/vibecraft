import {BLOCKS,isBlock,blockName} from './blocks.js';
export const I={STICK:100,COAL:101,IRON_INGOT:102,DIAMOND:103,
  WOOD_PICK:110,STONE_PICK:111,IRON_PICK:112,DIAMOND_PICK:113,
  WOOD_AXE:114,STONE_AXE:115,IRON_AXE:116,DIAMOND_AXE:117,
  WOOD_SHOVEL:118,STONE_SHOVEL:119,IRON_SHOVEL:120,DIAMOND_SHOVEL:121,
  WOOD_SWORD:122,STONE_SWORD:123,IRON_SWORD:124,DIAMOND_SWORD:125};
export const TIERS=[
  {key:'wood',name:'Деревянный',color:'#a9793f',speed:2,dur:60,tier:1},
  {key:'stone',name:'Каменный',color:'#9a9a9a',speed:4,dur:132,tier:2},
  {key:'iron',name:'Железный',color:'#e2e2e2',speed:6,dur:251,tier:3},
  {key:'diamond',name:'Алмазный',color:'#4aedd9',speed:8,dur:1562,tier:4}];
export const ITEMS=new Map();
for(const b of BLOCKS){if(b&&b.id)ITEMS.set(b.id,{id:b.id,name:b.name,stack:64,block:b.id})}
function item(id,name,o={}){ITEMS.set(id,Object.assign({id,name,stack:64},o))}
item(I.STICK,'Палка');item(I.COAL,'Уголь');item(I.IRON_INGOT,'Железный слиток');item(I.DIAMOND,'Алмаз');
const TOOL_TYPES=[['pickaxe','кирка',110],['axe','топор',114],['shovel','лопата',118],['sword','меч',122]];
TOOL_TYPES.forEach(([type,ru,base])=>TIERS.forEach((t,i)=>{
  item(base+i,t.name+' '+ru,{stack:1,tool:{type,tier:t.tier,speed:t.speed,durability:t.dur,color:t.color,ru}});
}));
export const itemDef=id=>ITEMS.get(id)||null;
export const itemName=id=>ITEMS.get(id)?.name||blockName(id)||'—';
export const maxStack=id=>ITEMS.get(id)?.stack||64;
export const isTool=id=>!!ITEMS.get(id)?.tool;
export const toolOf=id=>ITEMS.get(id)?.tool||null;
export const isBlockItem=id=>isBlock(id)&&ITEMS.has(id);
export const CATALOG=[...ITEMS.keys()].sort((a,b)=>a-b);
export function makeStack(id,n=1){const d=itemDef(id);if(!d)return null;const s={id,n:Math.min(n,d.stack)};if(d.tool)s.dur=d.tool.durability;return s}
export function cloneStack(s){return s?{...s}:null}
export function sameStack(a,b){return a&&b&&a.id===b.id&&!itemDef(a.id)?.tool}
