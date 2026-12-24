import {store} from './core/storage.js';
import {world,flattenEdits,applyEdits} from './world/world.js';
import {serialize as invSerialize,deserialize as invDeserialize} from './inventory/inventory.js';
import {serializeBE,loadBE} from './world/blockentities.js';
export function saveGame(state){
  if(!state.worldStarted)return;
  store.set('vc_save',{
    v:3,seed:world.seed,mode:state.mode,time:state.time,day:state.day,
    player:state.playerSnapshot(),inv:invSerialize(),be:serializeBE(),
    counters:state.counters,edits:flattenEdits(),spawn:state.spawn
  });
}
export function loadSave(){return store.get('vc_save',null)}
export function applySave(s){
  world.seed=s.seed;
  applyEdits(s.edits);
  loadBE(s.be);
  invDeserialize(s.inv);
}
