export const MENU_VERSION='four-fruit-challenge-v4';
export const GROUPS=['花果小料','绵甜小料','趣味小料','鲜切水果'];
export const LABELS=[['玫瑰花碎','山楂碎'],['红豆','椰果'],['葡萄干','爆爆珠','芋圆'],['芒果','哈密瓜','菠萝']];
export const LUCK=['圣诞好运','快乐加满','好事成双','好运常伴'];
export const PATTERNS=['科林集团','圣诞树','圣诞铃铛','礼物盒','冬日雪花'];
export type Draw={id:string;number:number;time:string;ingredients:string[];luck:string;patterns:number[];win:boolean;round?:{kind:number;blank?:number;choice?:number}|null;menuVersion:string};
export function isCurrentRecipe(draw:Draw){return draw?.menuVersion===MENU_VERSION&&draw.ingredients?.length===4&&LABELS.every((group,i)=>group.includes(draw.ingredients[i]));}
