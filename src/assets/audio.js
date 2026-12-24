import {settings} from '../core/settings.js';
import {B} from '../data/blocks.js';
const STEP_F={1:500,2:420,3:1100,4:1000,5:300,6:650,7:700,8:450,9:1500,10:1050,13:800,17:350,12:400,21:700,22:1000,23:700,24:1050};
export function matCat(id){
  switch(id){
    case B.GRASS:case B.LEAF:case B.POPPY:case B.DANDELION:case B.TALLGRASS:return'grass';
    case B.DIRT:return'gravel';case B.SAND:return'sand';case B.SNOW:return'snow';
    case B.LOG:case B.PLANK:case B.CRAFT:case B.CHEST:return'wood';
    case B.GLASS:return'glass';default:return'stone';
  }
}
export const Audio={
  ctx:null,master:null,sfx:null,music:null,filt:null,noise:null,delay:null,samples:{},packMusic:false,
  init(){
    if(this.ctx)return;
    try{
      const C=window.AudioContext||window.webkitAudioContext;this.ctx=new C();
      this.filt=this.ctx.createBiquadFilter();this.filt.type='lowpass';this.filt.frequency.value=19000;
      this.master=this.ctx.createGain();this.master.gain.value=settings.muted?0:settings.vol;
      this.master.connect(this.filt);this.filt.connect(this.ctx.destination);
      this.sfx=this.ctx.createGain();this.sfx.gain.value=.9;this.sfx.connect(this.master);
      this.music=this.ctx.createGain();this.music.gain.value=.5;this.music.connect(this.master);
      this.delay=this.ctx.createDelay(1);this.delay.delayTime.value=.42;
      const fb=this.ctx.createGain();fb.gain.value=.34,wet=this.ctx.createGain();wet.gain.value=.3;
      this.delay.connect(fb);fb.connect(this.delay);this.delay.connect(wet);wet.connect(this.master);
      const len=this.ctx.sampleRate;this.noise=this.ctx.createBuffer(1,len,this.ctx.sampleRate);
      const d=this.noise.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
      const src=this.ctx.createBufferSource();src.buffer=this.noise;src.loop=true;
      const lp=this.ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=320;
      const wg=this.ctx.createGain();wg.gain.value=.03;
      const lfo=this.ctx.createOscillator();lfo.frequency.value=.07,lg=this.ctx.createGain();lg.gain.value=.018;
      lfo.connect(lg);lg.connect(wg.gain);src.connect(lp);lp.connect(wg);wg.connect(this.master);src.start();lfo.start();
      this.genLoop();
    }catch(e){}
  },
  resume(){if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume();PackMusic.kick()},
  setVol(){if(this.master)this.master.gain.setTargetAtTime(settings.muted?0:settings.vol,this.ctx.currentTime,.05)},
  underwater(u){if(this.filt)this.filt.frequency.setTargetAtTime(u?700:19000,this.ctx.currentTime,.15)},
  sample(ev,vol=1,pitch=1){
    const arr=this.samples[ev];if(!arr||!arr.length||!this.ctx)return false;
    const b=arr[(Math.random()*arr.length)|0],s=this.ctx.createBufferSource();
    s.buffer=b;s.playbackRate.value=pitch*(.94+Math.random()*.12);
    const g=this.ctx.createGain();g.gain.value=vol;s.connect(g);g.connect(this.sfx);s.start();return true;
  },
  blip(f,dur,type='sine',vol=.2,slide=1){
    if(!this.ctx)return;const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(30,f*slide),t+dur);
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
    o.connect(g);g.connect(this.sfx);o.start(t);o.stop(t+dur+.02);
  },
  burst(dur,freq,vol=.2,q=1){
    if(!this.ctx)return;const t=this.ctx.currentTime,s=this.ctx.createBufferSource();
    s.buffer=this.noise;s.playbackRate.value=.7+Math.random()*.6;
    const f=this.ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=q;
    const g=this.ctx.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
    s.connect(f);f.connect(g);g.connect(this.sfx);s.start(t);s.stop(t+dur+.02);
  },
  step(id){const c=matCat(id);if(this.sample('step.'+(c==='glass'?'stone':c),.55))return;this.burst(.07,(STEP_F[id]||600)*(.9+Math.random()*.25),.13,1.2)},
  breakS(id){const c=matCat(id);if(c==='glass'?this.sample('random.glass',.7):this.sample('dig.'+c,.7))return;this.burst(.17,(STEP_F[id]||600)*.7,.28,.8)},
  place(id){if(this.sample('dig.'+matCat(id),.45,1.08))return;this.blip(150,.08,'sine',.22,.6)},
  pop(){if(this.sample('random.pop',.6))return;this.blip(680,.09,'sine',.13,1.5)},
  deny(){this.blip(180,.12,'square',.09,.7)},
  hurt(){if(this.sample('damage.hit',.7)||this.sample('random.classic_hurt',.7))return;this.blip(220,.2,'sawtooth',.16,.5)},
  splash(){if(this.sample('liquid.splash',.7))return;this.burst(.35,600,.26,.7)},
  land(v){if(v>6&&this.sample('damage.fallbig',.6))return;this.burst(.1,300,Math.max(.05,Math.min(.28,v*.04)),.8)},
  click(){if(this.sample('ui.button.click',.5)||this.sample('random.click',.5))return;this.blip(900,.045,'square',.09)},
  craft(){if(this.sample('random.orb',.45,1.1))return;this.blip(520,.12,'triangle',.14,1.6)},
  flyS(on){if(this.sample('random.orb',.4,on?1.4:.8))return;this.blip(on?420:640,.14,'sine',.12,on?1.8:.55)},
  chime(){if(this.sample('ui.toast.challenge_complete',.7)||this.sample('random.levelup',.6))return;[660,990,1320].forEach((f,i)=>setTimeout(()=>this.blip(f,.5,'sine',.12),i*110))},
  netS(){this.sample('random.orb',.35,1.2)||this.blip(760,.12,'sine',.1,1.3)},
  toolBreak(){this.burst(.25,900,.3,.7);this.blip(300,.25,'square',.12,.4)},
  genLoop(){
    const tick=()=>{
      setTimeout(tick,2600+Math.random()*3800);
      if(!this.ctx||this.ctx.state!=='running'||!settings.music||settings.muted||this.packMusic)return;
      const night=this.elev<-.1,scale=night?[0,3,5,7,10,12,15]:[0,2,4,7,9,12,14,16],base=night?196:220;
      const n=1+((Math.random()*2.4)|0);
      for(let i=0;i<n;i++){
        const f=base*Math.pow(2,scale[(Math.random()*scale.length)|0]/12),t=this.ctx.currentTime+i*.22;
        const o=this.ctx.createOscillator(),o2=this.ctx.createOscillator(),g=this.ctx.createGain(),g2=this.ctx.createGain();
        o.type='sine';o.frequency.value=f;o2.type='triangle';o2.frequency.value=f*2;g2.gain.value=.12;
        g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.06);g.gain.exponentialRampToValueAtTime(.001,t+3.2);
        o.connect(g);o2.connect(g2);g2.connect(g);g.connect(this.music);g.connect(this.delay);
        o.start(t);o.stop(t+3.4);o2.start(t);o2.stop(t+3.4);
      }
    };
    setTimeout(tick,1500);
  }
};
export const PackMusic={
  tracks:[],el:null,node:null,timer:null,
  set(tracks){this.stop();this.tracks=tracks;Audio.packMusic=tracks.length>0;if(Audio.packMusic)this.kick()},
  kick(){if(!this.tracks.length||!settings.music||this.el||!Audio.ctx)return;this.play()},
  play(){
    if(!this.tracks.length||!settings.music)return;
    const tr=this.tracks[(Math.random()*this.tracks.length)|0];
    const el=new Audio(tr.url);this.el=el;
    try{this.node=Audio.ctx.createMediaElementSource(el);this.node.connect(Audio.music)}catch(e){}
    el.play().catch(()=>this.cleanup());
    el.onended=()=>{this.cleanup();this.timer=setTimeout(()=>this.play(),15000+Math.random()*40000)};
  },
  cleanup(){if(this.el){this.el.pause();this.el.src='';this.el=null}if(this.node){try{this.node.disconnect()}catch(e){}this.node=null}},
  stop(){clearTimeout(this.timer);this.timer=null;this.cleanup()},
  refresh(){if(settings.music)this.kick();else this.stop()}
};
