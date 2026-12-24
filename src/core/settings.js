import {store} from './storage.js';
export const IS_TOUCH=matchMedia('(pointer: coarse)').matches||'ontouchstart' in window;
const defaults={r:IS_TOUCH?3:5,fov:75,sens:1,vol:.8,muted:false,music:true,clouds:true,part:true,bob:true,hints:true};
export const settings=Object.assign({},defaults,store.get('vc_set',{}));
export function saveSettings(){store.set('vc_set',settings)}
export function setSetting(k,v){settings[k]=v;saveSettings()}
