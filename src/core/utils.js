export const $ = id => document.getElementById(id);
export const clamp = (v,a,b) => v<a?a:v>b?b:v;
export const lerp = (a,b,t) => a+(b-a)*t;
export const mod = (a,n) => ((a%n)+n)%n;
export const smooth = t => t*t*(3-2*t);
export function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
export function showError(msg){
  ['loading','menu','pause','inventory','assets','mp','death'].forEach(i=>{const n=$(i);if(n)n.classList.add('hidden')});
  $('error').classList.remove('hidden');$('errorMsg').textContent=msg;
}
export function clockString(time){const h=(6+time*24)%24;return String(h|0).padStart(2,'0')+':'+String(((h%1)*60)|0).padStart(2,'0')}
export const key3=(x,y,z)=>x+','+y+','+z;
