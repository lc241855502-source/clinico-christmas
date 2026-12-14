import { useEffect, useRef, useState } from 'react';
import { ChristmasSound,DEFAULT_AUDIO,REVEAL_GAPS } from './Sound';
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
function SymbolArt({n}:{n:number}) {
 if(n===0)return <img className="company-logo" src="./clinico-logo.png" alt="科林集团标志"/>;
 if(n===1)return <svg viewBox="0 0 120 120" aria-label="圣诞树"><path d="M60 13 36 45h12L25 72h16L16 101h88L80 72h15L72 45h13Z" fill="#24764d" stroke="#d2a44c" strokeWidth="3"/><path d="M60 104v11" stroke="#895735" strokeWidth="10"/><path d="M42 58q20 12 38 0M32 85q25 15 57 0" fill="none" stroke="#e8c16b" strokeWidth="3"/><g fill="#c64132"><circle cx="54" cy="49" r="5"/><circle cx="72" cy="74" r="5"/><circle cx="47" cy="91" r="5"/></g><path d="m60 5 3 8 9 1-7 5 2 9-7-5-7 5 2-9-7-5 9-1Z" fill="#e8b544"/></svg>;
 if(n===2)return <svg viewBox="0 0 120 120" aria-label="圣诞铃铛"><defs><linearGradient id="bell"><stop stopColor="#ae6b16"/><stop offset=".5" stopColor="#ffe9a0"/><stop offset="1" stopColor="#c58c28"/></linearGradient></defs><g transform="rotate(17 60 60)"><path d="M48 40c-21 1-15 33-29 41q19 16 39 0C45 69 69 45 48 40Z" fill="url(#bell)" stroke="#9c681d" strokeWidth="2"/><path d="M82 40c-21 1-15 33-29 41q19 16 39 0C79 69 103 45 82 40Z" fill="url(#bell)" stroke="#9c681d" strokeWidth="2"/><circle cx="38" cy="89" r="6" fill="#a76c20"/><circle cx="73" cy="89" r="6" fill="#a76c20"/></g><path d="M60 32Q12-4 22 39q18 9 38-7Q107-4 99 39q-19 9-39-7Z" fill="#a52c35" stroke="#e8bd6b" strokeWidth="2"/><circle cx="60" cy="32" r="7" fill="#d74a41"/></svg>;
 if(n===3)return <svg viewBox="0 0 120 120" aria-label="礼物盒"><defs><linearGradient id="gift" x2="1" y2="1"><stop stopColor="#df5b4b"/><stop offset="1" stopColor="#8c1f32"/></linearGradient></defs><rect x="22" y="43" width="76" height="64" rx="5" fill="url(#gift)" stroke="#ad7e32" strokeWidth="2"/><rect x="17" y="36" width="86" height="20" rx="4" fill="#d94d40" stroke="#edbf64" strokeWidth="2"/><path d="M60 37C4 36 41-8 60 36 83-7 115 36 60 37Z" fill="none" stroke="#dba846" strokeWidth="9"/><path d="M55 37h11v71H55Z" fill="#e6b85e"/><path d="m38 72 2 5 5 1-4 3 1 5-4-3-5 3 1-5-4-3 6-1Z" fill="#f2d394"/></svg>;
 return <svg viewBox="0 0 120 120" aria-label="冬日雪花"><g stroke="#5eafc0" strokeWidth="6" strokeLinecap="round" fill="none">{[0,60,120,180,240,300].map(a=><g key={a} transform={`rotate(${a} 60 60)`}><path d="M60 60V12m0 20L47 22m13 10 13-10M60 46 48 38m12 8 12-8"/></g>)}</g><circle cx="60" cy="60" r="9" fill="#d2eced" stroke="#d6af55" strokeWidth="3"/></svg>;
}
function Coin({n,label,spinning=false}:{n:number;label:string;spinning?:boolean}) {return <div className={`coin ${spinning?'spinning':''}`}><div className="coin-inner"><SymbolArt n={n}/></div><span className="coin-label">{label}</span></div>;}

export default function Home(){
 const [snapshot,setSnapshot]=useState<Snapshot|null>(null),[error,setError]=useState('');
 const [busy,setBusy]=useState(false),[result,setResult]=useState<Draw|null>(null);
 const [symbols,setSymbols]=useState([0,1,2,3,4]),[texts,setTexts]=useState(['玫瑰花碎','红豆','芋圆','芒果','圣诞好运']);
 const [stopped,setStopped]=useState(5),[winModal,setWinModal]=useState(false),[pending,setPending]=useState(false);
 const [muted,setMuted]=useState(false),[musicEnabled,setMusicEnabled]=useState(true),[audioStarted,setAudioStarted]=useState(false);
 const [musicVolume,setMusicVolume]=useState(DEFAULT_AUDIO.music),[effectsVolume,setEffectsVolume]=useState(DEFAULT_AUDIO.effects);
 const audio=useRef<ChristmasSound|null>(null),lock=useRef(false);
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
 function toggleMusic(){unlockSound();setMusicEnabled(audioStarted?!musicEnabled:true);}
 async function spin(){
  if(lock.current)return;lock.current=true;setBusy(true);setError('');setWinModal(false);setResult(null);setStopped(0);unlockSound();audio.current?.startSpin();
  const id=localStorage.getItem(PENDING_KEY)||crypto.randomUUID();localStorage.setItem(PENDING_KEY,id);setPending(true);
  const ticker=setInterval(()=>{setSymbols(Array.from({length:5},()=>Math.floor(Math.random()*5)));setTexts([...LABELS.map(group=>group[Math.floor(Math.random()*group.length)]),LUCK[Math.floor(Math.random()*LUCK.length)]]);},90);
  try{
   const data=await api('draw',{id});const draw:Draw=data.draw;
   await new Promise(r=>setTimeout(r,1300));clearInterval(ticker);
   for(let i=0;i<5;i++){setSymbols(previous=>previous.map((v,j)=>j===i?draw.patterns[i]:v));setTexts(previous=>previous.map((v,j)=>j===i?[...draw.ingredients,draw.luck][i]:v));setStopped(i+1);audio.current?.reveal(i);await new Promise(r=>setTimeout(r,REVEAL_GAPS[i]));}
   setResult(draw);localStorage.setItem(LAST_KEY,JSON.stringify(draw));localStorage.removeItem(PENDING_KEY);setPending(false);
   if(draw.win){audio.current?.jackpot();setWinModal(true);}else audio.current?.ordinaryResult();
   refresh().catch(()=>{});
  }catch(e:any){clearInterval(ticker);audio.current?.error();setStopped(5);setError(e.message);if(e.status&&e.status<500){localStorage.removeItem(PENDING_KEY);setPending(false);}}
  finally{clearInterval(ticker);audio.current?.stopSpin();setBusy(false);lock.current=false;}
 }
 return <>
 <div className="topbar"><a className="brand-small" href="#" onClick={e=>e.preventDefault()}>CLINICO <span>科林集团</span></a><div className="top-actions"><span className="draw-rate">徽章随机惊喜 · 约25%</span><button className="music-toggle" aria-pressed={musicEnabled&&audioStarted} onClick={toggleMusic}>{audioStarted?(musicEnabled?'♫ 音乐开':'♪ 音乐关'):'♫ 开启音乐'}</button><button aria-label={muted?'开启声音':'静音全部声音'} onClick={()=>{unlockSound();setMuted(!muted);}}>{muted?'静音中':'声音开'}</button><details className="sound-settings"><summary>音量</summary><div className="sound-panel"><strong>圣诞音乐与音效</strong><label>背景音乐 <output>{Math.round(musicVolume*100)}%</output><input aria-label="背景音乐音量" type="range" min="0" max="100" value={Math.round(musicVolume*100)} onChange={e=>{unlockSound();setMusicVolume(Number(e.target.value)/100);}}/></label><label>拉霸与中奖音效 <output>{Math.round(effectsVolume*100)}%</output><input aria-label="音效音量" type="range" min="0" max="100" value={Math.round(effectsVolume*100)} onChange={e=>{unlockSound();setEffectsVolume(Number(e.target.value)/100);}}/></label><p>中奖时音乐自动降低，突出庆祝音效。后面的轮盘揭晓时，音效逐步增强。</p></div></details><button onClick={()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()}>全屏</button></div></div>
 <AutoFitStage><main className="game single-screen">
  <div className="fir fir-left" aria-hidden="true">✦</div><div className="fir fir-right" aria-hidden="true">✦</div>
  <header className="hero"><img className="brand-logo" src="./clinico-brand.png" alt="CLINICO 科林集团"/><h1>圣诞<span>四果汤盲盒</span></h1><p>抽取你的专属配方 <span className="gold-star">✦</span> 收获圣诞好运</p></header>
  <div className="machine-wrap"><section className="machine" aria-label="五轴圣诞拉霸机"><div className="machine-bow" aria-hidden="true">🎀</div><div className="lights"/><div className="reels">{[...GROUPS,'好运祝福'].map((title,i)=><div className="reel" key={title}><div className="reel-title">{title}</div><Coin n={symbols[i]} label={texts[i]} spinning={busy&&stopped<=i}/><span className="reel-caption">{i===4?'一签祝福，幸运加满':'每一味，都是惊喜'}</span></div>)}</div><div className="machine-controls"><span className="small-star">✦</span><button className="spin-button" disabled={busy} onClick={spin}>{busy?'正在调配你的圣诞惊喜…':pending?'恢复本次结果':result?'再拉一次，发现新口味':'拉一下，解锁我的四果汤'}<span>YOUR CHRISTMAS FRUIT SOUP</span></button><span className="small-star">✦</span></div><div className="machine-footer">四味搭配 <span>✧</span> 一签好运</div></section><button className={`lever ${busy?'pulled':''}`} aria-label="拉动拉霸把手" disabled={busy} onClick={spin}><span/><i/></button></div>
  <div className="status-line" role={error?'alert':'status'}>{error?<>{error} <button className="text-button" onClick={()=>refresh().then(()=>setError('')).catch(e=>setError(e.message))}>重新连接</button></>:busy?'四味小料即将揭晓，听见你的圣诞好运…':pending?'有一笔结果待确认，点击按钮恢复本次结果。':`直接拉霸，随机搭配；已送出 ${snapshot?.awarded||0} 枚徽章。`}</div>
  <div className="bottom-grid">
   <section className="ingredients-card"><span className="section-label">FOUR LITTLE SURPRISES</span><h2>四果汤小料</h2><p><strong>花果</strong>　玫瑰花碎 / 山楂碎<br/><strong>绵甜</strong>　红豆 / 椰果<br/><strong>趣味</strong>　葡萄干 / 爆爆珠 / 芋圆<br/><strong>水果</strong>　芒果 / 哈密瓜 / 菠萝</p></section>
   <section className="recipe-card"><span className="section-label">YOUR CHRISTMAS RECIPE</span><h2>{result?`我的四果汤 #${String(result.number).padStart(3,'0')}`:'你的圣诞灵感，下一碗揭晓'}</h2>{result?<><p className="recipe">{result.ingredients.join(' ＋ ')}</p><p className="luck">✦ {result.luck} · {result.win?'五个同款图案，纪念徽章已解锁！':'愿你每一口都快乐。'}</p><p className="receipt-note">{result.win?'四果汤＋科林徽章，收下双份圣诞惊喜。':'四味小料，为你搭配一碗圣诞甜蜜。'}</p></>:<><p>四个轮盘各选一味，第五格送上好运祝福。</p><p className="luck">拉下把手，揭晓你的专属四果汤。</p></>}</section>
   <section className={`drink-card ${result?.win?'drink-winner':''}`} aria-live="polite"><div className="drink-heading"><span className="section-label">YOUR CHRISTMAS BOWL</span><h2>{busy?'正在调配…':result?result.win?'五同款 · 徽章已解锁':'四果汤已解锁':'下一碗，等你揭晓'}</h2></div><DrinkIllustration ingredients={result?.ingredients}/><p className="drink-caption">{result?result.ingredients[2]+' · '+result.ingredients[3]:'抽取你的专属四果汤'}</p><small>四果汤效果示意，以现场制作为准</small></section>
  </div>
  <footer className="game-foot"><div className="pattern-legend">{PATTERNS.map((label,i)=><span key={label}><span className="tiny-symbol"><SymbolArt n={i}/></span>{label}</span>)}</div><p>5个同款图案，解锁科林纪念徽章 <span>✦</span> 中奖率约25% · 徽章不限量</p></footer>
 </main></AutoFitStage>
 {winModal&&result&&<div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="恭喜获得纪念徽章"><div className="confetti" aria-hidden="true">{Array.from({length:65},(_,i)=><i key={i} style={{left:`${(i*37)%100}%`,background:['#e8bb56','#aa2836','#2a825e','#f1d99c'][i%4],animationDelay:`${(i%13)*.09}s`,transform:`rotate(${i*23}deg)`}}/>)}</div><div className="win-dialog"><div className="eyebrow">CHRISTMAS JACKPOT</div><h2>圣诞好运，五连惊喜！</h2><div className="win-medal"><SymbolArt n={0}/></div><h3>科林纪念徽章 · 已解锁</h3><p>第 {result.number} 碗专属四果汤，收下你的圣诞惊喜。</p><button autoFocus className="primary" onClick={()=>setWinModal(false)}>收下这份圣诞好运</button></div></div>}
 </>;
}
