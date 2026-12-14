import { useId } from 'react';
export const FRUIT_COLORS:Record<string,[string,string]>={'芒果':['#ffc64d','#ee922c'],'哈密瓜':['#d6e99a','#9bbf61'],'菠萝':['#fce77c','#e6bb3e']};
export function DrinkIllustration({ingredients}:{ingredients?:string[]}) {
 const id=useId().replace(/:/g,'');const key=(value:string)=>`${id}-${value}`;
 const [garnish,sweet,chewy,fruit]=ingredients||['玫瑰花碎','红豆','葡萄干','芒果'];
 const [light,dark]=FRUIT_COLORS[fruit]||FRUIT_COLORS['芒果'];
 const description=`${garnish}、${sweet}、${chewy}、${fruit}四果汤效果示意`;
 const pieces=Array.from({length:12},(_,i)=>({x:74+(i*37)%131,y:122+(i*19)%56}));
 return <svg className="drink-illustration" viewBox="0 0 280 300" role="img" aria-label={ingredients?description:'圣诞四果汤效果示意，等待抽取'} data-garnish={garnish} data-sweet={sweet} data-chewy={chewy} data-fruit={fruit}>
  <title>{description}</title><defs>
   <linearGradient id={key('glass')}><stop stopColor="#a0c2bd" stopOpacity=".5"/><stop offset=".15" stopColor="#ffffff" stopOpacity=".8"/><stop offset=".6" stopColor="#ffffff" stopOpacity=".15"/><stop offset="1" stopColor="#aac3bc" stopOpacity=".65"/></linearGradient>
   <linearGradient id={key('soup')} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff3d0"/><stop offset=".6" stopColor="#f6dda5" stopOpacity=".7"/><stop offset="1" stopColor="#daba81" stopOpacity=".85"/></linearGradient>
   <radialGradient id={key('fruit')} cx=".3" cy=".25"><stop stopColor={light}/><stop offset=".7" stopColor={dark}/><stop offset="1" stopColor={dark}/></radialGradient>
   <radialGradient id={key('boba')} cx=".3" cy=".25"><stop stopColor="#fff5c5"/><stop offset=".4" stopColor="#f6b15e"/><stop offset="1" stopColor="#db803f"/></radialGradient>
   <linearGradient id={key('spoon')}><stop stopColor="#a47c37"/><stop offset=".4" stopColor="#fae8af"/><stop offset="1" stopColor="#b18c49"/></linearGradient>
   <clipPath id={key('bowl')}><path d="M41 116Q140 80 239 116L225 195Q211 248 140 250 69 248 55 195Z"/></clipPath>
   <filter id={key('shadow')} x="-50%" y="-30%" width="200%" height="180%"><feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#765026" floodOpacity=".17"/></filter>
  </defs>
  <ellipse cx="140" cy="266" rx="98" ry="13" fill="#7c6232" opacity=".12"/>
  <ellipse cx="140" cy="256" rx="99" ry="15" fill="#e7c57b" stroke="#bd9748"/>
  <ellipse cx="140" cy="252" rx="90" ry="10" fill="#fff1ca"/>
  <g filter={`url(#${key('shadow')})`}>
   <path d="M39 111Q140 72 241 111L226 195Q214 252 140 254 66 252 54 195Z" fill={`url(#${key('glass')})`} stroke="#d0c4aa" strokeWidth="2"/>
   <g clipPath={`url(#${key('bowl')})`}>
    <path d="M39 124Q140 88 241 124L225 196Q212 247 140 248 68 247 55 196Z" fill={`url(#${key('soup')})`}/>
    <g data-layer="sweet" data-ingredient={sweet}>{Array.from({length:24},(_,i)=>{const x=74+(i*29)%132,y=195+(i*17)%38;return sweet==='红豆'?<g key={i} transform={`translate(${x} ${y}) rotate(${i*31})`}><ellipse rx="5.5" ry="8" fill={i%2?'#8c4538':'#b4624c'}/><path d="M0-4v7" stroke="#d6a477" strokeWidth="1.1"/></g>:<g key={i} transform={`translate(${x-6} ${y-5}) rotate(${i*19})`}><rect width="13" height="12" rx="2" fill="#fffbe4" stroke="#cbbd91" strokeWidth=".8"/><path d="M2 3h8" stroke="#ffffff" strokeWidth="2"/></g>})}</g>
    <g data-layer="fruit-body" data-ingredient={fruit}>{pieces.slice(0,7).map(({x},i)=><circle key={i} cx={x} cy={173+i%3*14} r="12" fill={`url(#${key('fruit')})`} opacity=".9"/>)}</g>
    <path d="M51 146Q140 177 231 145L228 158Q140 189 53 157Z" fill="#ffffff" opacity=".10"/>
   </g>
   <ellipse cx="140" cy="116" rx="99" ry="32" fill="#fff4d4" stroke="#c6bca4" strokeWidth="2"/>
   <ellipse cx="140" cy="116" rx="91" ry="25" fill="#f4e0ae"/>
   <g data-layer="fruit" data-ingredient={fruit}>{pieces.map(({x,y},i)=>fruit==='芋圆'?<g key={i}><ellipse cx={x} cy={y} rx="12" ry="10" fill={i%3===0?'#efb56d':i%3===1?'#cba6df':'#efe2b4'} stroke={i%3===1?'#ad85bd':'#caa476'} strokeWidth=".7"/><ellipse cx={x-3} cy={y-3} rx="4" ry="2" fill="#ffffff" opacity=".45"/></g>:<g key={i} transform={`translate(${x} ${y}) rotate(${i*23-18})`}><path d="m-11-8 19-3 7 14-15 9-14-9Z" fill={`url(#${key('fruit')})`} stroke={dark} strokeWidth="1"/><path d="m-8-6 14-2 6 10-13 6Z" fill={light} opacity=".65"/>{fruit==='菠萝'&&<path d="m-6-4 11 9m-2-11-6 12m-3-7 12-2" stroke="#ca9d36" strokeWidth=".7"/>}</g>)}</g>
   <g data-layer="chewy" data-ingredient={chewy}>{Array.from({length:14},(_,i)=>{const x=69+(i*43)%144,y=112+(i*11)%31;return chewy==='芋圆'?<g key={i}><ellipse cx={x} cy={y} rx="10" ry="8" fill={i%2?'#cba6df':'#edb570'} stroke={i%2?'#ac83c1':'#cf9b60'} strokeWidth=".8"/><ellipse cx={x-3} cy={y-3} rx="3" ry="1.5" fill="#ffffff" opacity=".5"/></g>:chewy==='爆爆珠'?<g key={i}><circle cx={x} cy={y} r="6.5" fill={`url(#${key('boba')})`} stroke="#dc9951" strokeWidth=".7"/><circle cx={x-2} cy={y-2} r="1.6" fill="#ffffff" opacity=".8"/></g>:<g key={i} transform={`translate(${x} ${y}) rotate(${i*37})`}><ellipse rx="4.5" ry="6" fill={i%2?'#605041':'#7e5f45'}/><path d="m-1-3 2 5" stroke="#ad9071" strokeWidth=".8"/></g>})}</g>
   <g data-layer="garnish" data-ingredient={garnish}>{Array.from({length:26},(_,i)=>{const x=75+(i*31)%127,y=105+(i*13)%38;return garnish==='玫瑰花碎'?<path key={i} d="M-4 0Q-2-5 3-3L5 1Q0 5-4 0Z" fill={['#b14766','#d87a90','#a33451'][i%3]} transform={`translate(${x} ${y}) rotate(${i*41}) scale(.7)`}/>:<g key={i} transform={`translate(${x} ${y}) rotate(${i*43})`}><path d="m-3-2 5-1 2 4-5 2Z" fill="#b84b39"/><path d="m-1-1 2 1-1 2Z" fill="#e3b36e"/></g>})}</g>
   <path d="M55 136Q66 210 87 225" fill="none" stroke="#ffffff" strokeWidth="5" opacity=".65" strokeLinecap="round"/>
   <path d="M230 139q-5 53-23 77" fill="none" stroke="#ffffff" strokeWidth="2" opacity=".6" strokeLinecap="round"/>
   <path d="M80 237q60 25 119 0" fill="none" stroke="#ffffff" strokeWidth="3" opacity=".5"/>
  </g>
  <path d="m237 60-40 92" stroke="#9c7c42" strokeWidth="8" strokeLinecap="round"/>
  <path d="m236 59-40 92" stroke={`url(#${key('spoon')})`} strokeWidth="5" strokeLinecap="round"/>
  <ellipse cx="190" cy="161" rx="10" ry="18" transform="rotate(23 190 161)" fill={`url(#${key('spoon')})`} stroke="#ac8c4e"/>
  <g transform="translate(45 255)"><path d="m0 0-19-20 10 1-2-12 14 11L7-33l8 21 12-3L17 0Z" fill="#2b6e45" stroke="#c4a45e" strokeWidth=".7"/>{[[-3,-2],[6,4],[11,-3]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="4.5" fill="#a52638" stroke="#df8b63" strokeWidth=".6"/>)}</g>
  <path d="m49 81 3 9 9 3-9 3-3 9-3-9-9-3 9-3Z" fill="#d7ae5b"/>
 </svg>;
}
