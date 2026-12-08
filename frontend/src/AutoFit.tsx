import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
export const STAGE_WIDTH=1600;
export const STAGE_HEIGHT=970;
export function fitScale(width:number,height:number){return Math.max(0,Math.min(width/STAGE_WIDTH,height/STAGE_HEIGHT));}
export function AutoFitStage({children}:{children:ReactNode}) {
 const ref=useRef<HTMLDivElement>(null);const [scale,setScale]=useState(0);
 useLayoutEffect(()=>{
  const view=ref.current;if(!view)return;
  const fit=()=>setScale(fitScale(view.clientWidth,view.clientHeight));
  const observer=new ResizeObserver(fit);observer.observe(view);window.addEventListener('resize',fit);document.addEventListener('fullscreenchange',fit);fit();
  return()=>{observer.disconnect();window.removeEventListener('resize',fit);document.removeEventListener('fullscreenchange',fit);};
 },[]);
 return <div className="game-viewport" ref={ref}><div className="game-stage" style={{width:STAGE_WIDTH,height:STAGE_HEIGHT,transform:`translate(-50%, -50%) scale(${scale})`,visibility:scale?'visible':'hidden'}}>{children}</div></div>;
}
