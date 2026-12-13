import {useState} from "react";
import {ArrowUpRight} from "lucide-react";
import trails from "../trails.json";
import {Field} from "./Field";
import {Photo,Compare} from "./Explore";
import type {packages} from "./Trips";
type Pack=ReturnType<typeof packages>[number];
type Props={rating:(id:number)=>string,initial:number[],list:typeof trails,packs:Pack[],visit:(id:number)=>void,choose:(id:number,guests:number)=>void,review:(id:number)=>void,comments:(id:number)=>string[]};
const money=(x:number)=>x.toLocaleString("vi-VN")+" ₫";

export function Insights({rating,initial,list,packs,visit,choose,review,comments}:Props){
 const rows=packs.filter(p=>list.some(t=>t.id===p.destination_id));
 const [active,pick]=useState(0),[ids,setIds]=useState<number[]>(initial),[guests,G]=useState(1);
 const current=rows.find(p=>p.id===active)||rows[0];
 const a=rows.find(p=>p.id===ids[0])||rows.find(p=>rows.some(q=>q.destination_id===p.destination_id&&q.operator!==p.operator))||rows[0];
 const b=rows.find(p=>p.id===ids[1]&&p!==a)||rows.find(p=>p.destination_id===a.destination_id&&p.operator!==a.operator)||rows.find(p=>p!==a);
 const peak=(p:Pack)=>trails[p.destination_id-1];
 const hmin=Math.min(...list.map(t=>t.h))-30,hmax=Math.max(...list.map(t=>t.h))+30;
 const ymax=Math.ceil(Math.max(...rows.map(p=>p.quote.price))/1e6)*1e6;
 const chosen=ids.map(id=>rows.find(p=>p.id===id)).filter((p):p is Pack=>!!p);
 const selected=chosen.length>=2?chosen:[a,...(b?[b]:[])];
 const available=rows.filter(p=>!selected.includes(p));
 const eligible=(p:Pack)=>p.id!==30||guests>=5;
 const valid=selected.filter(eligible);
 const delta=valid.length>1?(Math.max(...valid.map(p=>p.quote.price))-Math.min(...valid.map(p=>p.quote.price)))*guests:0;
 const change=(i:number,id:number)=>{const next=selected.map(p=>p.id);next[i]=id;setIds(next)};
 const same=selected.every(p=>p.destination_id===selected[0].destination_id);
 return <>
 <div className="storyHead"><small>01 / ĐỐI CHIẾU</small><h2>So sánh {selected.length} gói tour</h2></div>
 <div className="trayTT"><label>Nhóm <select aria-label="Số khách so sánh" value={guests} onChange={e=>G(+e.target.value)}>{Array.from({length:30},(_,i)=><option value={i+1} key={i}>{i+1} người</option>)}</select></label>
 {selected.length<5&&available.length>0&&<select aria-label="Thêm tour" value="" onChange={e=>setIds([...selected.map(p=>p.id),+e.target.value])}><option value="">+ Thêm gói để so sánh</option>{available.map(p=><option value={p.id} key={p.id}>{p.peak_name} · {p.operator} · {p.quote.tour} · {money(p.quote.price)}</option>)}</select>}
 {valid.length>1&&<b>Chênh lệch giá niêm yết {money(delta)} / nhóm</b>}
 </div>
 <p>{same?"":"Các gói khác cung. "}Chưa cộng thuế và phụ phí ngoài giá công bố. Gói không đủ số khách được loại khỏi phép tính.</p>
 <div className="pair multiTT">{selected.map((p,i)=><div key={p.id}>
 {selected.length>2&&<button onClick={()=>setIds(selected.filter(q=>q!==p).map(q=>q.id))}>Bỏ gói ×</button>}
 <select aria-label={"Tour "+(i+1)} value={p.id} onChange={e=>change(i,+e.target.value)}>{rows.map(r=><option disabled={selected.includes(r)&&r!==p} value={r.id} key={r.id}>{r.peak_name} · {r.operator} · {r.quote.tour} · {money(r.quote.price)}</option>)}</select>
 <button className="pairPhoto" onClick={()=>visit(p.destination_id)}><Photo trail={peak(p)} key={p.id}/><b>{p.peak_name} <ArrowUpRight/></b></button>
 <dl>{[["Nhà tour",p.operator],["Dịch vụ",rating(p.id)],["Giá mỗi người",money(p.quote.price)],["Tạm tính cả nhóm",eligible(p)?money(guests*p.quote.price):"Tối thiểu 5 khách"],["Thời gian",p.days?p.days+" ngày"+(p.nights?" "+p.nights+" đêm":""):null],["Điểm đi",p.departure],["Đỉnh",peak(p).h+" m"],["Quãng đường",p.km?p.km+" km":null],["Tổng leo lên",p.gain?p.gain+" m":null],["Mỗi ngày",p.hours?p.hours+" giờ":null],["Độ khó",p.difficulty],["Lịch",p.schedule],["Điều kiện và dịch vụ",p.notes],["Giá ghi nhận",p.quote.day.split("-").reverse().join("/")]].map(([name,v])=><div key={name}><dt>{name}</dt><dd>{v||"Chưa rõ"}</dd></div>)}</dl>
 <div className="opinionsTT"><b>{comments(p.id).length} nhận xét về gói này</b>{comments(p.id).slice(0,2).map((x,j)=><p key={j}>{x}</p>)}<button onClick={()=>review(p.id)}>Đọc và viết nhận xét →</button></div>
 <button className="green" disabled={!eligible(p)} onClick={()=>choose(p.id,guests)}>{eligible(p)?"Chọn gói và dự toán":"Chưa đủ 5 khách"}</button></div>)}
 </div>
 {same&&<details><summary>Đọc trải nghiệm tại {selected[0].peak_name}</summary><Field id={selected[0].destination_id}/></details>}
 <div className="storyHead"><small>02 / GIÁ VÀ ĐỘ CAO</small><h2>Đỉnh cao hơn có luôn đắt hơn?</h2><p>Mỗi chấm là một gói tour. Chọn chấm để xem giá hoặc chọn gói trong danh sách dưới biểu đồ.</p></div>
 <div className="plotBox">
 <b>Giá / người · triệu đồng</b>
 <div className="plot">{[0,.25,.5,.75,1].map(f=><div key={f} style={{bottom:f*100+"%"}}><label>{(f*ymax/1e6).toLocaleString("vi-VN")}</label></div>)}
 {rows.map(p=><button key={p.id} aria-pressed={p===current} title={p.peak_name+" · "+p.operator+" · "+money(p.quote.price)} aria-label={p.peak_name+" "+p.operator+" "+p.quote.price} onFocus={()=>pick(p.id)} onClick={()=>pick(p.id)} style={{left:100*(peak(p).h-hmin)/(hmax-hmin)+"%",bottom:100*p.quote.price/ymax+"%"}}/>)}</div>
 <div className="axis"><b>{hmin}</b>Độ cao đỉnh (m)<b>{hmax}</b></div>
 <select aria-label="Điểm dữ liệu" value={current.id} onChange={e=>pick(+e.target.value)}>{rows.map(p=><option key={p.id} value={p.id}>{p.peak_name} · {p.operator} · {p.quote.tour}</option>)}</select>
 <button className="pointInfo" onClick={()=>visit(current.destination_id)}>{current.peak_name} · {peak(current).h} m · {money(current.quote.price)} <ArrowUpRight/></button></div>
 <div className="storyHead"><small>03 / XẾP HẠNG</small><h2>Cung nào hợp với ngân sách?</h2></div>
 <Compare list={list} packs={packs} visit={visit}/>
 </>
}