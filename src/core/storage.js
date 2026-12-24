export const store={
  get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},
  del(k){try{localStorage.removeItem(k)}catch(e){}}
};
export const PackDB={
  open(){return new Promise((res,rej)=>{const r=indexedDB.open('voxelcraft',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})},
  async tx(k,mode,fn){const db=await this.open();return new Promise((res,rej)=>{const q=fn(db.transaction('kv',mode).objectStore('kv'),k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})},
  get(k){return this.tx(k,'readonly',(s,k)=>s.get(k))},
  set(k,v){return this.tx(k,'readwrite',(s,k)=>s.put(v,k))},
  del(k){return this.tx(k,'readwrite',(s,k)=>s.delete(k))}
};
export function loadScript(src,global){
  if(window[global])return Promise.resolve();
  return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=()=>res();s.onerror=()=>rej(new Error('CDN недоступен'));document.head.appendChild(s);setTimeout(()=>rej(new Error('Таймаут CDN')),15000)});
}
