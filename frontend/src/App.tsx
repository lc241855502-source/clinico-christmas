import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChristmasSound,DEFAULT_AUDIO,REVEAL_GAPS } from './Sound';
import { Badge, Holly, Icon, Palette, SymbolArt } from './Art';
import { Particles, PrizeShow } from './Celebration';
import { Winter } from './Winter';
import { AutoFitStage } from './AutoFit';
import { DrinkIllustration } from './Drink';
import { GROUPS,LABELS,PATTERNS,LUCK,MENU_VERSION,isCurrentRecipe,type Draw } from './game';
type Snapshot={ready:boolean;count:number;awarded:number;odds:number;menuVersion:string};
const LAST_KEY='cl_fruit_direct_v3_last',PENDING_KEY='cl_fruit_direct_v3_pending';
async function api(action:string,data:any={}){
 const bridge=(window as any).clinicoRPC;
 let value:any;
 if(bridge)value=await bridge(action,data);
 else{const response=await fetch('/api/game',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data})});value=await response.json();if(!response.ok){const error:any=new Error(value.error||'连接失败，请重试');error.status=response.status;throw error;}}
 if(value.menuVersion!==MENU_VERSION||(action==='draw'&&!isCurrentRecipe(value.draw))){const error:any=new Error('服务端仍是旧页面版本，请重启应用后刷新；本次不会显示旧配料。');error.status=409;throw error;}
 return value;
}
type Panel='rules'|'sound'|'prize'|'effects';
type Demo='soup'|'win';
declare const PREVIEW_BUILD:boolean;
const demoEnabled=typeof PREVIEW_BUILD!=='undefined'&&PREVIEW_BUILD;
const initialSymbols=[0,1,2,3,4];
const initialTexts=['玫瑰花碎','红豆','芋圆','芒果','圣诞好运'];
function sampleDraw(mode:Demo):Draw{
 return {win:mode==='win',menuVersion:MENU_VERSION,id:'preview-'+Date.now(),number:0,time:'',
  ingredients:['山楂碎','椰果','芋圆','哈密瓜'],patterns:mode==='win'?[3,3,3,3,3]:[1,4,2,0,3],luck:'快乐加满'};
}

function Overlay({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const node=ref.current!;
  node.showModal();
  return ()=>node.close();
 },[]);
 return <dialog ref={ref} aria-label={title} onCancel={close}
  onClick={e=>{if(e.target===e.currentTarget)close()}}>
  <div className="sheet">
   <button className="close" aria-label="关闭" onClick={close}><Icon name="close"/></button>
   {children}
  </div>
 </dialog>
}

function Rules(){
 return <>
  <h2>盲盒怎么玩？</h2>
  <p>点下金色按钮或右侧拉杆，前四格各抽一种小料，第五格送上一句圣诞祝福。</p>
  <dl>{GROUPS.map((group,i)=><div key={group}><dt>{group}</dt><dd>{LABELS[i].join('、')}</dd></div>)}</dl>
  <div className="legend">{PATTERNS.map((name,n)=><div key={name}><SymbolArt n={n}/>{name}</div>)}</div>
  <p>五格图案相同，就能获得一枚科林纪念徽章。{demoEnabled?"本机":"全场"}每 3～5 次抽取送出 1 枚，中奖后重新计数。长期平均中奖率 25%，徽章不限量。</p>
 </>
}

function Lights(){
 return <div className="lights" aria-hidden="true">{Array.from({length:23},(_,i)=><i key={i} style={{"--lamp":i} as React.CSSProperties}/>)}</div>
}

export default function Home(){
 const [snapshot,setSnapshot]=useState<Snapshot|null>(null),[error,setError]=useState('');
 const [busy,setBusy]=useState(false),[result,setResult]=useState<Draw|null>(null);
 const [symbols,setSymbols]=useState(initialSymbols),[texts,setTexts]=useState(initialTexts);
 const [stopped,setStopped]=useState(5),[panel,setPanel]=useState<Panel|null>(null),[pending,setPending]=useState(false);
 const [demo,setDemo]=useState<Demo|null>(null);
 const [effect,setEffect]=useState<'soup'|'win'|null>(null);
 const lastReal=useRef<Draw|null>(null);
 const [muted,setMuted]=useState(false),[musicEnabled,setMusicEnabled]=useState(true),[audioStarted,setAudioStarted]=useState(false);
 const [musicVolume,setMusicVolume]=useState(DEFAULT_AUDIO.music),[effectsVolume,setEffectsVolume]=useState(DEFAULT_AUDIO.effects);
 const audio=useRef<ChristmasSound|null>(null),lock=useRef(false);
 const [fullscreen,setFullscreen]=useState(false);
 useEffect(()=>{
  const sync=()=>setFullscreen(!!document.fullscreenElement);
  document.addEventListener('fullscreenchange',sync);
  return ()=>document.removeEventListener('fullscreenchange',sync);
 },[]);
 async function toggleScreen(){
  try{
   if(document.fullscreenElement) await document.exitFullscreen();
   else await document.documentElement.requestFullscreen();
  }catch{setError('当前浏览器无法切换全屏。')}
 }
 const refresh=async()=>{const value=await api('status');setSnapshot(value);return value;};
 useEffect(()=>{
  setPending(!!localStorage.getItem(PENDING_KEY));
  try{const saved=JSON.parse(localStorage.getItem(LAST_KEY)||'null');if(isCurrentRecipe(saved)){setResult(saved);setSymbols(saved.patterns);setTexts([...saved.ingredients,saved.luck]);}}catch{}
  refresh().catch(e=>setError(e.message));const timer=setInterval(()=>refresh().catch(()=>{}),12000);return()=>clearInterval(timer);
 },[]);
 useEffect(()=>{
  const engine=new ChristmasSound();audio.current=engine;
  try{const saved=JSON.parse(localStorage.getItem('cl_audio')||'null');if(saved){setMuted(!!saved.muted);setMusicEnabled(saved.musicEnabled!==false);if(Number.isFinite(saved.musicVolume))setMusicVolume(Math.max(0,Math.min(1,saved.musicVolume)));if(Number.isFinite(saved.effectsVolume))setEffectsVolume(Math.max(0,Math.min(1,saved.effectsVolume)));}}catch{}
  const visibility=()=>engine.setVisible(!document.hidden);document.addEventListener('visibilitychange',visibility);
  return()=>{document.removeEventListener('visibilitychange',visibility);engine.dispose();audio.current=null;};
 },[]);
 useEffect(()=>{audio.current?.setMuted(muted);audio.current?.setMusicEnabled(musicEnabled);audio.current?.setVolumes(musicVolume,effectsVolume);localStorage.setItem('cl_audio',JSON.stringify({muted,musicEnabled,musicVolume,effectsVolume}));},[muted,musicEnabled,musicVolume,effectsVolume]);
 function unlockSound(){const ready=audio.current?.unlock();if(ready)setAudioStarted(true);}
 function toggleMusic(){unlockSound();if(muted)setMuted(false);setMusicEnabled(muted||!audioStarted||!musicEnabled);}
 function close(){
  setPanel(null);
  if(demo&&!busy){
   const saved=lastReal.current;
   setResult(saved);setSymbols(saved?.patterns||initialSymbols);
   setTexts(saved?[...saved.ingredients,saved.luck]:initialTexts);
   setDemo(null);setEffect(null);
  }
 }
 async function spin(mode?:Demo){
  if(mode&&(!demoEnabled||pending))return;
  if(lock.current||demo)return;
  if(mode)lastReal.current=result;
  setDemo(mode||null);setEffect(null);
  lock.current=true;setBusy(true);setError('');setPanel(null);setResult(null);setStopped(0);unlockSound();audio.current?.startSpin();
  const id=localStorage.getItem(PENDING_KEY)||crypto.randomUUID();
  if(!mode){localStorage.setItem(PENDING_KEY,id);setPending(true);}
  let landed=0;
  const ticker=setInterval(()=>{
   const groups=[...LABELS,LUCK];
   setSymbols(old=>old.map((n,i)=>i<landed?n:Math.floor(Math.random()*5)));
   setTexts(old=>old.map((v,i)=>i<landed?v:groups[i][Math.floor(Math.random()*groups[i].length)]));
  },90);
  try{
   const draw:Draw=mode?sampleDraw(mode):(await api('draw',{id})).draw;
   await new Promise(r=>setTimeout(r,1300));
   for(let i=0;i<5;i++){
    landed=i+1;
    setSymbols(previous=>previous.map((v,j)=>j===i?draw.patterns[i]:v));
    setTexts(previous=>previous.map((v,j)=>j===i?[...draw.ingredients,draw.luck][i]:v));
    setStopped(i+1);audio.current?.reveal(i);
    await new Promise(r=>setTimeout(r,REVEAL_GAPS[i]));
   }
   clearInterval(ticker);
   setResult(draw);
   if(!mode){
    localStorage.setItem(LAST_KEY,JSON.stringify(draw));localStorage.removeItem(PENDING_KEY);setPending(false);
    refresh().catch(()=>{});
   }
   if(draw.win){
    setEffect('win');audio.current?.jackpot();
    await new Promise(r=>setTimeout(r,570));
    setPanel('prize');
   }else{
    setEffect('soup');audio.current?.ordinaryResult();
   }
  }catch(e:any){clearInterval(ticker);audio.current?.error();setStopped(5);setError(e.message);if(e.status&&e.status<500){localStorage.removeItem(PENDING_KEY);setPending(false);}}
  finally{clearInterval(ticker);audio.current?.stopSpin();setBusy(false);lock.current=false;}
 }
 const playing=musicEnabled&&audioStarted&&!muted;

 return <>
  <Palette/><Winter/>
  <header className="topbar">
   <img src="./clinico-brand.png" alt="CLINICO 科林集团"/>
   <nav aria-label="游戏设置">
    {demoEnabled&&<button className="demo-button" disabled={busy||pending} onClick={demo?close:()=>setPanel('effects')}>✦ {demo?'结束预演':'特效预演'}</button>}
    <button disabled={busy||!!demo} onClick={()=>setPanel('rules')}><Icon name="info"/>玩法</button>
    <button aria-pressed={playing} aria-label={playing?'关闭音乐':'开启音乐'} title={playing?'关闭音乐':'开启音乐'} onClick={toggleMusic}><Icon name="music"/><span>音乐</span></button>
    <button disabled={!!demo||busy} aria-label="音量设置" title="音量设置" onClick={()=>setPanel('sound')}><Icon name={muted?'mute':'sound'}/></button>
    {document.fullscreenEnabled&&<button aria-label={fullscreen?'退出全屏':'全屏'} title={fullscreen?'退出全屏':'全屏'} onClick={toggleScreen}><Icon name={fullscreen?'shrink':'full'}/></button>}
   </nav>
  </header>
  <AutoFitStage>
   <main className={'game '+(effect||'')}>
    <div className="hero">
     <div className="kicker">MERRY CHRISTMAS</div>
     <h1><Holly/>圣诞四果汤盲盒<Holly/></h1>
     {effect==='soup'&&result?<p className="luck-banner">✦　{result.luck}　✦</p>:<p>四味小料 <b>✦</b> 一签好运</p>}
    </div>
    <div className={'console'+(busy?' running':'')}>
     <button className="lever" aria-label="拉动拉霸把手" disabled={busy||!!demo} onClick={()=>spin()}><i/></button>
     <section className="machine" aria-label="五轴圣诞拉霸机">
      <Lights/>
      <div className="frame">
       <div className="reels" aria-busy={busy}>
        {[...GROUPS,'好运祝福'].map((title,i)=><div key={title} className={'reel'+(busy?(i>=stopped?' rolling':' landed'):'')} style={{'--index':i} as React.CSSProperties}>
         <span className="category"><span>{title.slice(0,2)}</span><span>{title.slice(2)}</span></span>
         <div className="art"><SymbolArt n={symbols[i]}/></div>
         <strong>{texts[i]}</strong>
        </div>)}
       </div>
      </div>
      <div className="controls">
       <span aria-hidden="true">✦</span>
       <button className="spin" disabled={busy} onClick={demo?close:()=>spin()}>
        {!busy&&<i aria-hidden="true"/>}
        {busy?effect==='win'?'五连好运！':'正在调配…':demo?'结束预演':pending?'恢复本次结果':result?'再开一盒':'拉一下，开盲盒'}
       </button>
       <span aria-hidden="true">✦</span>
      </div>
     </section>
    </div>
    <aside className="ticket" aria-live="polite">
     <section className="recipe">
      <DrinkIllustration ingredients={result?.ingredients||['玫瑰花碎','红豆','芋圆','芒果']}/>
      <div>
       <h2>{busy?'正在调配四果汤…':demo?'配方特效预演':result?<>我的四果汤 <em>#{String(result.number).padStart(3,'0')}</em></>:'我的圣诞四果汤'}</h2>
       <p>{result?result.ingredients.map((name,i)=><span key={name} style={{animationDelay:(.58+i*.13)+'s'}}>{i?' + ':''}{name}</span>):busy?'小料即将揭晓，请稍候':pending?'点击恢复，查看上次的抽取结果':'开盲盒，揭晓你的专属配方'}</p>
       <small>{result?<b>✦ {result.luck} ✦</b>:'四果汤示意图，以现场制作为准'}</small>
      </div>
     </section>
     <section className="award">
      <Badge/>
      <div><h2>{result?.win?'已获得科林纪念徽章':'科林纪念徽章'}</h2>
       <p>{result?.win?'五个图案相同，恭喜中奖！':'五个图案相同，即可获得'}</p>
       <small>平均中奖率 <b>25%</b> · {demoEnabled?"本机":"全场"}每 3～5 抽 1 枚</small>
      </div>
     </section>
    </aside>
    <footer role={error?'alert':'status'}>
     {demo?'✦　特效预演 · 不计入抽取　✦':error?<button onClick={()=>refresh().then(()=>setError('')).catch(e=>setError(e.message))}>{error} 点击重试</button>:
      <>✦　{snapshot?<>已送出 <b>{snapshot.awarded}</b> 枚纪念徽章</>:'正在连接圣诞小屋…'}　✦</>}
    </footer>
   </main>
  </AutoFitStage>
  {effect==='soup'&&<Particles/>}
  {panel==='effects'&&demoEnabled&&<Overlay title="特效预演" close={close}>
   <h2>特效预演</h2>
   <p>选一种效果直接体验。预演不会增加抽取次数，结束后会恢复原来的配方。</p>
   <div className="demo-actions"><button className="primary" onClick={()=>spin('soup')}>配方揭晓</button><button className="primary" onClick={()=>spin('win')}>中奖庆典</button></div>
  </Overlay>}
  {panel==='rules'&&<Overlay title="游戏玩法" close={close}><Rules/></Overlay>}
  {panel==='sound'&&<Overlay title="音量设置" close={close}>
    <h2>音量设置</h2>
    <label>背景音乐 <output>{Math.round(musicVolume*100)}%</output><input type="range" value={Math.round(musicVolume*100)} onChange={e=>{unlockSound();setMusicVolume(+e.target.value/100)}}/></label>
    <label>拉霸与中奖音效 <output>{Math.round(effectsVolume*100)}%</output><input type="range" value={Math.round(effectsVolume*100)} onChange={e=>{unlockSound();setEffectsVolume(+e.target.value/100)}}/></label>
    <button className="primary" onClick={()=>{unlockSound();setMuted(!muted)}}>{muted?'开启声音':'静音全部声音'}</button>
  </Overlay>}
  {panel==='prize'&&result&&<PrizeShow draw={result} preview={!!demo} close={close}/>}
 </>
}
