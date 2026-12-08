import { useId } from 'react';
export const BASE_PALETTES:Record<string,[string,string]> = {'牛奶':['#fff7e6','#e9d8b5'],'矿泉水':['#effaff','#b8d9e0'],'气泡水':['#f4feff','#b2d9dc']};
export const SYRUP_PALETTES:Record<string,[string,string]> = {'薄荷糖浆':['#68b68b','#328d65'],'草莓糖浆':['#ed8090','#b83354'],'香草糖浆':['#f6dfaa','#c29750'],'太妃糖浆':['#c99860','#8b542e']};
export function DrinkIllustration({ingredients}:{ingredients?:string[]}) {
 const id=useId().replace(/:/g,'');const k=(v:string)=>`${id}-${v}`;
 const [base,add,syrup,top]=ingredients||['牛奶','珍珠','香草糖浆','可可粉'];
 const milk=base==='牛奶',fizzy=base==='气泡水',pearl=add==='珍珠',coconut=add==='椰果',rose=top==='玫瑰碎';
 const [light,dark]=BASE_PALETTES[base]||BASE_PALETTES['牛奶'];const [tint,deep]=SYRUP_PALETTES[syrup]||SYRUP_PALETTES['香草糖浆'];
 const desc=`${base}、${add}、${syrup}、${top}饮品效果示意`;
 return <svg className="drink-illustration" viewBox="0 0 280 300" role="img" aria-label={ingredients?desc:'特调饮品效果示意，等待抽取'} data-base={base} data-add={add} data-syrup={syrup} data-topping={top}>
  <title>{desc}</title><defs>
   <linearGradient id={k('glass')} x1="0" x2="1"><stop stopColor="#a8c8cc" stopOpacity=".45"/><stop offset=".12" stopColor="#ffffff" stopOpacity=".8"/><stop offset=".42" stopColor="#ffffff" stopOpacity=".14"/><stop offset=".87" stopColor="#ffffff" stopOpacity=".7"/><stop offset="1" stopColor="#83a7b2" stopOpacity=".6"/></linearGradient>
   <linearGradient id={k('liquid')} x1="0" y1="0" x2="0" y2="1"><stop stopColor={light}/><stop offset=".42" stopColor={milk?light:tint} stopOpacity={milk?1:.68}/><stop offset="1" stopColor={milk?dark:deep} stopOpacity={milk?1:.8}/></linearGradient>
   <linearGradient id={k('swirl')} x1="0" y1="0" x2="0" y2="1"><stop stopColor={tint} stopOpacity=".15"/><stop offset=".7" stopColor={tint} stopOpacity=".8"/><stop offset="1" stopColor={deep}/></linearGradient>
   <radialGradient id={k('pearl')} cx=".3" cy=".22"><stop stopColor="#aa8065"/><stop offset=".4" stopColor="#5c3527"/><stop offset="1" stopColor="#281a18"/></radialGradient>
   <linearGradient id={k('straw')} x1="0" x2="1"><stop stopColor="#b15f38"/><stop offset=".5" stopColor="#e1ad78"/><stop offset="1" stopColor="#98603c"/></linearGradient>
   <radialGradient id={k('saucer')}><stop stopColor="#ffeec1"/><stop offset=".85" stopColor="#ce9d52"/><stop offset="1" stopColor="#f3d59a"/></radialGradient>
   <clipPath id={k('clip')}><path d="M61 59Q140 36 219 59L204 246Q140 272 76 246Z"/></clipPath>
   <filter id={k('shadow')} x="-50%" y="-30%" width="200%" height="180%"><feDropShadow dx="0" dy="7" stdDeviation="6" floodColor="#765026" floodOpacity=".18"/></filter>
  </defs>
  <ellipse cx="142" cy="275" rx="88" ry="11" fill="#634d2b" opacity=".13"/>
  <ellipse cx="140" cy="265" rx="84" ry="14" fill={`url(#${k('saucer')})`} stroke="#d2a35b" strokeWidth="1.5"/>
  <ellipse cx="140" cy="262" rx="70" ry="9" fill="none" stroke="#fff2ce" strokeWidth="1.5"/>
  <g filter={`url(#${k('shadow')})`}>
   <path d="M59 51Q140 30 221 51L205 248Q140 276 75 248Z" fill={`url(#${k('glass')})`} stroke="#d5c9af" strokeWidth="1.5"/>
   <g clipPath={`url(#${k('clip')})`}>
    <path d="M57 71Q140 44 223 71L205 250Q140 272 75 250Z" fill={`url(#${k('liquid')})`}/>
    <path d="M64 133C112 84 164 189 211 127L206 249Q140 274 75 249Z" fill={`url(#${k('swirl')})`} opacity={milk?.48:.6}/>
    <path d="M68 111C105 175 169 104 214 171M72 180C119 145 159 219 210 181" stroke={tint} strokeWidth="10" fill="none" opacity={milk?.32:.16}/>
    {!milk&&[0,1,2,3,4].map(i=><g key={i} transform={`translate(${84+i%3*34} ${85+Math.floor(i/3)*37}) rotate(${i*13-15})`} opacity=".55"><rect width="27" height="26" rx="5" fill="#fbffff" stroke="#ffffff" strokeWidth="2"/><path d="m4 5 18-1M5 8v11" fill="none" stroke="#ffffff" strokeWidth="2"/></g>)}
    {fizzy&&Array.from({length:23},(_,i)=><circle key={i} cx={83+(i*37)%111} cy={80+(i*43)%145} r={1.5+i%4} fill="#ffffff" fillOpacity=".3" stroke="#ffffff" strokeOpacity=".8" strokeWidth="1"/>)}
    <g data-layer="topping-in-cup">{Array.from({length:21},(_,i)=>{const x=86+(i*29)%111,y=210+(i*17)%36;return pearl?<g key={i}><circle cx={x} cy={y} r={6.5+i%2} fill={`url(#${k('pearl')})`}/><ellipse cx={x-2} cy={y-3} rx="1.5" ry="1" fill="#e6c1a1" opacity=".65"/></g>:coconut?<g key={i} transform={`translate(${x-5} ${y-4}) rotate(${i*17})`}><rect width="12" height="10" rx="2" fill="#fff6d1" stroke="#c6b78b" strokeWidth=".6"/><path d="M2 2h7" stroke="#ffffff" strokeWidth="1.5"/></g>:<g key={i} transform={`translate(${x} ${y}) rotate(${i*29})`}><ellipse rx="4.5" ry="7" fill={i%2?'#863e35':'#b65845'}/><path d="M0-3v5" stroke="#dbad7f" strokeWidth="1.1"/></g>})}</g>
   </g>
   <path d="M197 25 164 156" stroke="#77452d" strokeWidth="8" strokeLinecap="round"/>
   <path d="M195 25 162 156" stroke={`url(#${k('straw')})`} strokeWidth="5" strokeLinecap="round"/>
   <ellipse cx="140" cy="60" rx="79" ry="17" fill={milk?'#fff9ef':light} stroke="#d0c4ab" strokeWidth="1.4"/>
   <ellipse cx="140" cy="59" rx="69" ry="12" fill={milk?'#fffdf4':tint} fillOpacity={milk?1:.33}/>
   {rose?<g data-layer="rose-petals">{Array.from({length:23},(_,i)=><path key={i} d="M-5 0Q-2-7 4-4L6 1Q0 7-5 0Z" fill={['#b84764','#d16b7d','#99364f','#e8a1a8'][i%4]} transform={`translate(${91+(i*29)%98} ${53+(i*7)%12}) rotate(${i*47}) scale(${.65+i%3*.15})`} opacity=".95"/>)}</g>:<g data-layer="cocoa-powder">{Array.from({length:110},(_,i)=>{const a=i*2.39996,r=Math.sqrt((i+.5)/110);return <circle key={i} cx={140+Math.cos(a)*r*52} cy={58+Math.sin(a)*r*8} r={.55+i%3*.23} fill={i%3?'#8a4f2c':'#b98550'} opacity=".87"/>})}</g>}
   <path d="M68 67 82 239" fill="none" stroke="#ffffff" strokeWidth="5" opacity=".65" strokeLinecap="round"/>
   <path d="m211 73-12 158" fill="none" stroke="#ffffff" strokeWidth="2" opacity=".55" strokeLinecap="round"/>
   <path d="M77 251q63 23 126-1" fill="none" stroke="#ffffff" strokeWidth="3" opacity=".65"/>
  </g>
  <g transform="translate(45 264)"><path d="m0 0-19-20 10 1-2-12 14 11L7-33l8 21 12-3L17 0Z" fill="#2b6e45" stroke="#c4a45e" strokeWidth=".7"/><path d="m0 0 9-19" stroke="#d9c18b" fill="none"/>{[[-3,-2],[6,4],[11,-3]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="4.5" fill="#a52638" stroke="#df8b63" strokeWidth=".6"/>)}</g>
  <path d="m230 105 3 9 9 3-9 3-3 9-3-9-9-3 9-3Z" fill="#d7ae5b"/>
 </svg>;
}
