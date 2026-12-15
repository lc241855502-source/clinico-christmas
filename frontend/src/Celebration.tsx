import { useEffect, useRef, type CSSProperties } from 'react';
import { Badge, Icon, SymbolArt } from './Art';
import type { Draw } from './game';

type Point={x:number;y:number};
type Brush=CanvasRenderingContext2D;
const tau=2*Math.PI;
const colors=['#ffe37c','#fff7cf','#ff6964','#71ffdf','#ffc647','#ff96c2'];
const unit=(n:number)=>Math.max(0,Math.min(1,n));
const star=new Path2D('M0 -1 Q.12 -.12 .78 0 Q.12 .12 0 1 Q-.12 .12 -.78 0 Q-.12 -.12 0 -1');

function shine(ctx:Brush,x:number,y:number,size:number,fill:string){
 ctx.save();ctx.translate(x,y);ctx.scale(size,size);ctx.fillStyle=fill;ctx.fill(star);ctx.restore();
}
function aura(ctx:Brush,x:number,y:number,r:number,color:string){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,color+'00');
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
}

// Sample the whole trajectory from elapsed time, so bursts keep their rhythm on slow displays.
export function firework(ctx:Brush,age:number,x:number,y:number,r:number,color:string){
 if(age<-.38||age>1.35)return;
 ctx.save();
 ctx.globalCompositeOperation='lighter';
 if(age<0){
  const distance=r*1.8*age*age/.1444;
  for(let i=0;i<14;i++){
   ctx.globalAlpha=1-i/14;shine(ctx,x,y+distance+i*r*.043,(1-i/15)*r*.049,color);
  }
 }else{
  const progress=1-Math.exp(-3.35*age);
  const fade=unit((1.35-age)*1.24);
  ctx.globalAlpha=unit(1-4*age);aura(ctx,x,y,r*.8,color);
  for(let i=0;i<72;i++){
   const angle=i*tau/72,rad=r*(i%3===0?.58:.87+.14*Math.sin(i*123));
   const vx=Math.cos(angle)*rad,vy=Math.sin(angle)*rad;
   const tail=Math.max(0,age-.115),prev=1-Math.exp(-3.35*tail);
   const px=x+vx*progress,py=y+vy*progress+r*.32*age*age;
   ctx.globalAlpha=fade*(.76+.22*Math.sin(age*21+i));
   ctx.lineWidth=r*(i%3===0?.017:.011);
   ctx.strokeStyle=i%3===0?'#ffdf83':color;
   ctx.beginPath();ctx.moveTo(x+vx*prev,y+vy*prev+r*.32*tail*tail);
   ctx.lineTo(px,py);ctx.stroke();
   shine(ctx,px,py,r*(.013+.02*fade)*(i%6===0?1.9:1),'#fffbe0');
  }
 }
 ctx.restore();
}

function jackpot(ctx:Brush,t:number,w:number,h:number){
 const s=Math.min(w/1.4,h);
 const shows=[
  [.49,.17,.31,.205,0],[.67,.83,.27,.185,3],[1.14,.10,.59,.168,2],
  [1.24,.89,.54,.182,0],[1.67,.24,.19,.14,3],[1.90,.76,.18,.15,5],
  [2.38,.15,.42,.202,0],[2.43,.85,.4,.202,0],
 ];
 for(const [start,x,y,r,c] of shows)firework(ctx,t-start,x*w,y*h,r*s,colors[c]);
 // Two fountains, with air drag, gravity and alternating front/back faces.
 for(let i=0;i<188;i++){
  const age=t-.17-(i%17)*.042;
  if(age<=0||age>3.9)continue;
  const spread=.06+.68*((i*101)%187)/187;
  const rise=1.14+.93*((i*29)%83)/83;
  const x=w*(i%2?1:0)+(i%2?-1:1)*w*spread*(1-Math.exp(-age*1.6))+s*.03*Math.sin(age*6+i);
  const y=h*(.97-rise*age+.75*age*age);
  if(y>h+24||y< -24)continue;
  ctx.save();ctx.translate(x,y);ctx.rotate(i+age*(3+i%6));
  ctx.globalAlpha=unit((3.6-age)*1.5);
  ctx.fillStyle=colors[i%colors.length];
  const d=s*(.009+.002*(i%5));
  if(i%8===0)shine(ctx,0,0,d,'#fff0a8');
  else ctx.fillRect(-d*.45,-d*.35,d,d*.72*Math.sin(age*10+i));
  ctx.restore();
 }
}

function collect(ctx:Brush,t:number,starts:Point[],end:Point,s:number,w:number,h:number){
 // Twin sprays frame the ticket as the fourth ingredient arrives.
 const age=t-.87;
 if(age>0&&age<1.36){
  for(let i=0;i<76;i++){
   const time=age-(i%8)*.036;
   if(time<0)continue;
   const travel=(.035+.17*((i*41)%73)/73)*(1-Math.exp(-time*2.6));
   const x=i%2?travel*w:(1-travel)*w;
   const y=h*(.94-time*(.57+(i*17%43)*.018)+.82*time*time);
   const size=(6+(i%9))*s;
   ctx.globalAlpha=unit(1.45-time*1.38);
   if(i%5===0)aura(ctx,x,y,size*2,'#ffd32c');
   shine(ctx,x,y,size,i%4===0?'#fffad4':colors[i%6]);
  }
 }
 ctx.globalAlpha=1;
 starts.forEach(({x,y},i)=>{
  const age=t-i*.13;
  if(age<0||age>1.32)return;
  const color=['#ffadbc','#ffd267','#c6a2ff','#ffda55'][i];
  for(let j=18;j>=0;j--){
   const p=(age-j*.009)/.58;
   if(p<0||p>=1)continue;
   const q=p*p,arc=4*p*(1-p);
   const px=x+(end.x-x)*q+arc*(56-i*14)*s;
   const py=y+(end.y-y)*p-arc*(54+i*31)*s;
   const d=1-j/19;
   ctx.globalAlpha=d;
   if(j===0){
    aura(ctx,px,py,42*s,color);
    shine(ctx,px,py,22*s,'#fffcdf');
   }else{
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(px,py,9*s*d,0,tau);ctx.fill();
    if(j%3===0)shine(ctx,px+Math.sin(j*51)*20*s,py+Math.cos(j*9)*17*s,7*s*d,'#fff');
   }
  }
  const hit=age-.58;
  if(hit>0)for(let k=0;k<14;k++){
   const a=k*2.4+i,amp=(76+(k%5)*48)*s;
   ctx.globalAlpha=unit(1-hit/.71);
   shine(ctx,end.x+Math.cos(a)*amp*hit,end.y+(Math.sin(a)-.74)*amp*hit+260*s*hit*hit,(7+k%6)*s,k%2?color:'#ffbf24');
  }
 });
 ctx.globalAlpha=1;
}

function center(el:Element){
 const b=el.getBoundingClientRect();
 return {x:b.left+b.width/2,y:b.top+b.height/2};
}

export function Particles({prize=false}:{prize?:boolean}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current!,ctx=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  if(!ctx||reduced.matches)return;
  let frame=0,w=0,h=0,s=1,starts:Point[]=[],end:Point={x:0,y:0};
  const resize=()=>{
   const bounds=canvas.getBoundingClientRect();
   w=bounds.width;h=bounds.height;
   if(!w||!h)return;
   const ratio=Math.min(devicePixelRatio,1920/w,1200/h);
   canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
   ctx.setTransform(ratio,0,0,ratio,0,0);ctx.lineCap='round';
   if(!prize){
    starts=Array.from(document.querySelectorAll('.reel .art')).slice(0,4).map(center);
    const bowl=document.querySelector('.recipe .drink-illustration')!;
    end=center(bowl);s=bowl.getBoundingClientRect().width/166;end.y-=12*s;
   }
  };
  resize();
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  const start=performance.now();
  function paint(now:number){
   const t=(now-start)/1000;
   ctx!.clearRect(0,0,w,h);
   if(t>(prize?4.6:2.25)||reduced.matches){
    canvas.width=1;canvas.height=1;observer.disconnect();return;
   }
   if(prize)jackpot(ctx!,t,w,h);else collect(ctx!,t,starts,end,s,w,h);
   frame=requestAnimationFrame(paint);
  }
  frame=requestAnimationFrame(paint);
  return ()=>{cancelAnimationFrame(frame);observer.disconnect()};
 },[prize]);
 return <canvas className="particles" ref={ref} aria-hidden="true"/>;
}

export function PrizeShow({draw,preview,close}:{draw:Draw;preview:boolean;close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const node=ref.current!;
  node.showModal();
  return ()=>node.close();
 },[]);
 return <dialog className="jackpot" ref={ref} aria-label="恭喜获得纪念徽章" onCancel={close}>
  <div className="rays" aria-hidden="true"/>
  <Particles prize/>
  <div className="show-content">
   <div className="trophy">
    <i className="orbit"/><i className="orbit second"/>
    <Badge/>
    {Array.from({length:12},(_,i)=><span key={i} style={{'--n':i} as CSSProperties}>✦</span>)}
   </div>
   <h2>恭喜中奖！</h2>
   <div className="sash"><strong>科林纪念徽章</strong></div>
   <div className="matches" aria-label="五个相同图案">
    {draw.patterns.map((n,i)=><div key={i} style={{animationDelay:(.38+i*.115)+'s'}}><SymbolArt n={n}/></div>)}
   </div>
   <p>{preview?'仅供预演 · 不计入抽取':'第 '+draw.number+' 碗四果汤　✦　'+draw.luck}</p>
   <button className="claim" onClick={close} autoFocus>{preview?'结束预演':'收下圣诞好运'}</button>
  </div>
  <button className="close" aria-label="关闭" onClick={close}><Icon name="close"/></button>
 </dialog>
}
