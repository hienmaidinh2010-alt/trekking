import {useState} from "react";
import routes from "../itineraries.json";
import {routeDays} from "./routeDays.mjs";
type Tour={id:number,tour_url:string,days:number|null,operator:string,peak_name:string};
export function routeFor(p:Tour){
 return routes.find(r=>r.id===p.id&&r.url===p.tour_url);
}
export function Itinerary({p,start=""}:{p:Tour,start?:string}){
 const [selection,select]=useState({id:p.id,index:0});
 const route=routeFor(p);
 if(!route)return <p>Chưa có lịch từng chặng cho gói này.</p>;
 const rows:{step:string,label:string,stamp:string,iso:string}[]=routeDays({...route,days:p.days},start);
 return <div className="routeDaysTT">
 <strong>{p.peak_name} · {p.operator}</strong>
 <div aria-live="polite">{start? "Dự kiến từ "+rows[0].stamp:"Lịch trình tham khảo"}{start&&rows.length>1?" đến "+rows[rows.length-1].stamp:""}</div>
 <div className="legTabs">{rows.map(({label,stamp},i)=><button key={i} type="button" aria-pressed={i===(selection.id===p.id?selection.index:0)} onClick={()=>select({id:p.id,index:i})}>{label}{stamp&&<small>{stamp}</small>}</button>)}</div>
 <ol aria-live="polite">{rows.map(({step,label,iso,stamp},i)=>i!==(selection.id===p.id?selection.index:0)?null:<li key={i}>
 <div><b>{label}</b>{stamp&&<time dateTime={iso}>{stamp}</time>}</div>
 <div>{step.split(/(\d\d:\d\d)/).map((part,j)=>j%2?<strong key={j}>{part}</strong>:part)}</div>
 </li>)}</ol>
 <small>Giờ địa phương, có thể thay đổi. Cần xác nhận lịch và chỗ trống. <a href={route.source} target="_blank" rel="noreferrer">Lịch gốc của {p.operator} ↗</a> · Đối chiếu 13/12/2026</small>
 </div>
}
