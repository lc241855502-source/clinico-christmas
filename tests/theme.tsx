import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { DrinkIllustration } from '../frontend/src/Drink';
import { LABELS, GROUPS, PATTERNS } from '../frontend/src/game';
import { MUSIC_TEMPO } from '../frontend/src/Sound';
import { fitScale, STAGE_WIDTH, STAGE_HEIGHT } from '../frontend/src/AutoFit';
assert.deepEqual(LABELS,[['玫瑰花碎','山楂碎'],['红豆','椰果'],['葡萄干','爆爆珠','芋圆'],['芒果','哈密瓜','菠萝']]);
assert(![...GROUPS,...PATTERNS].join('').includes('周年'));
assert.equal(MUSIC_TEMPO,172);
let count=0;
for(const a of LABELS[0])for(const b of LABELS[1])for(const c of LABELS[2])for(const d of LABELS[3]){
 const html=renderToStaticMarkup(<DrinkIllustration ingredients={[a,b,c,d]}/>);
 for(const name of [a,b,c,d])assert(html.includes(`data-ingredient="${name}"`));
 assert(html.includes('四果汤效果示意'));assert(!html.includes('NaN'));assert(!html.includes('undefined'));
 count++;
}
assert.equal(count,36);
for(const [w,h] of [[2560,1080],[1920,1080],[1440,900],[1366,768],[1280,720],[1024,768],[1024,600]]){
 const bar=Math.max(50,Math.min(94,h*.078));
 const scale=fitScale(w,h-bar);assert(STAGE_WIDTH*scale<=w+.001);assert(STAGE_HEIGHT*scale<=h-bar+.001);
}
console.log('PASS: exact menu, 36 matching soup illustrations, 172 BPM, corporate branding and single-screen fit');
