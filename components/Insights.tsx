import {useState} from "react";
import {ArrowUpRight} from "lucide-react";
import trails from "../trails.json";
import {Photo,Compare} from "./Explore";
import type {packages} from "./Trips";
type Pack=ReturnType<typeof packages>[number];
type Props={list:typeof trails,packs:Pack[],visit:(id:number)=>void,choose:(id:number)=>void,review:(id:number)=>void,comments:(id:number)=>string[]};
const money=(x:number)=>x.toLocaleString("vi-VN")+" ₫";

export function Insights({list,packs,visit,choose,review,comments}:Props){
 const rows=packs.filter(p=>list.some(t=>t.id===p.destination_id));
 const [active,pick]=useState(0),[left,A]=useState(0),[right,B]=useState(0);
 const current=rows.find(p=>p.id===active)||rows[0];
 const a=rows.find(p=>p.id===left)||rows.find(p=>rows.some(q=>q.destination_id===p.destination_id&&q.operator!==p.operator))||rows[0];
 const b=rows.find(p=>p.id===right&&p!==a)||rows.find(p=>p.destination_id===a.destination_id&&p.operator!==a.operator)||rows.find(p=>p!==a);
 const peak=(p:Pack)=>trails[p.destination_id-1];
 const hmin=Math.min(...list.map(t=>t.h))-30,hmax=Math.max(...list.map(t=>t.h))+30;
 const ymax=Math.ceil(Math.max(...rows.map(p=>p.quote.price))/1e6)*1e6;
 const diff=b?Math.abs(b.quote.price-a.quote.price):0;
 return <>
 <div className="storyHead"><small>01 / ĐỐI CHIẾU</small><h2>Hai gói tour khác nhau ở đâu?</h2></div>
 {b?<div className="pair">{[a,b].map((p,i)=><div key={i}>
 <select aria-label={"Tour "+(i+1)} value={p.id} onChange={e=>{if(i)B(+e.target.value);else{A(+e.target.value);B(0)}}}>{rows.map(r=><option disabled={i===1&&r===a} value={r.id} key={r.id}>{r.peak_name} · {r.quote.tour} · {money(r.quote.price)}</option>)}</select>
 <button className="pairPhoto" onClick={()=>visit(p.destination_id)}><Photo trail={peak(p)} key={p.id}/><b>{p.peak_name} <ArrowUpRight/></b></button>
 <dl>{[["Nhà tour",p.operator],["Giá mỗi người",money(p.quote.price)],["Thời gian",p.days?p.days+" ngày"+(p.nights?" "+p.nights+" đêm":""):null],["Điểm đi",p.departure],["Đỉnh",peak(p).h+" m"],["Quãng đường",p.km?p.km+" km":null],["Độ khó",p.difficulty],["Lịch",p.schedule],["Điều kiện và dịch vụ",p.notes],["Giá ghi nhận",p.quote.day.split("-").reverse().join("/")]].map(([name,v])=><div key={name}><dt>{name}</dt><dd>{v||"Chưa rõ"}</dd></div>)}</dl>
 <div className="opinionsTT"><b>{comments(p.id).length} nhận xét về gói này</b>{comments(p.id).slice(0,2).map((x,j)=><p key={j}>{x}</p>)}<button onClick={()=>review(p.id)}>Đọc và viết nhận xét →</button></div>
 <button className="green" onClick={()=>choose(p.id)}>Chọn gói và dự toán</button></div>)}
 <p>{a.destination_id!==b.destination_id?"Hai gói khác cung. ":""}Chênh lệch <b>{money(diff)}/người</b>. Hãy đối chiếu điểm đón, dịch vụ và cách tính số đêm của từng bên.</p></div>:<div><b>{a.peak_name} · {a.operator} · {money(a.quote.price)}</b><p>{a.notes}</p><button onClick={()=>review(a.id)}>Đọc và viết nhận xét</button><button className="green" onClick={()=>choose(a.id)}>Chọn gói và dự toán</button></div>}{!b&&<p>Hãy nới bộ lọc để so sánh ít nhất hai gói.</p>}
 <div className="storyHead"><small>02 / GIÁ VÀ ĐỘ CAO</small><h2>Đỉnh cao hơn có luôn đắt hơn?</h2><p>Mỗi chấm là một gói tour. Chọn chấm để xem giá hoặc chọn gói trong danh sách dưới biểu đồ.</p></div>
 <div className="plotBox">
 <b>Giá / người · triệu đồng</b>
 <div className="plot">{[0,.25,.5,.75,1].map(f=><div key={f} style={{bottom:f*100+"%"}}><label>{(f*ymax/1e6).toLocaleString("vi-VN")}</label></div>)}
 {rows.map(p=><button key={p.id} aria-pressed={p===current} title={p.peak_name+" · "+p.operator+" · "+money(p.quote.price)} aria-label={p.peak_name+" "+p.operator+" "+p.quote.price} onFocus={()=>pick(p.id)} onClick={()=>pick(p.id)} style={{left:100*(peak(p).h-hmin)/(hmax-hmin)+"%",bottom:100*p.quote.price/ymax+"%"}}/>)}</div>
 <div className="axis"><b>{hmin}</b>Độ cao đỉnh (m)<b>{hmax}</b></div>
 <select aria-label="Điểm dữ liệu" value={current.id} onChange={e=>pick(+e.target.value)}>{rows.map(p=><option key={p.id} value={p.id}>{p.peak_name} · {p.quote.tour}</option>)}</select>
 <button className="pointInfo" onClick={()=>visit(current.destination_id)}>{current.peak_name} · {peak(current).h} m · {money(current.quote.price)} <ArrowUpRight/></button></div>
 <div className="storyHead"><small>03 / XẾP HẠNG</small><h2>Cung nào hợp với ngân sách?</h2></div>
 <Compare list={list} packs={packs} visit={visit}/>
 </>
}