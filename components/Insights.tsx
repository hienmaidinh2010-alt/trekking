import {approach,walkingHours} from "./metrics.mjs";
import {metricText} from "./metrics.mjs";
import {EstimateSource} from "./Field";
import {Itinerary} from "./Itinerary";
import {packageName,comparisonFare} from "./selection.mjs";
import {compareSelection} from "./selection.mjs";
import {useState} from "react";
import {ArrowUpRight} from "lucide-react";
import trails from "../trails.json";
import {Field} from "./Field";
import {Photo,Compare} from "./Explore";
import type {packages} from "./Trips";
type Pack=ReturnType<typeof packages>[number];
type Props={rating:(id:number)=>string,ids:number[],setIds:(ids:number[])=>void,guests:number,G:(n:number)=>void,showOffer:(id:number)=>void,list:typeof trails,packs:Pack[],visit:(id:number)=>void,choose:(id:number,guests:number)=>void,review:(id:number)=>void,comments:(id:number)=>string[]};
const money=(x:number)=>x.toLocaleString("vi-VN")+" ₫";

export function Insights({rating,ids,setIds,guests,G,showOffer,list,packs,visit,choose,review,comments}:Props){
 const rows=packs.filter(p=>list.some(t=>t.id===p.destination_id));
 const [active,pick]=useState(0);
 const current=rows.find(p=>p.id===active)||rows[0];
 const peak=(p:Pack)=>trails[p.destination_id-1];
 const hmin=Math.min(...list.map(t=>t.h))-30,hmax=Math.max(...list.map(t=>t.h))+30;
 const ymax=Math.ceil(Math.max(...rows.map(p=>p.quote.price))/1e6)*1e6;
 const selected:Pack[]=compareSelection(rows,ids);
 const hidden=ids.length-selected.length;
 const available=rows.filter(p=>!selected.includes(p));
 const eligible=(p:Pack)=>p.id!==30||guests>=5;
 const valid=selected.filter(eligible);
 const delta=valid.length>1?(Math.max(...valid.map(p=>p.quote.price))-Math.min(...valid.map(p=>p.quote.price)))*guests:0;
 const change=(i:number,id:number)=>{const next=selected.map(p=>p.id);next[i]=id;setIds([...next,...ids.filter(x=>!rows.some(r=>r.id===x))].slice(0,5))};
 const same=selected.length>0&&selected.every(p=>p.destination_id===selected[0].destination_id);
 return <>
 <div className="storyHead"><small>01 / ĐỐI CHIẾU</small><h2>{selected.length>1?"So sánh "+selected.length+" gói tour":selected.length?"Chi tiết một gói":"Chọn gói để so sánh"}</h2></div>
 {hidden>0&&<p role="status">Bộ lọc đang ẩn {hidden} gói đã chọn. Nới bộ lọc để xem lại hoặc <button className="compareLink" onClick={()=>setIds([])}>chọn lại từ kết quả hiện tại</button>.</p>}
 {selected.length===1&&<p>{ids.length>=5?"Nới bộ lọc để xem các gói còn lại.":available.length?"Thêm một gói bên dưới để đối chiếu chi phí.":"Chỉ có một gói phù hợp. Nới bộ lọc để so sánh thêm."}</p>}
 <div className="trayTT"><label>Nhóm <select aria-label="Số khách so sánh" value={guests} onChange={e=>G(+e.target.value)}>{Array.from({length:30},(_,i)=><option value={i+1} key={i}>{i+1} người</option>)}</select></label>
 {Math.max(ids.length,selected.length)<5&&available.length>0&&<select aria-label="Thêm tour" value="" onChange={e=>setIds([...new Set([...selected.map(p=>p.id),+e.target.value,...ids])].slice(0,5))}><option value="">+ Thêm gói để so sánh</option>{available.map(p=><option value={p.id} key={p.id}>{packageName(p)} · {comparisonFare(p,1,money)}</option>)}</select>}
 {valid.length>1&&<b>{valid.some(p=>p.price_basis==="Giá từ")?"Chênh lệch theo giá khởi điểm":"Chênh lệch giá tham khảo"} {money(delta)} / nhóm</b>}
 </div>
 <p>{selected.length>1&&!same?"Các gói khác cung. ":""}Tạm tính theo giá công bố. Kiểm tra VAT và phụ phí từng gói. Gói không đủ số khách được loại khỏi phép tính.</p>
 {selected.some(p=>p.destination_id===7)&&<p><b>Tà Chì Nhù có nhiều lối lên.</b> Độ cao đỉnh giống nhau nhưng số km, tổng leo và số đêm tùy tuyến. ≈ là số ước tính. Giờ đến lán tính cả nghỉ dọc đường.</p>}
 <div className="pair multiTT">{selected.map((p,i)=><div key={p.id}>
 {selected.length>2&&<button onClick={()=>setIds(ids.filter(id=>id!==p.id))}>Bỏ gói ×</button>}
 <select aria-label={"Tour "+(i+1)} value={p.id} onChange={e=>change(i,+e.target.value)}>{rows.map(r=><option disabled={selected.includes(r)&&r!==p} value={r.id} key={r.id}>{packageName(r)} · {comparisonFare(r,1,money)}</option>)}</select>
 <button className="pairPhoto" onClick={()=>showOffer(p.id)}><Photo trail={peak(p)} key={p.id}/><b>{p.peak_name} <ArrowUpRight/></b></button>
 <dl>{[["Nhà tour",p.operator],...(selected.some(x=>x.destination_id===7)?[["Hướng lên",approach(p.id)||"Xem lịch trình"]]:[]),["Điểm dịch vụ",rating(p.id)],["Giá mỗi người",comparisonFare(p,1,money)],["Tạm tính cả nhóm",eligible(p)?comparisonFare(p,guests,money):"Tối thiểu 5 khách"],["Thời gian",p.days?p.days+" ngày"+(p.nights?" "+p.nights+" đêm":""):null],["Điểm đi",p.departure],["Đỉnh",peak(p).h+" m"],["Quãng đường",metricText(p,"km"," km")],["Tổng leo lên",metricText(p,"gain"," m")],["Đi bộ/ngày",walkingHours(p)],["Độ khó",p.difficulty],["Lịch",p.schedule],["Ghi chú",[4,7].includes(p.id)?"Xem lịch trình theo tuyến":p.notes],["Giá ghi nhận",p.quote.day.split("-").reverse().join("/")]].map(([name,v])=><div key={name}><dt>{name}</dt><dd>{v||"Chưa rõ"}</dd></div>)}</dl>
 <EstimateSource p={p}/><details className="routeFoldTT"><summary>Lịch trình từng ngày</summary><Itinerary p={p}/></details>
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
 <select aria-label="Điểm dữ liệu" value={current.id} onChange={e=>pick(+e.target.value)}>{rows.map(p=><option key={p.id} value={p.id}>{packageName(p)}</option>)}</select>
 <button className="pointInfo" onClick={()=>showOffer(current.id)}>{current.peak_name} · {peak(current).h} m · {money(current.quote.price)} <ArrowUpRight/></button></div>
 <div className="storyHead"><small>03 / XẾP HẠNG</small><h2>Cung nào hợp với ngân sách?</h2></div>
 <Compare list={list} packs={packs} visit={visit}/>
 </>
}