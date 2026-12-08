export const GROUPS = ['饮品基底','饮品小料','风味糖浆','杯顶点缀'];
export const LABELS = [['气泡水','矿泉水','牛奶'],['珍珠','椰果','红豆'],['薄荷糖浆','草莓糖浆','香草糖浆','太妃糖浆'],['玫瑰碎','可可粉']];
export const LUCK = ['圣诞好运','快乐加满','灵感满杯','好运常伴'];
export const PATTERNS = ['周年彩虹','圣诞树','圣诞铃铛','礼物盒','冬日雪花'];
export type Ingredient = { name: string; stock: number; weight: number; enabled: boolean };
export type Config = { groups: Ingredient[][]; badgeStock: number; odds: number; paused: boolean; limit: number; blocked: string[] };
export type Draw = { id: string; number: number; time: string; ingredients: string[]; luck: string; patterns: number[]; win: boolean; drinkClaimed: boolean; badgeClaimed: boolean };
export type State = { config: Config; draws: Draw[]; auth: { salt: string; password: string; sessions: {hash:string; expires:number; role:string}[]; failures:number; lockedUntil:number }; audit: { time:string; action:string }[] };
export function initialConfig(): Config { return { groups:LABELS.map(g=>g.map(name=>({name,stock:0,weight:1,enabled:true}))), badgeStock:20,odds:20,paused:true,limit:200,blocked:[] }; }
export function random() { return crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296; }
export function allowedCombos(config: Config) {
 let combos: { indices: number[]; weight: number }[] = [{indices:[],weight:1}];
 for (const group of config.groups) {
  const next: typeof combos=[];
  for (const c of combos) for(let i=0;i<group.length;i++) {
   const v=group[i]; if(v.enabled && v.stock>0 && v.weight>0) next.push({indices:[...c.indices,i],weight:c.weight*v.weight});
  }
  combos=next;
 }
 return combos.filter(c=>!config.blocked.some(pair=>{
  const names=pair.split('|'); return names.length===2 && names.every(n=>c.indices.some((j,g)=>config.groups[g][j].name===n));
 }));
}
export function selectDraw(config:Config, count:number, id:string, rng=random):Draw {
 const combos=allowedCombos(config); if(!combos.length) throw new Error('配料不足或没有可用搭配，请联系工作人员补货。');
 const total=combos.reduce((sum,c)=>sum+c.weight,0); let point=rng()*total;
 const combo=combos.find(c=>(point-=c.weight)<0) || combos[combos.length-1];
 const win=config.badgeStock>0 && rng()*100<config.odds;
 const patterns=Array.from({length:5},()=>Math.floor(rng()*PATTERNS.length));
 if(win) patterns.fill(patterns[0]);
 else if(patterns.every(p=>p===patterns[0])) patterns[4]=(patterns[0]+1+Math.floor(rng()*(PATTERNS.length-1)))%PATTERNS.length;
 return {id, number:count+1,time:new Date().toISOString(),ingredients:combo.indices.map((j,g)=>config.groups[g][j].name), luck:LUCK[Math.floor(rng()*LUCK.length)],patterns,win,drinkClaimed:false,badgeClaimed:false};
}
export function consume(config:Config,draw:Draw) {
 for(let g=0;g<4;g++) { const item=config.groups[g].find(v=>v.name===draw.ingredients[g]); if(!item||item.stock<1) throw new Error('库存不足'); item.stock--; }
 if(draw.win) { if(config.badgeStock<1) throw new Error('徽章库存不足');config.badgeStock--; }
}
export function validateConfig(raw:any):Config {
 if(!raw || !Array.isArray(raw.groups) || raw.groups.length!==4) throw new Error('配料设置不完整');
 const integer=(v:any,max:number)=>typeof v==='number' && Number.isInteger(v) && v>=0 && v<=max;
 const groups=LABELS.map((names,g)=>{
  if(!Array.isArray(raw.groups[g])||raw.groups[g].length!==names.length) throw new Error('配料数量不匹配');
  return names.map((name,i)=>{const v=raw.groups[g][i];if(v?.name!==name||!integer(v.stock,100000)||!integer(v.weight,100)||typeof v.enabled!=='boolean') throw new Error('库存须为0–100000的整数，权重须为0–100的整数');return {name,stock:v.stock,weight:v.weight,enabled:v.enabled};});
 });
 if(!integer(raw.badgeStock,100000)||typeof raw.odds!=='number'||!Number.isFinite(raw.odds)||raw.odds<0||raw.odds>100||!integer(raw.limit,2000)||raw.limit<1||typeof raw.paused!=='boolean') throw new Error('请检查徽章库存、中奖概率与活动杯数（1–2000）');
 if(!Array.isArray(raw.blocked)||raw.blocked.length>100) throw new Error('搭配限制不正确');
 const all=LABELS.flat();const blocked=raw.blocked.map((p:any)=>{if(typeof p!=='string'||p.split('|').length!==2||!p.split('|').every(n=>all.includes(n)))throw new Error('搭配限制不正确');return p;});
 return {groups,badgeStock:raw.badgeStock,odds:raw.odds,paused:raw.paused,limit:raw.limit,blocked};
}
