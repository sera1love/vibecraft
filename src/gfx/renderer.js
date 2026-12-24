import * as THREE from 'three';
import {settings,IS_TOUCH} from '../core/settings.js';
export const scene=new THREE.Scene();
export const bgColor=new THREE.Color(0x87ceeb);
scene.background=bgColor;
scene.fog=new THREE.Fog(0x87ceeb,60,150);
export const camera=new THREE.PerspectiveCamera(settings.fov,innerWidth/innerHeight,.08,900);
camera.rotation.order='YXZ';scene.add(camera);
export let renderer=null;
export function initRenderer(canvas){
  renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,IS_TOUCH?1.5:2));
  renderer.setSize(innerWidth,innerHeight);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  addEventListener('resize',resize);
  return renderer;
}
export function resize(){
  if(!renderer)return;
  renderer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
}
export {THREE};
