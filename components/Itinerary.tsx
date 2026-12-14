import {timeLines} from "./metrics.mjs";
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
 <div className="timeSteps">{timeLines(step).map(([time,body]:string[],j:number)=><div key={j}>{time&&<strong>{time}</strong>}<span>{body}</span></div>)}</div>
 </li>)}</ol>
 {p.id===26&&<p>MAM · Trung bình (6/10). Ngày 1 từ 08:00 tại chân núi đến 16:00 tại lán, gồm cả nghỉ trưa.</p>}
 {p.id===5&&<p><b>Về Hà Nội</b> · 19:00 là giờ lên xe tại Sa Pa. Chưa có giờ đến Hà Nội.</p>}
 {p.id===23&&<p><b>Về Mỹ Đình</b> · Xe rời Sa Pa 22:30, dự kiến đến khoảng 05:00 sáng hôm sau. Nhớ tính thêm đêm trên xe.</p>}
 {p.id===34&&<p><b>Về Hà Nội</b> · 23:00 lên xe tại Sa Pa. Dự kiến về khoảng 04:30 sáng hôm sau, cần xác nhận lại.</p>}
 <details className="packageInfo"><summary>Dịch vụ, phụ phí và điều kiện hủy</summary>
 {p.id===26?<p>Gồm xe, hướng dẫn viên, lán, nước, 6 bữa, hỗ trợ mang đồ và bảo hiểm. Chi cá nhân, VAT chưa gồm. Kiểm tra mức hoàn cọc với MAM.</p>:p.id===23?<><p>Gồm xe Hà Nội – Sa Pa, trung chuyển Y Tý, 6 bữa, nước, hỗ trợ mang đồ, bảo hiểm và một đêm lán gỗ có chăn đệm, nhà vệ sinh.</p><p>Chi riêng, VAT và tiền tip chưa gồm. Lễ Tết phụ thu 250.000 ₫/người. Hủy trong 7 ngày trước chuyến đi mất cọc. Xem các mốc khác ở nguồn.</p></>:p.id===34?<p>Gồm xe, bữa ăn theo lịch, lán nghỉ, người hỗ trợ mang đồ, bảo hiểm, nước và gậy. Chưa gồm VAT, chi cá nhân. Hỏi nhà tour điều kiện hủy.</p>:<p>Chưa xác minh đủ dịch vụ của gói này. Trước khi trả cọc, hỏi về xe hai chiều, bữa ăn, chỗ nghỉ, nhà vệ sinh, gậy, nước, hỗ trợ mang đồ và phí hủy.</p>}
 <a href={p.tour_url} target="_blank" rel="noreferrer">Kiểm tra tại {p.operator} ↗</a></details>
 <small>Giờ địa phương, có thể thay đổi. Cần xác nhận lịch và chỗ trống. <a href={route.source} target="_blank" rel="noreferrer">Lịch gốc của {p.operator} ↗</a> · Đối chiếu 13/12/2026</small>
 </div>
}
