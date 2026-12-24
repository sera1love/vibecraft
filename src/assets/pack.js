import {$,el} from '../core/utils.js';
import {bus} from '../core/bus.js';
import {PackDB,loadScript} from '../core/storage.js';
import {clamp} from '../core/utils.js';
import {T,TILE_NAMES,tiles,TP,genProcedural,rebuildAtlas,clearSpriteCache} from '../gfx/textures.js';
import {clearIconCache} from '../gfx/icons.js';
import {Audio,PackMusic} from './audio.js';
import {remeshAll} from '../world/world.js';
import {refreshWorldMaterials} from '../world/world.js';
import {refreshHandMaterials} from '../gfx/hand.js';
import * as TEX from '../gfx/textures.js';
const TEX_MAP={
  [T.GRASS_TOP]:{files:['grass_block_top','grass_top'],tint:[124,189,75]},
  [T.GRASS_SIDE]:{files:['grass_block_side','grass_side']},
  [T.DIRT]:{files:['dirt']},[T.STONE]:{files:['stone']},[T.COBBLE]:{files:['cobblestone']},[T.SAND]:{files:['sand']},
  [T.LOG_S]:{files:['oak_log','log_oak']},[T.LOG_T]:{files:['oak_log_top','log_oak_top']},
  [T.PLANK]:{files:['oak_planks','planks_oak']},[T.LEAF]:{files:['oak_leaves','leaves_oak'],tint:[119,171,47]},
  [T.GLASS]:{files:['glass']},[T.BRICK]:{files:['bricks','brick']},
  [T.WATER]:{files:['water_still','water_flow'],tint:[63,118,228]},
  [T.BEDROCK]:{files:['bedrock']},[T.GLOW]:{files:['glowstone']},
  [T.COAL]:{files:['coal_ore']},[T.IRON]:{files:['iron_ore']},[T.DIAMOND]:{files:['diamond_ore']},
  [T.SNOW_T]:{files:['snow']},[T.SNOW_S]:{files:['grass_block_snow','grass_side_snow']},
  [T.POPPY]:{files:['poppy','flower_rose']},[T.DANDELION]:{files:['dandelion','flower_dandelion']},
  [T.TALLGRASS]:{files:['short_grass','grass','tallgrass'],tint:[124,189,75]},
  [T.CRAFT_T]:{files:['crafting_table_top']},[T.CRAFT_S]:{files:['crafting_table_side']},[T.CRAFT_F]:{files:['crafting_table_front']},
  [T.FUR_S]:{files:['furnace_side']},[T.FUR_F]:{files:['furnace_front']},[T.FUR_T]:{files:['furnace_top']},
  [T.FUR_ON]:{files:['furnace_front_on']},
  [T.CHEST_S]:{files:['chest_side','oak_planks']},[T.CHEST_T]:{files:['chest_top','oak_planks']},[T.CHEST_F]:{files:['chest_front','oak_planks']},
  [T.STONE_BRICK]:{files:['stone_bricks']}
};
const OVERLAY=['grass_block_side_overlay','grass_side_overlay'];
const EVENTS=['step.grass','step.stone','step.sand','step.wood','step.gravel','step.snow','dig.grass','dig.stone','dig.sand','dig.wood','dig.gravel','dig.snow','random.glass','random.pop','random.click','random.orb','random.levelup','random.classic_hurt','damage.hit','damage.fallbig','liquid.splash','ui.button.click','ui.toast.challenge_complete','music.game'];
const FALLBACK={'step.grass':[1,2,3,4,5,6].map(i=>'step/grass'+i),'step.stone':[1,2,3,4,5,6].map(i=>'step/stone'+i),'step.sand':[1,2,3,4,5].map(i=>'step/sand'+i),'step.wood':[1,2,3,4,5,6].map(i=>'step/wood'+i),'step.gravel':[1,2,3,4].map(i=>'step/gravel'+i),'step.snow':[1,2,3,4].map(i=>'step/snow'+i),'dig.grass':[1,2,3,4].map(i=>'dig/grass'+i),'dig.stone':[1,2,3,4].map(i=>'dig/stone'+i),'dig.sand':[1,2,3,4].map(i=>'dig/sand'+i),'dig.wood':[1,2,3,4].map(i=>'dig/wood'+i),'dig.gravel':[1,2,3,4].map(i=>'dig/gravel'+i),'dig.snow':[1,2,3,4].map(i=>'dig/snow'+i),'random.glass':['random/glass1','random/glass2','random/glass3'],'random.pop':['random/pop'],'random.click':['random/click'],'random.orb':['random/orb'],'random.levelup':['random/levelup'],'random.classic_hurt':['random/classic_hurt'],'damage.hit':['damage/hit1','damage/hit2','damage/hit3'],'damage.fallbig':['damage/fallbig1','damage/fallbig2'],'liquid.splash':['liquid/splash','liquid/splash2'],'ui.button.click':['random/click'],'ui.toast.challenge_complete':['random/levelup'],'music.game':['music/game/calm1','music/game/calm2','music/game/calm3','music/game/hal1','music/game/hal2','music/game/nuance1','music/game/piano1']};
export const AssetPack={
  name:'',source:'',busy:false,texFound:0,sndFound:0,musicFound:0,report:[],used:[],
  async blobToCanvas(blob,tint,force){
    let src=null;
    try{src=await createImageBitmap(blob)}
    catch(e){src=await new Promise((res,rej)=>{const u=URL.createObjectURL(blob),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);res(i)};i.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('img'))};i.src=u})}
    const w=src.width,h=src.height,frame=Math.min(w,h),size=TEX.TP;
    const c=document.createElement('canvas');c.width=c.height=size;
    const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(src,0,0,w,frame,0,0,size,size);
    if(src.close)src.close();
    if(tint)this.tint(g,tint,force,size);
    return c;
  },
  tint(g,rgb,force,size){
    const id=g.getImageData(0,0,size,size),d=id.data;let sat=0,n=0;
    for(let i=0;i<d.length;i+=4){if(d[i+3]<10)continue;const mx=Math.max(d[i],d[i+1],d[i+2]),mn=Math.min(d[i],d[i+1],d[i+2]);sat+=mx?(mx-mn)/mx:0;n++}
    if(!force&&n&&sat/n>.18)return;
    for(let i=0;i<d.length;i+=4){d[i]=d[i]*rgb[0]/255;d[i+1]=d[i+1]*rgb[1]/255;d[i+2]=d[i+2]*rgb[2]/255}
    g.putImageData(id,0,0);
  },
  index(files){
    const tex=new Map(),snd=new Map();let json=null;
    for(const f of files){
      const p=f.path.toLowerCase().replace(/\\/g,'/');
      if(p.endsWith('sounds.json')&&!json)json=f;
      const tm=p.match(/textures\/blocks?\/(.+)\.png$/);
      if(tm){const b=tm[1].split('/').pop();if(!tex.has(b)||p.includes('/minecraft/'))tex.set(b,f)}
      const sm=p.match(/sounds\/(.+)\.(ogg|mp3|wav|opus)$/);
      if(sm&&!snd.has(sm[1]))snd.set(sm[1],f);
    }
    return{tex,snd,json};
  },
  async apply(files,name,opts={}){
    if(this.busy)return;this.busy=true;this.used=[];this.report=[];
    const prog=p=>{$('packProgress').style.width=(p*100|0)+'%';opts.onProgress&&opts.onProgress(p)};
    $('packProgressWrap').classList.remove('hidden');
    try{
      const{tex,snd,json}=this.index(files);
      const found={};
      for(const ti in TEX_MAP){for(const n of TEX_MAP[ti].files){if(tex.has(n)){found[ti]=tex.get(n);break}}}
      let overlay=null;for(const n of OVERLAY)if(tex.has(n)){overlay=tex.get(n);break}
      let size=16;const first=Object.values(found)[0];
      if(first){try{const b=await createImageBitmap(first.blob);size=b.width;b.close()}catch(e){}}
      const newTP=clamp(size,16,64);
      const newTiles=tiles.slice();TEX.setTP(newTP);
      let done=0;const total=Object.keys(found).length+1;
      for(const ti in found){
        try{newTiles[ti]=await this.blobToCanvas(found[ti].blob,TEX_MAP[ti].tint);this.used.push(found[ti]);this.report.push([+ti,true])}
        catch(e){this.report.push([+ti,false])}
        prog(++done/Math.max(1,total)*.45);
      }
      for(const ti in TEX_MAP)if(!found[ti])this.report.push([+ti,false]);
      if(overlay&&newTiles[T.DIRT]){
        try{
          const c=document.createElement('canvas');c.width=c.height=newTP;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
          g.drawImage(newTiles[T.DIRT],0,0);
          g.drawImage(await this.blobToCanvas(overlay.blob,[124,189,75],true),0,0);
          newTiles[T.GRASS_SIDE]=c;this.used.push(overlay);
          this.report=this.report.map(r=>r[0]===T.GRASS_SIDE?[T.GRASS_SIDE,true]:r);
        }catch(e){}
      }
      if(!found[T.SNOW_S]&&newTiles[T.SNOW_T]&&newTiles[T.DIRT]){
        const c=document.createElement('canvas');c.width=c.height=newTP;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
        g.drawImage(newTiles[T.DIRT],0,0);g.drawImage(newTiles[T.SNOW_T],0,0,newTP,newTP*.22,0,0,newTP,newTP*.22);
        newTiles[T.SNOW_S]=c;
      }
      newTiles[T.ARM]=tiles[T.ARM];
      this.texFound=Object.keys(found).length+(overlay?1:0);
      Audio.init();
      const samples={};let music=[],count=0;
      let sj=null;if(json){try{sj=JSON.parse(await json.blob.text());this.used.push(json)}catch(e){}}
      const names=ev=>{const e=sj&&sj[ev];return e?(e.sounds||[]).map(s=>typeof s==='string'?s:s.name).filter(Boolean):(FALLBACK[ev]||[])};
      const find=n=>{n=String(n).toLowerCase().replace(/^minecraft:/,'');return snd.get(n)||snd.get(n.replace(/^sounds\//,''))||null};
      let ei=0;
      for(const ev of EVENTS){
        const list=names(ev),bufs=[];
        for(const n of list.slice(0,ev==='music.game'?12:8)){
          const f=find(n);if(!f)continue;
          if(ev==='music.game'){music.push({name:n,url:URL.createObjectURL(f.blob)});this.used.push(f);continue}
          try{const ab=await f.blob.arrayBuffer();bufs.push(await Audio.ctx.decodeAudioData(ab.slice(0)));this.used.push(f);count++}catch(e){}
        }
        if(bufs.length)samples[ev]=bufs;
        prog(.45+(++ei/EVENTS.length)*.4);
      }
      tiles.length=0;newTiles.forEach((t,i)=>tiles[i]=t);
      rebuildAtlas();clearSpriteCache();clearIconCache();
      refreshWorldMaterials();refreshHandMaterials();
      Audio.samples=samples;this.sndFound=count;this.musicFound=music.length;PackMusic.set(music);
      await remeshAll(p=>prog(.85+p*.15));
      this.name=name;this.source=opts.source||'local';
      bus.emit('pack:applied');
      if(!opts.noSave&&this.source!=='repo'){
        try{await PackDB.set('pack',{name,files:this.used.map(f=>({path:f.path,blob:f.blob})),ts:Date.now()})}catch(e){}
      }
      if(!opts.silent)bus.emit('toast','info','🎨','Ресурспак применён',`${name}: ${this.texFound} текстур, ${count} звуков`);
      prog(1);
    }catch(e){if(!opts.silent)bus.emit('toast','info','⚠','Ошибка пака',String(e.message||e))}
    this.busy=false;setTimeout(()=>$('packProgressWrap').classList.add('hidden'),800);this.refreshUI();
  },
  async fromZip(file){
    try{await loadScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js','JSZip')}
    catch(e){bus.emit('toast','info','⚠','ZIP недоступен','JSZip не загрузился');return}
    try{
      const zip=await JSZip.loadAsync(file),files=[],entries=[];
      zip.forEach((p,e)=>{if(!e.dir)entries.push([p,e])});
      for(const[p,e]of entries){
        const lp=p.toLowerCase();
        if(/textures\/blocks?\/.+\.png$/.test(lp)||/sounds\/.+\.(ogg|mp3|wav|opus)$/.test(lp)||lp.endsWith('sounds.json'))
          files.push({path:p,blob:await e.async('blob')});
      }
      await this.apply(files,file.name,{source:'zip'});
    }catch(e){bus.emit('toast','info','⚠','Архив повреждён',String(e.message||e))}
  },
  fromFolder(list){
    const files=[...list].map(f=>({path:f.webkitRelativePath||f.name,blob:f}));
    return this.apply(files,'Папка: '+(files[0]?.path.split('/')[0]||'assets'),{source:'folder'});
  },
  async fromDrop(dt){
    const entries=[...dt.items].map(i=>i.webkitGetAsEntry&&i.webkitGetAsEntry()).filter(Boolean);
    if(entries.some(e=>e.isDirectory)){
      const out=[];
      const walk=async(en,prefix)=>{
        if(en.isFile){const f=await new Promise((res,rej)=>en.file(res,rej));out.push({path:prefix+f.name,blob:f})}
        else if(en.isDirectory){
          const rd=en.createReader();let batch;
          do{batch=await new Promise((res,rej)=>rd.readEntries(res,rej));for(const e of batch)await walk(e,prefix+en.name+'/')}while(batch.length);
        }
      };
      for(const e of entries)await walk(e,'');
      return this.apply(out,'Папка (drop)',{source:'folder'});
    }
    if(dt.files[0])return this.fromZip(dt.files[0]);
  },
  async tryRepo(){
    const bases=['assets/minecraft/textures/block/','assets/minecraft/textures/blocks/'];
    let base=null;
    for(const b of bases){try{const r=await fetch(b+'stone.png');if(r.ok){base=b;break}}catch(e){}}
    if(!base)return false;
    const files=[],names=new Set();
    Object.values(TEX_MAP).forEach(m=>m.files.forEach(n=>names.add(n)));OVERLAY.forEach(n=>names.add(n));
    await Promise.all([...names].map(async n=>{try{const r=await fetch(base+n+'.png');if(r.ok)files.push({path:base+n+'.png',blob:await r.blob()})}catch(e){}}));
    try{
      const r=await fetch('assets/minecraft/sounds.json');
      if(r.ok){
        const blob=await r.blob();files.push({path:'assets/minecraft/sounds.json',blob});
        let sj=null;try{sj=JSON.parse(await blob.text())}catch(e){}
        const sn=new Set();
        for(const ev of EVENTS){const e=sj&&sj[ev];const list=e?(e.sounds||[]).map(s=>typeof s==='string'?s:s.name):(FALLBACK[ev]||[]);list.slice(0,12).forEach(n=>sn.add(n))}
        await Promise.all([...sn].map(async n=>{
          for(const ext of['.ogg','.mp3','.wav']){
            try{const rr=await fetch('assets/minecraft/sounds/'+n+ext);if(rr.ok){files.push({path:'assets/minecraft/sounds/'+n+ext,blob:await rr.blob()});break}}catch(e){}
          }
        }));
      }
    }catch(e){}
    if(!files.length)return false;
    await this.apply(files,'assets/minecraft (сайт)',{source:'repo',noSave:true,silent:true});
    return true;
  },
  async restore(){
    try{const p=await PackDB.get('pack');
      if(p&&p.files?.length){await this.apply(p.files,p.name,{source:'saved',noSave:true,silent:true});return true}}catch(e){}
    return false;
  },
  async reset(){
    genProcedural();rebuildAtlas();clearSpriteCache();clearIconCache();
    refreshWorldMaterials();refreshHandMaterials();
    Audio.samples={};PackMusic.set([]);
    this.name='';this.source='';this.texFound=0;this.sndFound=0;this.musicFound=0;this.report=[];
    try{await PackDB.del('pack')}catch(e){}
    await remeshAll();bus.emit('pack:applied');this.refreshUI();
    bus.emit('toast','info','↺','Стандартные ассеты','Встроенные текстуры и звуки восстановлены');
  },
  refreshUI(){
    const active=this.name?`<b>${this.name}</b>`:'<b>встроенные процедурные ассеты</b>';
    $('packStatus').innerHTML=`Активен: ${active}<br>Текстур: ${this.texFound} • Звуков: ${this.sndFound} • Музыка: ${this.musicFound?this.musicFound+' трек(ов)':'генеративная'}<br><span class="warn">Автозагрузка: assets/minecraft/… рядом с index.html</span>`;
    const rep=$('texReport');rep.innerHTML='';
    for(let i=0;i<TILE_NAMES.length;i++){
      const r=this.report.find(x=>x[0]===i),ok=r&&r[1];
      rep.appendChild(el('div',ok?'ok':'miss',(ok?'✓ ':'· ')+TILE_NAMES[i]));
    }
    const chip=$('packChip');
    chip.classList.toggle('hidden',!this.name);
    chip.textContent='🎨 '+(this.name.length>14?this.name.slice(0,14)+'…':this.name);
  }
};
export function initPackUI(){
  $('btnFolder').onclick=()=>$('folderInput').click();
  $('btnZip').onclick=()=>$('zipInput').click();
  $('folderInput').onchange=e=>{if(e.target.files.length)AssetPack.fromFolder(e.target.files);e.target.value=''};
  $('zipInput').onchange=e=>{if(e.target.files[0])AssetPack.fromZip(e.target.files[0]);e.target.value=''};
  $('btnPackReset').onclick=()=>AssetPack.reset();
  const dz=$('dropzone');
  ['dragenter','dragover'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('hot')}));
  ['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove('hot')}));
  dz.addEventListener('drop',e=>AssetPack.fromDrop(e.dataTransfer));
  AssetPack.refreshUI();
}
