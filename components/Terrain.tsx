import {useEffect,useRef,useState} from "react";
const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
async function heights(lat:number,lon:number,signal:AbortSignal){
 const rad=lat*Math.PI/180,x=(lon+180)/360*4096,y=(1-Math.asinh(Math.tan(rad))/Math.PI)*2048;
 const left=Math.floor(x-.5),top=Math.floor(y-.5);
 const c=document.createElement("canvas");c.width=c.height=512;const ctx=c.getContext("2d")!;
 await Promise.all([0,1,2,3].map(async i=>{
 const a=i%2,b=i>>1;
 const path="/elevation-tiles-prod/terrarium/12/"+(left+a)+"/"+(top+b)+".png";
 const r=await fetch("https://s3.amazonaws.com"+path,{signal});
 if(!r.ok)throw Error();
 const tile=await createImageBitmap(await r.blob(),{colorSpaceConversion:"none"});ctx.drawImage(tile,a*256,b*256);tile.close()
 }));
 const data=ctx.getImageData(Math.round((x-left)*256)-120,Math.round((y-top)*256)-120,241,241).data;
 return Array.from({length:121},(_,j)=>Array.from({length:121},(_,i)=>{
 const k=8*(j*241+i);return data[k]*256+data[k+1]+data[k+2]/256-32768
 }))
}
export default function Terrain({t,close}:{t:{x:number,y:number,name:string,coordinateSource:string},close:()=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),drag=useRef<number[]>([]),[grid,G]=useState<number[][]>(),[error,E]=useState(false),[retry,R]=useState(0),[view,V]=useState([-.42,.64,1]);
 useEffect(()=>{const control=new AbortController();let live=true;const timer=setTimeout(()=>control.abort(),16000);
 heights(t.x,t.y,control.signal).then(g=>{if(live)G(g)}).catch(()=>{if(live)E(true)}).finally(()=>clearTimeout(timer));
 return()=>{live=false;clearTimeout(timer);control.abort()}},[retry,t.x,t.y]);
 useEffect(()=>{const c=canvas.current;if(!c||!grid)return;
 const draw=()=>{
 const w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio,2);c.width=w*d;c.height=h*d;
 const ctx=c.getContext("2d")!;ctx.scale(d,d);
 const [angle,tilt,z]=view,s=Math.sin(angle),co=Math.cos(angle),scale=Math.min(w/102,h/72)*z;
 const step=40075017*Math.cos(t.x*Math.PI/180)/524288;
 const mid=grid[60][60],low=Math.min(...grid.flat()),range=Math.max(400,Math.max(...grid.flat())-low);
 const pts=grid.map((row,j)=>row.map((v,i)=>[w/2+scale*((i-60)*co-(j-60)*s),h*.33+scale*(((i-60)*s+(j-60)*co)*Math.sin(tilt)-(v-mid)/step*1.6*Math.cos(tilt))]));
 ctx.lineWidth=.7;
 for(let a=0;a<120;a++)for(let b=0;b<120;b++){
 const j=co<0?119-a:a,i=s<0?119-b:b,p=pts[j][i],q=pts[j][i+1],r=pts[j+1][i+1],u=pts[j+1][i],v=grid[j][i];
 const f=(v-low)/range,light=clamp((grid[j+1][i]+grid[j][i+1]-2*v)/step*18,-21,21);
 ctx.strokeStyle=ctx.fillStyle="hsl("+(172-125*f)+",32%,"+(24+46*f+light)+"%)";
 ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.lineTo(r[0],r[1]);ctx.lineTo(u[0],u[1]);ctx.closePath();ctx.fill();ctx.stroke()
 }
 const [x,y]=pts[60][60];ctx.fillStyle="#fff";ctx.fillRect(x-1,y-48,3,49);ctx.fillStyle="#ff733b";ctx.beginPath();ctx.moveTo(x,y-49);ctx.lineTo(x+30,y-40);ctx.lineTo(x,y-32);ctx.fill()
 };
 const frame=requestAnimationFrame(draw),o=new ResizeObserver(draw);o.observe(c);return()=>{cancelAnimationFrame(frame);o.disconnect()}
 },[grid,view,t.x]);
 return <div className="reliefTT"><canvas ref={canvas} aria-label={"Địa hình 3D "+t.name} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current=[e.clientX,e.clientY,...view]}} onLostPointerCapture={()=>drag.current=[]} onPointerMove={e=>{const [x,y,a,b,z]=drag.current;if(x!==undefined)V([a+(e.clientX-x)*.009,clamp(b+(e.clientY-y)*.005,.22,1.42),z])}}/>
 <div><b>{t.name} · 3D</b><button onClick={close}>← Địa cầu</button></div>
 {!grid&&<strong>{error?<button onClick={()=>{E(false);R(retry+1)}}>Chưa tải được địa hình · Thử lại</button>:"Đang dựng địa hình…"}</strong>}
 <footer><div><button aria-label="Xoay trái" onClick={()=>V([view[0]-.4,view[1],view[2]])}>↶</button><button aria-label="Xoay phải" onClick={()=>V([view[0]+.4,view[1],view[2]])}>↷</button><button aria-label="Thu nhỏ địa hình" onClick={()=>V([view[0],view[1],Math.max(.45,view[2]/1.25)])}>−</button><button aria-label="Phóng to địa hình" onClick={()=>V([view[0],view[1],Math.min(4,view[2]*1.25)])}>＋</button></div>
 <a href={t.coordinateSource} target="_blank" rel="noreferrer">{t.x.toFixed(5)}°B · {t.y.toFixed(5)}°Đ ↗</a> · Vị trí tham khảo · Kéo để xoay · Cao ×1,6 · <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noreferrer">Terrain Tiles / AWS</a></footer></div>
}