import { memo } from 'react';
import { PATTERNS } from './game';

export function Palette(){
 return <svg width="0" height="0" aria-hidden="true" style={{position:'absolute'}}><defs>
  <filter id="white-logo" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 -1.45 1.45 0"/></filter>
  {Object.entries({
   polish:['#a54d0e','#f4ac21','#fff6a0','#ffcf4a','#dd8013','#ffca49'],
   crimson:['#ff8060','#f93438','#bf0f2a','#8f0927'],
   pine:['#48d4a1','#179666','#00805d','#005043'],
   icy:['#a8f5ff','#4cc5ee','#1682b6'],
  }).map(([id,colors])=><linearGradient key={id} id={id} x1="0" y1="0" x2={id==='polish'?1:.45} y2={id==='polish'?.16:1}>
    {colors.map((c,i)=><stop key={i} offset={i/(colors.length-1)} stopColor={c}/>)}
  </linearGradient>)}
  <radialGradient id="berry" cx=".33" cy=".24" r=".77"><stop stopColor="#ffb998"/><stop offset=".3" stopColor="#ff4930"/><stop offset="1" stopColor="#bd0925"/></radialGradient>
  <path id="spark" d="M0 -13Q1 -1 9 0Q1 1 0 13Q-1 1 -9 0Q-1 -1 0 -13" fill="#ffdc76"/>
  <path id="star" d="M0 -16 5 -5 17 -4 8 4 10 16 0 10 -10 16 -8 4 -17 -4 -5 -5Z" fill="url(#polish)" stroke="#e38b12" strokeWidth="2" strokeLinejoin="round"/>
  <g id="ribbon">
   <path d="M-3 0Q-23 -30 -38 -17Q-47 11 -30 13Q-22 15 -3 4M3 0Q23 -30 38 -17Q47 11 30 13Q22 15 3 4" fill="url(#crimson)" stroke="#bc1730" strokeWidth="2"/>
   <path d="M-5 3Q-38 -12 -35 4Q-33 15 -5 3M5 3Q38 -12 35 4Q33 15 5 3" fill="#9e0d23"/>
   <rect x="-10" y="-10" width="20" height="22" rx="7" fill="url(#berry)" stroke="#c8112d"/>
  </g>
  <g id="bell">
    <path d="M-24 14Q-14 0 -17 -14C-17 -43 17 -43 17 -14Q14 0 24 14Z" fill="url(#polish)" stroke="#cd780f" strokeWidth="2"/>
    <path d="M-17 3Q0 -3 17 3" stroke="#bc5913" fill="none" strokeWidth="3"/>
    <ellipse cy="16" rx="24" ry="7" fill="#903d13" stroke="#f7ac2b" strokeWidth="4"/>
    <circle cy="22" r="7" fill="url(#polish)" stroke="#b26515"/>
  </g>
 </defs></svg>
}

export function Holly(){
 return <svg className="holly" viewBox="0 0 100 85" aria-hidden="true">
  {[0,55,-52].map(a=><g key={a} transform={`translate(70 49) rotate(${a})`}>
   <path d="M0 0Q-16 -3 -17 -18Q-33 -10 -49 -24Q-47 -9 -66 -5Q-51 0 -53 15Q-35 6 -30 16Q-18 3 0 0Z" fill="url(#pine)" stroke="#84d499" strokeWidth="1.6"/>
   <path d="M0 0Q-29 2 -54 -4" fill="none" stroke="#adde88" strokeWidth="2"/>
  </g>)}
  {[[49,44],[64,30],[70,53]].map(([x,y])=><circle key={x} cx={x} cy={y} r="13" fill="url(#berry)" stroke="#aa1b28"/>)}
 </svg>
}

export const SymbolArt=memo(function SymbolArt({n}:{n:number}){
 if(n===0)return <img className="company-logo" src="./clinico-logo.png" alt="科林集团标志"/>;
 return <svg viewBox="0 0 120 120" aria-label={PATTERNS[n]} role="img">
  {n===1?<g>
   <rect x="50" y="86" width="20" height="29" rx="4" fill="#a44e20"/>
   {[1,.78,.56].map((s,i)=><g key={i} transform={`translate(60 ${94-i*23}) scale(${s})`}>
    <path d="M0 -65Q18 -32 49 -4Q55 6 43 8Q0 18 -43 8Q-55 6 -49 -4Q-18 -32 0 -65" fill="url(#pine)" stroke="#06624a" strokeWidth="2"/>
    <path d="M-42 -11 Q-12 4 37 -15" stroke="#ffd456" strokeWidth="4" fill="none"/>
   </g>)}
   {[[41,52],[76,72],[36,92],[85,94],[59,79]].map(([x,y],i)=><circle key={x} cx={x} cy={y} r="6" fill={i===3?'url(#polish)':'url(#berry)'}/>)}
   <use href="#star" transform="translate(60 18) scale(.9)"/>
  </g>:n===2?<g>
    <use href="#bell" transform="translate(38 71) rotate(26) scale(1.23)"/>
    <use href="#bell" transform="translate(82 71) rotate(-26) scale(1.23)"/>
    <path d="M60 33 34 66 47 63 52 71 60 40 78 68 80 57 92 58Z" fill="url(#crimson)"/>
    <use href="#ribbon" transform="translate(59 34) rotate(-6) scale(1.05)"/>
  </g>:n===3?<g transform="rotate(-8 60 60)">
    <path d="M57 40Q21 39 24 22Q34 3 57 37M60 40Q100 38 96 21Q84 3 60 40" fill="none" stroke="#e68d0d" strokeWidth="11"/>
    <path d="M57 38Q21 37 24 20Q34 1 57 35M60 38Q100 36 96 19Q84 1 60 38" fill="none" stroke="#ffce38" strokeWidth="7"/>
    <rect x="18" y="44" width="84" height="65" rx="7" fill="url(#crimson)"/>
    <path d="M18 53H102V66H18Z" fill="#890018" opacity=".5"/>
    <rect x="12" y="36" width="96" height="23" rx="5" fill="url(#crimson)" stroke="#c4282c" strokeWidth="1.5"/>
    <rect x="49" y="34" width="21" height="75" rx="2" fill="url(#polish)"/>
    <use href="#spark" x="34" y="82"/><use href="#spark" x="86" y="93"/>
  </g>:<g strokeLinecap="round" strokeLinejoin="round" fill="none">
   {['#1879a8','url(#icy)','#c2f3ff'].map((c,i)=><g key={c} stroke={c} strokeWidth={[9,7,1.5][i]} transform={`translate(0 ${2-i*1.5})`}>
    {[0,60,120,180,240,300].map(a=><path key={a} transform={`rotate(${a} 60 60)`} d="M60 60V8M45 15 60 30 75 15M44 33 60 48 76 33"/>)}
   </g>)}
   <circle cx="60" cy="60" r="9" fill="url(#polish)" stroke="#fffbcd" strokeWidth="3"/>
  </g>}
 </svg>
})

export function Badge(){
 return <svg className="badge" viewBox="0 0 112 124" aria-hidden="true">
   <path d="M30 65 10 119 31 112 43 124 62 68M48 74 70 124 82 111 104 118 81 59" fill="url(#crimson)"/>
   <path d="M43 78 29 111M71 78 85 112" stroke="#ffd76e" strokeWidth="3"/>
   <circle cx="56" cy="51" r="48" fill="url(#polish)" stroke="#d18621" strokeWidth="2"/>
   <circle cx="56" cy="51" r="40" fill="#fff5cc" stroke="#ad5d11" strokeWidth="2"/>
   <circle cx="56" cy="51" r="35" fill="#fff6cd" stroke="#dda359" strokeWidth="2" strokeDasharray="2 4"/>
   <use href="#star" transform="translate(56 50) scale(1.52)"/>
 </svg>
}

const paths={
 music:'M9 18V5l12-2v13M9 9l12-2M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
 full:'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6',
 shrink:'M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12 12 14M12 17v.2',
 close:'M6 6 18 18M6 18 18 6',
}
export function Icon({name}:{name:keyof typeof paths}){
 return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}
