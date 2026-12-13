import Terrain from "./Terrain";
import {useEffect,useRef,useState} from "react";
import {Play,Pause,RotateCcw,Plus,Minus,Globe2,Map as Road,ChevronRight,ChevronLeft} from "lucide-react";
import trails from "../trails.json";
import {Atlas,Photo} from "./Explore";
import type {packages} from "./Trips";
type Trail=typeof trails[number];
const base=process.env.NEXT_PUBLIC_BASE_PATH||"";
let assets:Promise<any>|undefined;
function resources(){
 if(!assets)assets=Promise.all([new Promise((ok,no)=>{
 const s=document.createElement("script");s.src=base+"/geo-d3.js";s.onload=()=>ok((window as any).d3);s.onerror=no;document.head.appendChild(s)
 }),fetch(base+"/world.json").then(r=>r.json())]);
 return assets
}
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(v,b));
const color=(h:number)=>h>=3000?"#ffac6e":h>=2900?"#f5da76":"#6fe3ca";
export default function Globe({list,packs,visit}:{list:Trail[],packs:ReturnType<typeof packages>,visit:(n:number)=>void}){
 const geo=(a:Trail,b:Trail)=>b.x-a.x||a.y-b.y||a.id-b.id;
 const [id,set]=useState([...list].sort(geo)[0].id),[local,L]=useState(false),[playing,P]=useState(false),[zoom,Z]=useState(6),[sort,S]=useState("geo"),[failed,F]=useState(false);
 const [terrain,show]=useState(false);
 const [layer,layerSet]=useState("height");
 const canvas=useRef<HTMLCanvasElement>(null),side=useRef<HTMLDivElement>(null);
 const price=(t:Trail)=>packs.find(p=>p.destination_id===t.id)?.quote.price??Infinity;
 const metric=(a:Trail)=>layer==="price"?price(a):layer==="count"?packs.filter(p=>p.destination_id===a.id).length:a.h;
 const shade=(v:number)=>!Number.isFinite(v)||v===0?"#afbac6":layer==="height"?color(v):color(layer==="price"?(v<3000000?2800:v<4000000?2900:3000):(v===1?2800:v===2?2900:3000));
 const rows=[...list].sort((a,b)=>sort==="geo"?geo(a,b):sort==="price"?price(a)-price(b):b.h-a.h);
 const pos=Math.max(0,rows.findIndex(t=>t.id===id)),t=rows[pos];
 const [center,C]=useState([106,16.4]);
 const drag=useRef<number[]|null>(null),hits=useRef<number[][]>([]);
 function select(i:number,manual=true){
 const next=rows[(i+rows.length)%rows.length];if(manual)P(false);set(next.id);
 if(zoom===6)C([106,16.4]);else if(zoom>8||zoom<4){C([next.y,next.x]);Z(42)}
 }
 useEffect(()=>{
 const el=side.current,child=el?.children[pos] as HTMLElement;
 if(el&&child){el.scrollTop=child.offsetTop-el.clientHeight/2+child.clientHeight/2;el.scrollLeft=child.offsetLeft-el.clientWidth/2+child.clientWidth/2}
 },[pos,t.id,local]);
 useEffect(()=>{if(!playing||rows.length<2)return;const timer=setTimeout(()=>select(pos+1,false),3000);return()=>clearTimeout(timer)},[playing,t.id,rows.length,sort]);
 useEffect(()=>{
 if(local||failed||!canvas.current)return;
 const cv=canvas.current,ctx=cv.getContext("2d")!;
 let live=true,observer:ResizeObserver|undefined;
 resources().then(([d,world])=>{
 if(!live)return;
 const grid=zoom>=45?d.geoGraticule().extent([[center[0]-6,Math.max(-89,center[1]-5)],[center[0]+6,Math.min(89,center[1]+5)]]).step([.5,.5])():d.geoGraticule().step(zoom>=5?[5,5]:[15,15])();
 function draw(){
 const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
 const dpi=Math.min(window.devicePixelRatio||1,2);
 cv.width=w*dpi;cv.height=h*dpi;ctx.setTransform(dpi,0,0,dpi,0,0);
 const overview=zoom===6;
 const r=overview?Math.min(h*2.82,w*3.65):Math.min(w,h)*.435*zoom;
 const proj=d.geoOrthographic().rotate([-center[0],-center[1]]).translate([w/2,h/2]).scale(r).clipAngle(90).clipExtent([[0,0],[w,h]]).precision(.55);
 const path=d.geoPath(proj,ctx);
 function shape(obj:any,fill:string|CanvasGradient,stroke:string,size:number){
 ctx.beginPath();path(obj);if(fill){ctx.fillStyle=fill;ctx.fill()}ctx.strokeStyle=stroke;ctx.lineWidth=size;ctx.stroke()
 }
 const water=ctx.createRadialGradient(w*.42,h*.34,1,w/2,h/2,Math.min(r,w));water.addColorStop(0,"#215269");water.addColorStop(1,"#0a253a");
 if(zoom<2){ctx.shadowColor="#65dbef77";ctx.shadowBlur=24}
 shape({type:"Sphere"},water,"#75b5c5",1.1);ctx.shadowBlur=0;
 shape(world,"#1a4046","#537779",.65);
 const vn=world.features.find((f:any)=>f.id==="VNM");
 const land=ctx.createLinearGradient(0,0,0,h);land.addColorStop(0,"#86af83");land.addColorStop(.5,"#317968");land.addColorStop(1,"#6cb98b");
 ctx.shadowColor="#071f29";ctx.shadowOffsetY=4;ctx.shadowBlur=7;
 shape(vn,land,"#c3e4bd",1.4);ctx.shadowOffsetY=0;ctx.shadowBlur=0;
 shape(grid,"","#bbdddf33",.55);
 const points=rows.filter((a,i)=>rows.findIndex(b=>b.area===a.area)===i).sort((a,b)=>Number(a.area===t.area)-Number(b.area===t.area));
 hits.current=[];
 const used:number[][]=[];
 for(const a of points){
 const active=t.area===a.area;
 const [x,y]=proj([a.y,a.x]);
 if(d.geoDistance(center,[a.y,a.x])>Math.PI/2||x<0||x>w||y<0||y>h)continue;
 const group=rows.filter(b=>b.area===a.area).map(metric);const tone=shade(active?metric(t):layer==="price"?Math.min(...group):Math.max(...group));
 ctx.fillStyle=tone;ctx.strokeStyle="#092a31";ctx.lineWidth=1.5;
 ctx.beginPath();ctx.arc(x,y,active?6:4,0,Math.PI*2);ctx.fill();ctx.stroke();
 if(active){ctx.beginPath();ctx.arc(x,y,11,0,Math.PI*2);ctx.strokeStyle=tone;ctx.stroke()}
 hits.current.push([x,y,active?pos:rows.indexOf(a)]);
 }
 if(overview&&w>300){
 const spots=[...hits.current].sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
 const step=Math.min(29,(h-86)/Math.max(1,spots.length-1));
 const width=Math.min(149,w*.35);
 ctx.font='600 12px "Be Vietnam Pro",sans-serif';
 spots.forEach(([x,y,i],j)=>{
 const a=rows[i],active=t.area===a.area;
 const left=x<w*.5,xx=left?10:w-width-10,yy=43+j*step+(h-86-step*(spots.length-1))/2;
 const edge=left?xx+width:xx;
 ctx.strokeStyle=active?"#ffcf88":"#cceade80";ctx.lineWidth=active?2:.8;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(edge,yy);ctx.stroke();
 ctx.fillStyle=active?"#ffe0a6":"#0a2937ed";ctx.beginPath();ctx.roundRect(xx,yy-step*.45,width,step*.9,5);ctx.fill();
 ctx.fillStyle=active?"#193a36":"#e9f6ed";ctx.fillText(String(i+1).padStart(2,"0")+"  "+(active?t.name:a.name),xx+6,yy+4,width-12);
 for(let dx=8;dx<width;dx+=14)hits.current.push([xx+dx,yy,i]);
 });
 return;
 }
 for(const [x,y,i] of [...hits.current].reverse()){
 const a=rows[i],active=t.area===a.area;
 if(!active&&zoom<12)continue;
 const name=active?t.name:a.name;
 ctx.font="600 12px Arial";const len=ctx.measureText(name).width+16,xx=clamp(x-len/2,2,w-len-2),yy=y<42?y+14:y-38;
 if(used.some(([l,b,r])=>xx<r&&xx+len>l&&Math.abs(yy-b)<24))continue;
 ctx.fillStyle=active?"#faf5e6":"#082331df";ctx.beginPath();ctx.roundRect(xx,yy,len,22,7);ctx.fill();
 ctx.fillStyle=active?"#163d34":"#ecfff8";ctx.fillText(name,xx+8,yy+15);used.push([xx,yy,xx+len]);
 }
 }
 observer=new ResizeObserver(draw);observer.observe(cv);draw()
 }).catch(()=>{if(live)F(true)});
 return()=>{live=false;observer?.disconnect()}
 },[center,zoom,t.id,local,failed,layer,rows.map(a=>a.id+":"+metric(a)).join(",")]);
 const zoomBy=(factor:number)=>{P(false);Z(clamp(zoom*factor,1,360))};
 const toggle=()=>{if(!playing){select(pos,false)}P(!playing)};
 return <div className="earthTT">
 <p>Vị trí đại diện, không phải đường đi GPS. Các cung cùng khu vực dùng chung ghim. Chọn tên trong danh sách để xem từng cung.</p><div className="earthTools"><button aria-pressed={!local} onClick={()=>L(false)}><Globe2/>Toàn cảnh</button><button aria-pressed={local} onClick={()=>{L(true);P(false)}}><Road/>Xem khu vực</button>{!local&&!failed&&<select aria-label="Lớp bản đồ" value={layer} onChange={e=>{layerSet(e.target.value);P(false);C([106,16.4]);Z(6)}}><option value="height">Độ cao đỉnh</option><option value="price">Giá thấp nhất</option><option value="count">Số gói tour</option></select>}</div>
 {local||failed?<>{failed&&<p>Địa cầu chưa tải được. Đang dùng bản đồ khu vực.</p>}<Atlas key={t.id} list={[t,...rows.filter(x=>x!==t)]} visit={visit}/></>:<div className="earthGrid">
 <div className="earthSide"><select aria-label="Sắp xếp cung" value={sort} onChange={e=>{S(e.target.value);P(false)}}><option value="geo">Bắc → Nam · Tây → Đông</option><option value="height">Đỉnh cao nhất trước</option><option value="price">Giá thấp nhất trước</option></select>
 <div ref={side}>{rows.map((a,i)=><button key={a.id} onClick={()=>select(i)} aria-pressed={a.id===t.id}><i style={{background:shade(metric(a))}}/><div>{String(i+1).padStart(2,"0")} · {a.name}<div>{a.area} · {a.h} m</div></div></button>)}</div></div>
 <div className="earthMain">
 <div className="earthSky">
 {terrain&&<Terrain key={t.id} t={t} close={()=>show(false)}/>}
 <canvas aria-label="Địa cầu tương tác, kéo để xoay hoặc chọn cung từ danh sách" ref={canvas}
 onPointerDown={e=>{P(false);e.currentTarget.setPointerCapture(e.pointerId);drag.current=[e.clientX,e.clientY,...center]}}
 onPointerMove={e=>{const a=drag.current;if(!a)return;const f=130/(Math.min(e.currentTarget.clientWidth,e.currentTarget.clientHeight)*zoom);C([((a[2]-(e.clientX-a[0])*f+540)%360)-180,clamp(a[3]+(e.clientY-a[1])*f,-89,89)])}}
 onPointerCancel={()=>drag.current=null}
 onPointerUp={e=>{const a=drag.current;drag.current=null;if(!a||Math.hypot(e.clientX-a[0],e.clientY-a[1])>5)return;
 const rect=e.currentTarget.getBoundingClientRect();const hit=[...hits.current].reverse().find(([x,y])=>Math.hypot(x+rect.left-e.clientX,y+rect.top-e.clientY)<15);if(hit){select(hit[2]);show(true)}}}/>
 <div className="earthZoom"><button aria-label="Phóng to" onClick={()=>zoomBy(2)}><Plus/></button><button aria-label="Thu nhỏ" onClick={()=>zoomBy(.5)}><Minus/></button><button aria-label="Toàn cầu" onClick={()=>{P(false);C([104,18]);Z(1)}}><RotateCcw/></button></div>
 <div className="earthLoc"><button onClick={()=>{P(false);C([106,16.4]);Z(6)}}>Việt Nam</button><button onClick={()=>{P(false);show(true)}}>Đến điểm chọn · 3D</button></div>
 </div>
 <div className="earthLegend">{layer!=="height"&&<div><i style={{background:"#afbac6"}}/>Chưa có tour</div>}<b>{layer==="price"?"Giá từ":layer==="count"?"Số gói":"Độ cao"}</b>{(layer==="price"?["< 3 triệu","3 đến dưới 4 triệu","≥ 4 triệu"]:layer==="count"?["1 gói","2 gói","≥ 3 gói"]:["< 2.900 m","2.900–2.999 m","≥ 3.000 m"]).map((v,i)=><div key={v}><i style={{background:color(2800+i*100)}}/>{v}</div>)}</div>
 <div className="earthPlay"><button aria-label="Cung trước" onClick={()=>select(pos-1)}><ChevronLeft/></button>
 <button disabled={rows.length<2} onClick={toggle}>{playing?<Pause/>:<Play/>}{playing?"Dừng":"Phát"}</button>
 <input aria-label="Chọn cung theo thứ tự" type="range" min="0" max={rows.length-1} value={pos} onChange={e=>select(+e.target.value)}/>
 {pos+1}/{rows.length}<button aria-label="Cung sau" onClick={()=>select(pos+1)}><ChevronRight/></button></div>
 <button className="earthCard" onClick={()=>visit(t.id)}><Photo key={t.id} trail={t}/><div><b>{t.name}</b><div>{t.area} · {t.h} m · {Number.isFinite(price(t))?"Từ "+price(t).toLocaleString("vi-VN")+" ₫":"Chưa có giá"}</div></div><ChevronRight/></button>
 </div></div>}
 <p>Danh sách mặc định từ Bắc xuống Nam, cùng vĩ độ từ Tây sang Đông. Chọn nhãn để xem cung, nhấn “Đến điểm chọn · 3D” để xem địa hình quanh vị trí tham khảo. Điểm đang chọn thể hiện cung hiện tại. Các điểm khác hiển thị đỉnh cao nhất, giá thấp nhất hoặc số gói nhiều nhất của một cung trong khu vực. Nền địa lý khái quát từ <a href="https://github.com/johan/world.geo.json">Natural Earth</a>. Không dùng để dẫn đường.</p>
 </div>
}
