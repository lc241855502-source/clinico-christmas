import {useEffect,useMemo,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {colors,Deer,Gift,Yeti} from './Toys';
import {Icon} from './Art';
import type {Draw} from './game';
import type {ChristmasSound} from './Sound';

const games=[
 {title:'圣诞拆礼局',hint:'挑一个礼盒拆开，找到金星就能赢徽章！',wait:1100,miss:'这份礼物里藏着一片雪花。',win:'拆出金星啦！'},
 {title:'驯鹿冲刺赛',hint:'点选一条跑道，为你的驯鹿加油。冲进前四名就赢！',wait:2880,miss:'小驯鹿慢了一步，这次是第五名。',win:'冲线成功！'},
 {title:'雪球打雪怪',hint:'瞄准一只小雪怪，点它投出雪球。打出金星就赢！',wait:1040,miss:'小雪怪送了你一片雪花。',win:'命中金星！'},
 {title:'极光幸运轮',hint:'按下停转按钮，指针下的格子亮出金星就赢！',wait:2140,miss:'指针停在了雪花上。',win:'幸运金星点亮了！'}
];
const indices=[0,1,2,3,4],names=['小莓','松松','蓝莓','橘子','芋头'];
const css=(values:Record<string,string|number>)=>values as CSSProperties;
function Stage({children,title,exit,locked=false,theme}:{children:ReactNode;title:string;exit:()=>void;locked?:boolean;theme:number}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const el=ref.current!;el.showModal();
  return ()=>el.close();
 },[]);
 return <dialog className={'challenge quest-'+theme} aria-label={title} ref={ref} onCancel={e=>{e.preventDefault();if(!locked)exit()}}>
  <div className="quest-bg" aria-hidden="true">
   <svg width="100%" height="100%">{Array.from({length:104},(_,i)=><circle key={i} cx={((i*61.7)%100)+'%'} cy={((i*i*.39+7)%95)+'%'} r={1+i%3*.47} fill="#fff" opacity={.23+(i%5)*.13}/>)}</svg>
   <div className="snow"/>
   <svg className="hills" viewBox="0 0 1200 200" preserveAspectRatio="none">
    <path d="M0 68Q96 8 274 90T667 95T1200 61V201H0Z" fill="#a2daeb"/>
    {[0,95,189,977,1083,1187].map((x,i)=><g key={i} transform={`translate(${x} ${100+i%2*22}) scale(${i===0||i===5?1.7:i===1||i===4?1.05:.69})`}>
     <path d="M0 -121 -35 -63 -23 -67 -56 -23 -34 -29 -68 13Q5 35 68 13L34 -29 56 -23 23 -67 35 -63Z" fill="#155766"/>
     <path d="M0 -121 -33 -67Q0 -59 33 -67ZM-24 -63 -53 -26Q0 -15 53 -26L24 -63Q0 -53 -24 -63M-35 -20 -67 10Q0 22 67 10L35 -20Q0 -10 -35 -20" fill="#ecfcff"/>
    </g>)}
    <path d="M0 115Q156 82 339 130T745 129T1200 110V201H0Z" fill="#ebfcff"/>
    <path d="M0 165Q235 139 457 172T912 163Q1100 134 1200 170V201H0Z" fill="#c7edfc"/>
   </svg>
  </div>
  {!locked&&<button className="quest-close" aria-label="关闭" onClick={exit}><Icon name="close"/></button>}
  {children}
 </dialog>
}

type Play={choice:number|null;select:(n:number)=>void;blank:number;shown:boolean};
function PrizeMark({miss}:{miss:boolean}){return <span className={'prize-mark'+(miss?' frost':'')}>{miss?'❄':'★'}</span>}
function Lineup({choice,select,shown,blank,snow}:{snow:boolean}&Play){
 return <div className={snow?'lineup hunt':'lineup presents'}>
  {indices.map(i=><button key={i} aria-label={`${i+1}号${snow?'雪怪':'礼盒'}`} disabled={choice!==null}
    style={css({'--i':i,'--tone':colors[i]})}
    className={choice===i?'chosen':choice!==null?'other':''} onClick={()=>select(i)}>
    <div className="toy-wrap">{snow?<Yeti i={i}/>:<Gift i={i}/>}</div>
    {snow&&choice===i&&<><span className="snowball"/><span className="splat"/></>}
    {shown&&<PrizeMark miss={blank===i}/>}
    <strong>{i+1}</strong>
   </button>)}
 </div>
}

function Race({choice,select,blank,shown}:Play){
 const order=useMemo(()=>{
  const finishers=indices.filter(i=>i!==blank);
  for(let i=3;i>0;i--){const j=Math.floor(Math.random()*(i+1));[finishers[i],finishers[j]]=[finishers[j],finishers[i]]}
  return [...finishers,blank];
 },[blank]);
 return <div className={'lanes'+(choice!==null?' racing':'')}>
  {indices.map(i=><button key={i} className={choice===i?'chosen':''}
   style={css({'--tone':colors[i],'--rank':choice===null?0:order.indexOf(i),'--pace':(1.73+(choice===null?0:order.indexOf(i))*.23)+'s'})}
   disabled={choice!==null} onClick={()=>select(i)} aria-label={`${i+1}号驯鹿${names[i]}`}>
    <strong>{i+1}　{names[i]}</strong><div className="track"><div className="runner"><Deer i={i}/></div></div>
    <b>{shown?'第 '+(order.indexOf(i)+1)+' 名':choice===null?'选它':choice===i?'加油！':''}</b>
   </button>)}
 </div>
}

function Wheel({choice,select,blank,shown}:Play){
 const rotor=useRef<HTMLDivElement>(null);
 const stoppedAt=useRef<number|null>(null);
 useEffect(()=>{
  if(choice!==null&&stoppedAt.current!==choice&&rotor.current){
   rotor.current.getAnimations().forEach(a=>a.cancel());
   rotor.current.style.animation='none';
   rotor.current.style.transform='rotate('+(-choice*72)+'deg)';
  }
 },[choice]);
 function stop(){
  if(choice!==null)return;
  const el=rotor.current!;
  const transform=getComputedStyle(el).transform;
  let angle=0;
  if(transform&&transform!=='none'){
   const m=new DOMMatrix(transform);
   angle=(Math.atan2(m.b,m.a)*180/Math.PI+360)%360;
  }
  const steps=Math.round(angle/72);
  const index=(5-steps%5)%5;
  el.animate?.([{transform:`rotate(${angle}deg)`},{transform:`rotate(${steps*72+720}deg)`}],
    {duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:2000,easing:'cubic-bezier(.16,.53,.24,1)',fill:'forwards'});
  stoppedAt.current=index;
  select(index);
 }
 return <div className="wheel-wrap">
  <div className="wheel-shell">
   <div className="rotor" ref={rotor}>
    {indices.map(i=><span key={i} style={css({'--angle':i*72+'deg'})}>{shown?<PrizeMark miss={i===blank}/>:<b>?</b>}</span>)}
   </div>
   <div className="hub">✦</div>
   <i className="pointer"/>
  </div>
  <button className="quest-gold stop" disabled={choice!==null} onClick={stop}>{choice===null?'停转！':shown?'揭晓！':'快停了…'}</button>
 </div>
}

type Props={ticket:Draw;sound:ChristmasSound|null;onPick:(i:number)=>Promise<Draw>;onFinish:()=>void;exit:()=>void};
export function Challenge({ticket,sound,onPick,onFinish,exit}:Props){
 const {kind}=ticket.round!,game=games[kind];
 const [chosen,setChosen]=useState<Draw|null>(null);
 const [shown,setShown]=useState(false);
 const [end,setEnd]=useState(false);
 const [waiting,setWaiting]=useState(false);
 const [failed,setFailed]=useState(false);
 const key='clinico_choice_'+ticket.id;
 const saved=localStorage.getItem(key);
 const selection=useRef<number|null>(saved===null?null:Number(saved));
 const locked=useRef(false);
 const choice=chosen?.round?.choice??null;
 const blank=chosen?.round?.blank??-1;
 const choose=async(i:number)=>{
  if(locked.current)return;
  locked.current=true;
  sound?.unlock();sound?.reveal(1);
  selection.current=i;
  localStorage.setItem(key,String(i));
  setWaiting(true);setFailed(false);
  try{
   const next=await onPick(i);
   localStorage.removeItem(key);
   setChosen(next);
  }catch(e:any){
   if(e.status===404)localStorage.removeItem(key);
   setFailed(true);locked.current=false;
  }finally{setWaiting(false)}
 };
 useEffect(()=>{
  if(!chosen)return;
  const reveal=matchMedia('(prefers-reduced-motion: reduce)').matches?180:game.wait;
  const timers=[setTimeout(()=>{setShown(true);sound?.reveal(chosen.win?4:0)},reveal),
   setTimeout(()=>{if(chosen.win)onFinish();else setEnd(true)},reveal+1260)];
  return ()=>timers.forEach(clearTimeout);
 },[chosen]);
 const props={choice,select:choose,blank,shown};
 const resume=!chosen&&!waiting&&selection.current!==null;
 return <Stage title={game.title} theme={kind} exit={exit} locked={waiting||!!chosen&&!end}>
  <div className="quest-head">
   <b>✦　五连同款 · 徽章挑战　/　0{kind+1}　✦</b>
   <h2>{game.title}</h2>
   <p aria-live="polite">{resume?'已记住你的选择':waiting?'正在确认你的选择…':shown?chosen?.win?game.win:game.miss:choice!==null?['缎带松开了…','冲呀，马上到终点！','雪球飞出去啦！','转盘正在减速…'][kind]:game.hint}</p>
  </div>
  <div className={'board'+(shown?' unveiled':'')} inert={waiting}>
   {resume?<button className="quest-gold" onClick={()=>choose(selection.current!)}>{failed?'重新连接并查看结果':'恢复挑战结果'}</button>:
    kind===1?<Race {...props}/>:kind===3?<Wheel {...props}/>:<Lineup {...props} snow={kind===2}/>}
  </div>
  <div className="quest-note">{choice===null?'每局只有一次选择　·　挑战成功即可获得徽章':shown?chosen?.win?'挑战成功　✦　赢得纪念徽章':'这次没拿到徽章，圣诞祝福送给你！':'✦　好运揭晓中　✦'}</div>
  {end&&<div className="consolation">
   <div className="snow-seal">❄</div><h3>差一点就赢了！</h3>
   <p>{game.miss}</p><p>你的四果汤已调好，愿你每一口都甜。</p>
   <button className="quest-gold" autoFocus onClick={exit}>收下我的四果汤</button>
  </div>}
 </Stage>
}
