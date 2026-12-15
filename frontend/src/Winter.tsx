import {memo} from 'react';

// Fixed coordinates keep the snow, lights and village still when the reels change.
function Chalet({x,y,size,red=false}:{x:number;y:number;size:number;red?:boolean}){
 return <g transform={`translate(${x} ${y}) scale(${size})`}>
  <path d="M-69 -19H67L78 5H-79Z" fill="#75b8be" opacity=".5"/>
  <path d="M-57 0V-52L-18 -99 20 -52V0Z" fill={red?'#a44130':'#96603e'}/>
  <path d="M20 -53H64V0H20Z" fill="#663635"/>
  <path d="M-18 -99H34L72 -49H19Z" fill="#80b6bc"/>
  <path d="M20 -87v-24h13v28" fill="#9f4735"/>
  <path d="M19 -111h15" stroke="#fff7e7" strokeWidth="7" strokeLinecap="round"/>
  <path d="M-65 -46 -18 -102H35L72 -51H19L-18 -94 -61 -42Z" fill="#eef7e9" stroke="#eef7e9" strokeWidth="6" strokeLinejoin="round"/>
  <path d="M-63 -49 -18 -100 22 -50H69" fill="none" stroke="#734133" strokeWidth="5"/>
  {[-39,-1,42].map(t=><g key={t} transform={`translate(${t} -30)`}>
    <circle r="35" fill="url(#warm)"/>
    <rect x="-9" y="-13" width="18" height="26" rx="1" fill="#ffdd78" stroke="#5e3426" strokeWidth="3"/>
    <path d="M0 -13V13M-9 0H9" stroke="#bc642e" strokeWidth="2"/><path d="M-11 14H11" stroke="#fffae1" strokeWidth="4" strokeLinecap="round"/>
  </g>)}
  <circle cx="-18" cy="-66" r="8" fill="#ffdd78" stroke="#673833" strokeWidth="3"/>
  <path d="M-26 -66h16m-8 -8v16" stroke="#8c4228" strokeWidth="2"/>
  <path d="M-77 4 Q-56 -10 -31 -5T15 -5T80 2" fill="#e1f5f2"/>
 </g>
}

function Fir({x,y,s,lit=false}:{x:number;y:number;s:number;lit?:boolean}){
 return <g transform={`translate(${x} ${y}) scale(${s})`}>
  <path d="M-6 3h12v-62H-6Z" fill="#493426"/>
  {[1,.83,.68,.55,.41,.29].map((t,i)=><g key={i} transform={`translate(0 ${-16-i*35}) scale(${t})`}>
   <path d="M0 -145Q32 -60 92 -14L63 -16 71 0 31 -8 38 4 2 -2 -45 7 -40 -6 -79 2 -65 -15 -94 -13Q-27 -72 0 -145" fill="url(#needles)"/>
   <path d="M0 -145Q28 -72 89 -24Q66 -19 52 -28Q32 -22 21 -31Q-12 -17 -37 -28Q-57 -21 -88 -25Q-35 -65 0 -145" fill="#a3d5d6"/>
   <path d="M0 -145Q30 -68 89 -24Q58 -25 42 -39Q22 -32 11 -42Q-12 -27 -33 -36Q-62 -26 -88 -25Q-35 -65 0 -145" fill="#eaf8f2"/>
   {lit&&Array.from({length:6},(_,j)=><g key={j} transform={`translate(${-63+j*25} ${-16+Math.sin(j*.8)*8})`}>
    <circle r="24" fill="url(#warm)"/><circle r="3.2" fill={j%3===0?'#ff6146':'#fff7a2'}/>
   </g>)}
  </g>)}
 </g>
}

export const Winter=memo(function Winter(){
 return <div className="winter" aria-hidden="true">
  <svg className="village" viewBox="0 0 1600 750" preserveAspectRatio="none">
   <defs>
    <radialGradient id="warm"><stop stopColor="#ffbd46" stopOpacity=".85"/><stop offset="1" stopColor="#ffae26" stopOpacity="0"/></radialGradient>
    <linearGradient id="needles" x2="0" y2="1"><stop stopColor="#258477"/><stop offset="1" stopColor="#063c40"/></linearGradient>
    <linearGradient id="drift" x2="0" y2="1"><stop stopColor="#effcf7"/><stop offset="1" stopColor="#8dc3d0"/></linearGradient>
    <linearGradient id="night" x2="0" y2="1"><stop stopColor="#123e43" stopOpacity="0"/><stop offset="1" stopColor="#032c38" stopOpacity=".82"/></linearGradient>
   </defs>
   <path d="M0 302Q167 384 252 339T570 386L1330 425Q1570 295 1600 312V750H0Z" fill="#377879"/>
   {Array.from({length:58},(_,i)=><path key={i} transform={`translate(${i*29} ${483+Math.sin(i*.4)*25}) scale(${.4+(i*11)%13/29})`} d="M0 -196 -34 -104 -24 -109 -54 -45 -38 -52 -65 0H65L38 -52 54 -45 24 -109 34 -104Z" fill="#155459"/>)}
   <path d="M0 387Q206 477 386 450L1180 460Q1460 468 1600 380V755H0Z" fill="#8abab9"/>
   <Chalet x={194} y={461} size={.83}/><Fir x={102} y={470} s={.68}/>
   <Chalet x={1440} y={459} size={.85} red/><Fir x={1510} y={454} s={.82}/>
   <path d="M0 490 Q95 427 285 498T1600 442V750H0Z" fill="url(#drift)"/>
   <Chalet x={64} y={534} size={1.13} red/><Chalet x={1567} y={529} size={1.38}/>
   <path d="M0 517Q80 548 204 514Q646 459 1290 580Q1454 562 1600 505V750H0Z" fill="url(#drift)"/>
   <Fir x={184} y={589} s={1.09} lit/><Fir x={1430} y={592} s={.96} lit/>
   <path d="M0 553Q145 604 386 578T1119 584T1600 557V750H0Z" fill="url(#drift)"/>
   <Fir x={-8} y={698} s={1.69} lit/><Fir x={1600} y={671} s={1.53} lit/>
   <Fir x={142} y={719} s={.78}/><Fir x={1460} y={718} s={.84}/>
   <path d="M0 669Q180 649 395 713L1140 713Q1459 661 1600 678V750H0Z" fill="url(#drift)"/>
   <path d="M0 573H1600V750H0Z" fill="url(#night)"/>
  </svg>
  <svg className="stars" width="100%" height="100%">
   {Array.from({length:180},(_,i)=><circle key={i} cx={`${(i*47.7)%100}%`} cy={`${(i*i*.309+i*33)%100}%`} r={.65+i%5*.31} fill="white" opacity={.25+i%6*.1}/>)}
  </svg>
  {[false,true].map(right=><svg key={String(right)} className={right?'garland right':'garland'} viewBox="0 0 500 226">
   <defs>
    <radialGradient id={right?'ruby2':'ruby'} cx=".32" cy=".26"><stop stopColor="#ffb393"/><stop offset=".25" stopColor="#fa4938"/><stop offset=".75" stopColor="#bc1229"/><stop offset="1" stopColor="#7f0e1e"/></radialGradient>
   </defs>
   <path d="M-10 90 Q204 156 480 -12" fill="none" stroke="#483b1f" strokeWidth="3"/>
   {Array.from({length:14},(_,i)=>{
    const t=(i+.25)/14;
    return <g key={i} transform={`translate(${-10+428*t+62*t*t} ${90+132*t-234*t*t}) rotate(${i%2?14:-11})`}>
     <path stroke="#926a36" strokeWidth="5" d="M0 0v8"/>
     <circle cy="12" r="32" fill="url(#warm)"/><ellipse cy="12" rx="4.5" ry="6" fill="#fff5bb"/>
    </g>
   })}
   {[[90,110,190,22],[248,90,147,15],[367,50,88,10]].map(([x,y,cy,r],i)=><g key={x}>
    <path d={`M${x} ${y} V${cy-r}`} stroke="#c69950" strokeWidth="1.4"/>
    <rect x={x-r*.25} y={cy-r-5} width={r*.5} height="9" rx="1" fill="#e3b658"/>
    <circle cx={x} cy={cy} r={r} fill={i===1?'url(#polish)':right?'url(#ruby2)':'url(#ruby)'}/>
    <path d={`M${x-r} ${cy}q${r} ${r*.63} ${r*2} 0`} fill="none" stroke="#ffe28a" strokeWidth="2"/>
   </g>)}
  </svg>)}
  <div className="snow"/>
 </div>
})
