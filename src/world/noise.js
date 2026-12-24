import {lerp,smooth} from '../core/utils.js';
export function hash2(x,z,s){let h=Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(s,974711);h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296}
export function hash3(x,y,z,s){let h=Math.imul(x,374761393)^Math.imul(y,2246822519)^Math.imul(z,668265263)^Math.imul(s,974711);h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296}
export function noise2(x,z,s){
  const xi=Math.floor(x),zi=Math.floor(z),u=smooth(x-xi),v=smooth(z-zi);
  return lerp(lerp(hash2(xi,zi,s),hash2(xi+1,zi,s),u),lerp(hash2(xi,zi+1,s),hash2(xi+1,zi+1,s),u),v);
}
export function fbm2(x,z,oct,s){let a=1,f=1,sum=0,n=0;for(let i=0;i<oct;i++){sum+=a*(noise2(x*f,z*f,s+i*101)*2-1);n+=a;a*=.5;f*=2}return sum/n}
export function noise3(x,y,z,s){
  const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=smooth(x-xi),yf=smooth(y-yi),zf=smooth(z-zi);
  return lerp(
    lerp(lerp(hash3(xi,yi,zi,s),hash3(xi+1,yi,zi,s),xf),lerp(hash3(xi,yi+1,zi,s),hash3(xi+1,yi+1,zi,s),xf),yf),
    lerp(lerp(hash3(xi,yi,zi+1,s),hash3(xi+1,yi,zi+1,s),xf),lerp(hash3(xi,yi+1,zi+1,s),hash3(xi+1,yi+1,zi+1,s),xf),yf),zf);
}
