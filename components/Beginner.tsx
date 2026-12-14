import {useState} from "react";
import {shortlist} from "./budget.mjs";
import type {packages} from "./Trips";
type Pack=ReturnType<typeof packages>[number];
export function Beginner({packs,origins,origin,setOrigin,pick}:{packs:Pack[],origins:string[],origin:string,setOrigin:(v:string)=>void,pick:(p:Pack)=>void}){
 const [days,D]=useState(""),[budget,B]=useState("4000000"),[hours,H]=useState("8"),[tag,T]=useState("");
 const results:Pack[]=shortlist(packs,origin,days,budget,hours,tag);
 return <details className="beginTT"><summary>Chọn cung cho lần đầu · 5 câu hỏi</summary>
 <div className="quizGrid">
 <label>Đi từ đâu?<select value={origin} onChange={e=>setOrigin(e.target.value)}><option value="">Mọi nơi</option>{origins.map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Đi mấy ngày?<select value={days} onChange={e=>D(e.target.value)}><option value="">Linh hoạt</option>{[1,2,3,4].map(x=><option key={x} value={x}>{x} ngày</option>)}</select></label>
 <label>Ngân sách mỗi người<select value={budget} onChange={e=>B(e.target.value)}>{[2,3,4,5].map(x=><option key={x} value={x*1e6}>{x} triệu</option>)}</select></label>
 <label>Đi bộ tối đa mỗi ngày<select value={hours} onChange={e=>H(e.target.value)}>{[3,5,6,7,8,10].map(x=><option key={x} value={x}>{x} giờ</option>)}</select></label>
 <label>Bạn thích gì?<select value={tag} onChange={e=>T(e.target.value)}><option value="">Tùy thích</option>{["Săn mây","Thong dong","Chữa lành","Ngắm hoa"].map(x=><option key={x}>{x}</option>)}</select></label></div>
 <p>Chỉ xét gói xếp loại dễ, ưu tiên ngày đi ngắn hơn rồi đến tổng leo ít hơn. Giá dưới đây gồm dự phòng 10%, chưa gồm thuê đồ và đi tới điểm đón. Số giờ theo thông tin tour, từng ngày có thể khác.</p>
 <div aria-live="polite">{!results.length&&<p>Chưa có gói dễ khớp đủ. Thử đổi nơi đi hoặc chọn ngày linh hoạt. Không cần tăng số giờ vượt sức bạn.</p>}
 {results.map(p=><button key={p.id} type="button" onClick={()=>pick(p)}><b>{p.peak_name} · {p.operator} ↗</b> {p.departure} · {p.days} ngày · {p.metrics.hours} giờ/ngày · {p.metrics.km} km · leo {p.metrics.gain} m · {Math.round(1.1*p.quote.price).toLocaleString("vi-VN")} ₫</button>)}</div>
 </details>
}