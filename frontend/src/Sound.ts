export const MUSIC_TEMPO=172;
export const STOP_PITCHES=[659.25,783.99,987.77,1174.66,1567.98];
export const STOP_LEVELS=[.065,.083,.105,.132,.17];
export const REVEAL_GAPS=[210,270,340,440,180];
export const DEFAULT_AUDIO={music:.28,effects:.82};
// Public-domain Jingle Bells melody, newly synthesized bell / bass arrangement.
export const CHRISTMAS_MELODY:[number,number][]=[
 [76,1],[76,1],[76,2],[76,1],[76,1],[76,2],
 [76,1],[79,1],[72,1.5],[74,.5],[76,4],
 [77,1],[77,1],[77,1.5],[77,.5],[77,1],[76,1],[76,1],[76,.5],[76,.5],
 [76,1],[74,1],[74,1],[76,1],[74,2],[79,2],
 [76,1],[76,1],[76,2],[76,1],[76,1],[76,2],
 [76,1],[79,1],[72,1.5],[74,.5],[76,4],
 [77,1],[77,1],[77,1.5],[77,.5],[77,1],[76,1],[76,1],[76,.5],[76,.5],
 [79,1],[79,1],[77,1],[74,1],[72,4],
];
export function spinIntensity(seconds:number){const p=Math.min(1,Math.max(0,seconds/2.7));return {pitch:170+540*p,level:.035+.075*p,interval:125-83*p};}
const frequency=(midi:number)=>440*Math.pow(2,(midi-69)/12);
type Layer='music'|'effects';
type Disposable=AudioScheduledSourceNode;
export class ChristmasSound {
 private ctx:AudioContext|null=null;
 private master:GainNode|null=null; private music:GainNode|null=null; private effects:GainNode|null=null; private duck:GainNode|null=null;
 private sources:Record<Layer,Set<Disposable>>={music:new Set(),effects:new Set()};
 private noise:AudioBuffer|null=null;
 private musicTimer:ReturnType<typeof setInterval>|null=null; private spinTimer:ReturnType<typeof setTimeout>|null=null;
 private musicIndex=0;private nextMelody=0;private nextBeat=0;private beatIndex=0;
 private musicEnabled=true;private pageActive=true;private visible=true;private silent=false;
 private musicVolume=DEFAULT_AUDIO.music;private effectsVolume=DEFAULT_AUDIO.effects;
 private spinStarted=0;private disposed=false;
 constructor(private makeContext?:()=>AudioContext){}
 unlock(){
  if(this.disposed)return false;
  try{
   if(!this.ctx){
    this.ctx=this.makeContext?this.makeContext():new AudioContext();const c=this.ctx;
    this.master=c.createGain();this.master.gain.value=this.silent?0:.64;
    this.music=c.createGain();this.music.gain.value=this.musicVolume;
    this.effects=c.createGain();this.effects.gain.value=this.effectsVolume;
    this.duck=c.createGain();this.duck.gain.value=1;
    const limiter=c.createDynamicsCompressor();limiter.threshold.value=-6;limiter.knee.value=16;limiter.ratio.value=12;limiter.attack.value=.003;limiter.release.value=.18;
    this.music.connect(this.duck);this.duck.connect(this.master);this.effects.connect(this.master);this.master.connect(limiter);limiter.connect(c.destination);
    this.noise=c.createBuffer(1,Math.floor(c.sampleRate*.6),c.sampleRate);const data=this.noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
   }
   if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{});
   this.updateMusic();return true;
  }catch{return false;}
 }
 setMuted(value:boolean){this.silent=value;if(this.master&&this.ctx){const t=this.ctx.currentTime;this.master.gain.cancelScheduledValues(t);this.master.gain.setTargetAtTime(value?0:.64,t,.025);}}
 setMusicEnabled(value:boolean){this.musicEnabled=value;this.updateMusic();}
 setPageActive(value:boolean){this.pageActive=value;this.updateMusic();}
 setVisible(value:boolean){this.visible=value;this.updateMusic();if(!value)this.stopSpin();}
 setVolumes(music:number,effects:number){this.musicVolume=Math.max(0,Math.min(1,music));this.effectsVolume=Math.max(0,Math.min(1,effects));if(this.ctx){this.music?.gain.setTargetAtTime(this.musicVolume,this.ctx.currentTime,.03);this.effects?.gain.setTargetAtTime(this.effectsVolume,this.ctx.currentTime,.03);}}
 private track(source:Disposable,layer:Layer){this.sources[layer].add(source);source.onended=()=>{this.sources[layer].delete(source);try{source.disconnect();}catch{}};}
 private voice(freq:number,time:number,duration:number,level:number,type:OscillatorType,layer:Layer){
  if(!this.ctx||!this.music||!this.effects)return;const c=this.ctx;const o=c.createOscillator();const g=c.createGain();o.type=type;o.frequency.setValueAtTime(freq,time);o.connect(g);g.connect(layer==='music'?this.music:this.effects);
  g.gain.setValueAtTime(0,time);g.gain.linearRampToValueAtTime(level,time+.009);g.gain.exponentialRampToValueAtTime(.0001,time+Math.max(.035,duration));
  this.track(o,layer);o.onended=()=>{this.sources[layer].delete(o);o.disconnect();g.disconnect();};o.start(time);o.stop(time+duration+.015);
 }
 private bell(freq:number,time:number,level:number,layer:Layer,duration=.7){this.voice(freq,time,duration,level,'sine',layer);this.voice(freq*2.002,time,duration*.6,level*.26,'sine',layer);this.voice(freq*3,time,duration*.3,level*.07,'sine',layer);}
 private hiss(time:number,duration:number,level:number,layer:Layer,center=6500){
  if(!this.ctx||!this.noise||!this.music||!this.effects)return;const c=this.ctx;const source=c.createBufferSource();source.buffer=this.noise;const filter=c.createBiquadFilter();filter.type='highpass';filter.frequency.value=center;const gain=c.createGain();gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(level,time+.005);gain.gain.exponentialRampToValueAtTime(.0001,time+duration);source.connect(filter);filter.connect(gain);gain.connect(layer==='music'?this.music:this.effects);this.track(source,layer);source.onended=()=>{this.sources[layer].delete(source);source.disconnect();filter.disconnect();gain.disconnect();};source.start(time);source.stop(time+duration+.01);
 }
 private cancel(layer:Layer){for(const source of this.sources[layer]){try{source.stop();source.disconnect();}catch{}}this.sources[layer].clear();}
 private updateMusic(){
  const shouldPlay=!!this.ctx&&this.musicEnabled&&this.pageActive&&this.visible&&!this.disposed;
  if(!shouldPlay){if(this.musicTimer)clearInterval(this.musicTimer);this.musicTimer=null;this.cancel('music');return;}
  if(this.musicTimer)return;
  this.musicIndex=0;this.beatIndex=0;this.nextMelody=this.ctx!.currentTime+.06;this.nextBeat=this.nextMelody;
  const schedule=()=>{
   if(!this.ctx)return;const c=this.ctx;const beat=60/MUSIC_TEMPO;
   // A suspended or throttled browser should resume with current notes, never catch up by playing a backlog.
   if(this.nextMelody<c.currentTime-.3){this.nextMelody=c.currentTime+.03;this.musicIndex=0;}
   if(this.nextBeat<c.currentTime-.3){this.nextBeat=c.currentTime+.03;this.beatIndex=0;}
   while(this.nextMelody<c.currentTime+.3){const [note,length]=CHRISTMAS_MELODY[this.musicIndex];this.bell(frequency(note),this.nextMelody,.17,'music',Math.min(1.2,length*beat*.9));this.nextMelody+=length*beat;this.musicIndex=(this.musicIndex+1)%CHRISTMAS_MELODY.length;}
   const roots=[48,48,53,55,48,48,55,48];
   while(this.nextBeat<c.currentTime+.3){const root=roots[Math.floor(this.beatIndex/8)%roots.length];const when=this.nextBeat;
    if(this.beatIndex%2===0)this.voice(frequency(root),when,.28,.13,'triangle','music');
    else [root+12,root+16,root+19].forEach((n,i)=>this.bell(frequency(n),when+i*.022,.034,'music',.3));
    this.hiss(when,.055,.027,'music');this.hiss(when+beat*.5,.035,.016,'music',8500);
    this.beatIndex++;this.nextBeat+=beat;
   }
  };
  schedule();this.musicTimer=setInterval(schedule,75);
 }
 startSpin(){
  if(!this.unlock()||!this.ctx)return;this.stopSpin();this.cancel('effects');this.spinStarted=this.ctx.currentTime;
  if(this.duck){this.duck.gain.cancelScheduledValues(this.ctx.currentTime);this.duck.gain.setTargetAtTime(.68,this.ctx.currentTime,.06);}
  this.bell(392,this.ctx.currentTime+.01,.1,'effects',.24);
  const tick=()=>{if(!this.ctx)return;const p=spinIntensity(this.ctx.currentTime-this.spinStarted);const when=this.ctx.currentTime+.015;this.voice(p.pitch,when,.05,p.level,'triangle','effects');this.hiss(when,.03,p.level*.23,'effects',4200);this.spinTimer=setTimeout(tick,p.interval);};tick();
 }
 stopSpin(){if(this.spinTimer)clearTimeout(this.spinTimer);this.spinTimer=null;}
 reveal(index:number){if(!this.ctx)return;const i=Math.max(0,Math.min(4,index));const t=this.ctx.currentTime+.01;this.bell(STOP_PITCHES[i],t,STOP_LEVELS[i],'effects',.25+i*.065);this.voice(STOP_PITCHES[i]/2,t,.08,STOP_LEVELS[i]*.32,'triangle','effects');if(i>=3)this.hiss(t,.07,.03+i*.009,'effects');}
 ordinaryResult(){if(!this.ctx)return;this.stopSpin();const t=this.ctx.currentTime+.02;this.bell(784,t,.10,'effects',.5);this.bell(1046.5,t+.14,.12,'effects',.65);[76,79,84,88].forEach((n,i)=>this.bell(frequency(n),t+.58+i*.13,.085,'effects',.46));this.restoreMusic(t+1.04);}
 jackpot(){
  if(!this.ctx)return;this.stopSpin();this.cancel('effects');const t=this.ctx.currentTime+.035;
  if(this.duck){this.duck.gain.cancelScheduledValues(t);this.duck.gain.setValueAtTime(.1,t);}
  // The fanfare is intentionally much louder than the music and ordinary result.
  this.hiss(t,.48,.18,'effects',2600);this.voice(130.81,t,.55,.21,'triangle','effects');
  const melody=[72,76,79,84,79,84,88,91];melody.forEach((n,i)=>{this.bell(frequency(n),t+i*.13,.24+i*.008,'effects',.62);if(i<4)this.voice(frequency(n-12),t+i*.13,.17,.075,'triangle','effects');});
  [60,64,67,72].forEach((n,i)=>this.voice(frequency(n),t+1.14,.95,.105-i*.009,'triangle','effects'));
  [84,88,91,96,91,88,84].forEach((n,i)=>this.bell(frequency(n),t+1.27+i*.14,.12,'effects',.8));
  this.hiss(t+1.16,.45,.12,'effects',4500);this.restoreMusic(t+3.2);
 }
 error(){this.stopSpin();if(this.ctx){this.voice(220,this.ctx.currentTime+.01,.15,.07,'sine','effects');this.restoreMusic(this.ctx.currentTime+.2);}}
 private restoreMusic(time:number){if(this.duck)this.duck.gain.setTargetAtTime(1,time,.24);}
 dispose(){this.disposed=true;this.stopSpin();if(this.musicTimer)clearInterval(this.musicTimer);this.musicTimer=null;this.cancel('music');this.cancel('effects');if(this.ctx)void this.ctx.close().catch(()=>{});this.ctx=null;}
}
