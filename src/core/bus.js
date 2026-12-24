const map=new Map();
export const bus={
  on(k,f){if(!map.has(k))map.set(k,new Set());map.get(k).add(f);return()=>bus.off(k,f)},
  off(k,f){const s=map.get(k);if(s)s.delete(f)},
  emit(k,...a){const s=map.get(k);if(s)for(const f of [...s]){try{f(...a)}catch(e){console.error('[bus]',k,e)}}}
};
