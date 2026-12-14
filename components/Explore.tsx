import {areaPins} from "./areaPins.mjs";
import {Itinerary} from "./Itinerary";
import {Specs} from "./Field";
import {useState,useRef,useEffect} from "react";
import {Plus,Minus,MapPin,ArrowUpRight,ChevronRight} from "lucide-react";
import trails from "../trails.json";
import type {packages} from "./Trips";
import {Dates} from "./Outlook";
import prices from "../prices.json";
type Pack=ReturnType<typeof packages>[number];
type Trail=typeof trails[number];
const money=(n:number)=>n.toLocaleString('vi-VN')+" ₫";
const local=(n:number)=>(process.env.NEXT_PUBLIC_BASE_PATH||"")+"/"+n+".webp";
const extra=["https://images.unsplash.com/photo-1470770841072-f978cf4d019e","https://images.unsplash.com/photo-1472396961693-142e6e269027","https://images.unsplash.com/photo-1500530855697-b586d89ba3ee","https://images.unsplash.com/photo-1519681393784-d120267933ba"];
export function Photo({trail,slide=0}:{trail:Trail,slide?:number}){
 const [bad,fail]=useState(false);
 const i=(trail.id+slide)%extra.length;
 const useRemote=(slide===1 && ![7,8,9,10,13,14,15,16].includes(trail.id)) || (slide===0 && [7,8,9,10,13,14,15,16].includes(trail.id));
 return <img loading="lazy" alt="" onError={()=>fail(true)} src={useRemote&&!bad?extra[i]+"?w=1050&q=82&fit=crop&auto=format":local((trail.img+slide)%6)}/>
}
export function Cover({t}:{t:Trail}){
 const [slide,pick]=useState(0);
 return <div className="coverTT"><Photo trail={t} slide={slide} key={slide}/>
 <div className="captionTT"><div><MapPin size={16}/>{t.area}　·　{t.h.toLocaleString('vi-VN')} m</div><h2>{t.name}</h2>
 <div className="thumbsTT">{[0,1,2].map(i=><button key={i} aria-label={"Ảnh minh họa "+(i+1)} aria-pressed={slide===i} onClick={()=>pick(i)}><Photo trail={t} slide={i}/></button>)}<em>Ảnh minh họa</em></div></div></div>
}
export function Atlas({list,visit}:{list:Trail[],visit?:(id:number)=>void}){
 const [zoom,Z]=useState(visit?8:10),[area,A]=useState(list[0].area),[broken,B]=useState(false);
 const ref=useRef<HTMLDivElement>(null),[width,W]=useState(0);
 useEffect(()=>{const observer=new ResizeObserver(([e])=>W(e.contentRect.width));observer.observe(ref.current!);return()=>observer.disconnect()},[]);
 const groups:Trail[]=areaPins(list);
 const selected=groups.find(t=>t.area===area)||groups[0];
 const n=2**zoom;
 function point(t:Trail){return [(t.y+180)/360*n,(1-Math.asinh(Math.tan(t.x*Math.PI/180))/Math.PI)/2*n]}
 const [cx,cy]=point(selected),height=visit?412:300;
 const tiles=[];
 if(width>0)for(let x=Math.floor(cx-width/512);x<=Math.floor(cx+width/512);x++)
 for(let y=Math.floor(cy-height/512);y<=Math.floor(cy+height/512);y++)
 tiles.push(<img key={[zoom,x,y].join()} alt="" onError={e=>{const img=e.currentTarget;if(!img.dataset.retry){img.dataset.retry="1";img.src=`https://a.basemaps.cartocdn.com/light_all/${zoom}/${x}/${y}.png`}else{img.style.visibility="hidden";B(true)}}} style={{left:Math.round(width/2+256*(x-cx)),top:Math.round(height/2+256*(y-cy))}} src={"https://tile.openstreetmap.org/"+zoom+"/"+x+"/"+y+".png"}/>);
 return <div className="atlasTT">
 {visit&&<div className="locationsTT">{groups.map(g=><button key={g.area} aria-pressed={g.area===selected.area} onClick={()=>A(g.area)}>{g.area}</button>)}</div>}
 <div className="tilesTT" ref={ref} style={{height}}>
 {broken?<iframe title={"Bản đồ "+selected.area} style={{border:0,width:"100%",height}} src={`https://maps.google.com/maps?q=${selected.x},${selected.y}&z=${zoom}&output=embed`}/>:tiles}
 {!broken&&groups.map(g=>{const [x,y]=point(g);return <button className="pinTT" aria-pressed={g.area===selected.area} key={g.area} onClick={()=>A(g.area)} style={{left:width/2+(x-cx)*256,top:height/2+(y-cy)*256}}><MapPin size={15}/>{g.area}</button>})}
 {!broken&&<div className="zoomTT"><button aria-label="Phóng to" disabled={zoom>=14} onClick={()=>{Z(zoom+1);B(false)}}><Plus/></button><button aria-label="Thu nhỏ" disabled={zoom<=7} onClick={()=>{Z(zoom-1);B(false)}}><Minus/></button></div>}
 {!broken&&<a className="creditTT" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors · CARTO</a>}</div>
 <p>{broken?"Đang dùng bản đồ dự phòng. ":""}Vị trí đại diện của {selected.name}, không dùng dẫn đường. <a href={"https://www.google.com/maps/search/?api=1&query="+selected.x+","+selected.y} target="_blank" rel="noreferrer">Google Maps ↗</a></p>
 {visit&&<div className="nearTT">{list.filter(t=>t.area===selected.area).map(t=><button key={t.id} onClick={()=>visit(t.id)}><Photo trail={t}/><b>{t.name}</b>{t.h} m <ArrowUpRight/></button>)}</div>}</div>
}
export function Compare({list,packs,visit}:{list:Trail[],packs:Pack[],visit:(id:number)=>void}){
 const [cost,C]=useState(true);
 const rows=list.map(t=>({t,v:cost?packs.find(p=>p.destination_id===t.id)!.quote.price:t.h})).sort((a,b)=>cost?a.v-b.v:b.v-a.v);
 const max=Math.max(...rows.map(r=>r.v));
 return <div className="compareTT" data-metric={cost?"price":"height"}><div className="locationsTT"><button aria-pressed={cost} onClick={()=>C(true)}>Giá thấp nhất</button><button aria-pressed={!cost} onClick={()=>C(false)}>Độ cao đỉnh</button></div>
 <p>{cost?"Giá tham khảo mỗi người trong các gói phù hợp. Dịch vụ và điểm đón có thể khác nhau.":"Độ cao so với mực nước biển, không phải tổng độ cao phải leo."}</p>
 {rows.map(({t,v},index)=><button className="barTT rankTrail" key={t.id} onClick={()=>visit(t.id)}><span className="rankPhoto"><Photo trail={t}/><span>{index+1}</span></span><b>{t.name}<small>{cost?t.h.toLocaleString("vi-VN")+" m":money(packs.find(p=>p.destination_id===t.id)!.quote.price)}</small></b><div><i style={{width:v/max*100+"%"}}/></div><b>{cost?money(v):v.toLocaleString('vi-VN')+" m"}</b></button>)}</div>
}
export function TourPicker({initialDay,active,S,options,history,go,review}:{initialDay:string,active:number,S:(id:number)=>void,review:(id:number)=>void,options:Pack[],history:typeof prices,go:(id:number,day:string)=>void}){

 const [preview,selectDate]=useState({id:active,day:initialDay});
 const k=options.find(p=>p.id===active)||options[0];
 if(!k)return <p>Chưa có gói tour phù hợp.</p>
 const max=Math.max(...options.map(p=>p.quote.price));
 const selected=preview.id===k.id?preview.day:"";
 const records=history.filter(o=>o.url===k.tour_url);
 return <div className="pickerTT"><h3>Chọn gói tour</h3>
 <p>Giá mỗi người · So sánh cả số ngày và điểm đón.</p>
 {options.map(p=><button className="fareTT" key={p.id} aria-pressed={p.id===k.id} onClick={()=>S(p.id)}>
 <div><b>{p.operator}{p.id===30?" · Từ 5 khách":p.id===29?" · Chưa VAT":""}</b><b>{money(p.quote.price)}</b></div>
 <div>{[p.departure,p.days&&p.days+" ngày",p.nights&&p.nights+" đêm",p.km&&p.km+" km",p.operator==="Fansipan Vietnam"?p.notes?.slice(0,8):p.id===4?"Trạm Tấu":p.id===7?"Nậm Nghiệp":null].filter(Boolean).join(" · ")||"Hỏi nhà tour về lịch trình"}</div>
 <div className="lineTT"><i style={{width:p.quote.price/max*100+"%"}}/></div></button>)}
 <h3>Lịch trình từng ngày</h3>
 <p>Chọn ngày gặp đoàn để xem lịch dự kiến. Nếu đi xe đêm, ngày đầu leo núi là hôm sau.</p>
 <Dates key={k.id} id={k.id} value={selected} pick={day=>selectDate({id:k.id,day})}/>
 <Itinerary p={k} start={selected}/>
 <button className="green" onClick={()=>go(k.id,selected)}>{selected?"Tính chi phí cho ngày "+selected.split("-").reverse().join("/"):"Tự chọn ngày & dự toán"} <ChevronRight/></button>
 <Specs p={k}/><p>{k.notes}</p><button className="reviewCTA" onClick={()=>review(k.id)}>Đọc và viết nhận xét về {k.operator} →</button>
 <p>Nguồn · {k.operator} · Giá ngày {k.quote.day.split("-").reverse().join("/")}</p>
 <details><summary>Ưu đãi & lịch sử giá</summary>
 {k.promo&&<p>{k.promo} · {money(k.price_vnd)} ghi nhận 12/12/2026. Cần xác nhận hiệu lực.</p>}
 {k.notes&&<p>{k.notes}</p>}
 {records.map(o=><p key={o.day}>{o.day} · {money(o.price)} · {k.operator}</p>)}</details></div>
}
