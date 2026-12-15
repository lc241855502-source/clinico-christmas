export const colors=['#ef4046','#139f80','#5b81ef','#e88222','#b263ce'];
export function Gift({i}:{i:number}){
 return <svg viewBox="0 0 170 170" className="toy gift" aria-hidden="true">
  <ellipse cx="85" cy="152" rx="68" ry="10" fill="#112851" opacity=".25"/>
  <rect x="22" y="67" width="126" height="81" rx="9" fill={colors[i]} stroke="#71222a" strokeWidth="3"/>
  <path d="M24 70H146V87H24Z" fill="#310525" opacity=".27"/>
  <path d="M124 83V143H143V83Z" fill="#411329" opacity=".14"/>
  <path d="M28 91V133" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".32"/>
  <path d="M68 78h33v70H68Z" fill="url(#polish)"/>
  <use href="#spark" x="47" y="110"/><use href="#spark" x="118" y="125"/>
  <g className="lid">
   <path d="M83 50C-2 53 43-26 85 48 124-27 174 53 83 50Z" fill="none" stroke="#ab5711" strokeWidth="16" strokeLinejoin="round"/>
   <path d="M83 47C-2 50 43-29 85 45 124-30 174 50 83 47Z" fill="none" stroke="#ffce47" strokeWidth="12" strokeLinejoin="round"/>
   <rect x="14" y="49" width="142" height="32" rx="8" fill={colors[i]} stroke="#792e34" strokeWidth="3"/>
   <path d="M21 55H148" stroke="white" strokeWidth="4" opacity=".45" strokeLinecap="round"/>
   <rect x="63" y="46" width="43" height="36" rx="4" fill="url(#polish)"/>
   <use href="#star" x="85" y="48"/>
  </g>
 </svg>
}

export function Deer({i}:{i:number}){
 return <svg className="toy deer" viewBox="0 0 154 128" aria-hidden="true">
  <ellipse cx="78" cy="119" rx="57" ry="6" fill="#172f51" opacity=".26"/>
  <g stroke="#612f26" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
   <g className="strides" fill="none" strokeWidth="10">
    <path d="M51 92 38 103 30 114M64 91 68 105 62 115"/>
    <path d="M86 92 105 108 119 99M80 96 91 113"/>
   </g>
   <path d="M45 82Q3 89 11 58Q34 59 45 82" fill="#fff5c7"/>
   <path d="M95 55Q112 106 69 105C15 109 17 60 63 65Q80 66 79 50Z" fill="#ca7841"/>
   <path d="M41 88Q64 105 90 75Q98 107 65 103Q49 103 41 88" fill="#ffdfaa" stroke="none"/>
   <g fill="#ffeeb4" stroke="none"><circle cx="44" cy="76" r="3"/><circle cx="54" cy="81" r="3"/></g>
   <path d="M79 57Q40 47 48 65L26 77Q51 80 80 69" fill={colors[i]}/>
   <path d="M72 57Q82 69 103 60L107 72Q90 83 70 68Z" fill={colors[i]}/>
   <path d="M86 34Q65 18 76 5M72 17 59 9M109 29Q133 26 127 5M126 16 138 9" fill="none" strokeWidth="7"/>
   <path d="M90 38Q65 17 58 30Q62 45 82 45M112 33Q133 21 141 31Q134 48 120 45" fill="#edab73"/>
   <path d="M77 44C75 14 122 13 127 42C146 54 135 71 109 69C88 70 76 65 77 44Z" fill="#e89d60"/>
   <ellipse cx="119" cy="55" rx="18" ry="13" fill="#ffe1ac" stroke="none"/>
   <ellipse cx="132" cy="47" rx="11" ry="9" fill="url(#berry)" strokeWidth="2"/>
   <circle cx="102" cy="40" r="4" fill="#2c191a" stroke="none"/>
   <circle cx="103" cy="39" r="1.5" fill="white" stroke="none"/>
   <path d="M113 55q4 7 10 3" strokeWidth="2.5" fill="none"/>
   <ellipse cx="93" cy="51" rx="7" ry="4" fill="#fb856a" stroke="none"/>
   <circle cx="95" cy="78" r="7" fill="url(#polish)" strokeWidth="2"/>
  </g>
 </svg>
}

export function Yeti({i}:{i:number}){
 return <svg className="toy yeti" viewBox="0 0 166 167" aria-hidden="true">
  <g stroke="#1a4976" strokeWidth="3.5" strokeLinejoin="round">
   <path fill="#ffce61" d="M47 52Q9 58 26 9Q31 34 52 27M117 52Q161 58 139 9Q133 31 115 27"/>
   <path fill="#eefbff" d="M20 141Q-2 124 19 104L8 106Q11 88 25 74L16 75Q22 51 42 38L36 34Q55 22 73 21L66 9Q78 7 90 14L100 4L104 23Q143 35 149 77L141 70Q158 97 154 110L145 105Q165 126 148 146Z"/>
   <path fill="#78c4df" d="M39 70C43 44 69 47 83 51C123 36 144 83 116 95Q76 116 47 94Q35 85 39 70"/>
   <path fill="#213453" d="M67 78Q82 83 101 76Q83 111 67 78Z"/>
   <path fill="white" stroke="none" d="M72 80L82 82 76 88M91 80 98 79 94 86"/>
   {[60,106].map(x=><g key={x}><ellipse cx={x} cy="68" rx="5" ry="7" fill="#142548" stroke="none"/><circle cx={x+1} cy="66" r="2" fill="white" stroke="none"/><ellipse cx={x+(x<80?-6:6)} cy="79" rx="7" ry="4" fill="#ff989f" stroke="none"/></g>)}
   <path d="M29 101Q81 124 137 101L141 117Q103 135 27 118Z" fill={colors[i]}/>
   <path d="M106 112L134 131 121 146 92 121Z" fill={colors[i]}/>
   <path d="M4 158Q11 131 44 142Q70 117 107 141Q146 128 163 158Z" fill="#e2faff"/>
   <ellipse cx="45" cy="135" rx="17" ry="12" fill="white"/><ellipse cx="121" cy="135" rx="17" ry="12" fill="white"/>
  </g>
 </svg>
}
