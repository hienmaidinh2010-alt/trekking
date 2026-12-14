import {useEffect,useState} from "react"
import trips from "../world.json"
import {cost} from "./worldCost.mjs"

const money=(n:number)=>n.toLocaleString("vi-VN")+" ₫"
const normalize=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/đ/g,"d")
const extras=["Vé máy bay khứ hồi","Visa","Giấy phép","Bảo hiểm","Hành trang","Lưu trú thêm","Di chuyển","Phụ thu khác"]
const positive=(s:string)=>Math.max(0,Math.floor(Number(s)||0))
export default function World({home}:{home:()=>void}){
 const [q,Q]=useState(""),[country,C]=useState(""),[days,D]=useState(""),[limit,L]=useState(""),[people,P]=useState("1"),[reserve,R]=useState("10")
 const [extra,E]=useState(extras.map(()=>""))
 const [rates,F]=useState<Record<string,number>>({USD:26225,INR:292.6})
 const [stamp,S]=useState("")
 useEffect(()=>{
  const ctrl=new AbortController()
  fetch("https://open.er-api.com/v6/latest/VND",{signal:ctrl.signal}).then(r=>r.json()).then(d=>{
   if(d.rates?.USD>0&&d.rates.INR>0&&d.time_last_update_unix){
    F({USD:1/d.rates.USD,INR:1/d.rates.INR})
    S(new Date(d.time_last_update_unix*1000).toLocaleDateString("vi-VN"))
   }
  }).catch(()=>{})
  return ()=>ctrl.abort()
 },[])
 const n=positive(people)||1
 const rows=trips.map(t=>({...t,...cost(t,rates[t.currency],n,extra.map(positive),positive(reserve))}))
 .filter(t=>(!country||country===t.country)&&(!positive(days)||t.days<=positive(days))&&(!positive(limit)||(n>=t.min&&n<=t.max&&t.total<=positive(limit)*n))&&normalize([t.name,t.region,t.country,t.operator,t.alias].join(" ")).includes(normalize(q.trim())))
 .sort((a,b)=>Number(n<a.min||n>a.max)-Number(n<b.min||n>b.max)||a.total-b.total)
 return <div className="worldTT">
 <div className="worldSwitch"><button onClick={home}>Việt Nam</button><b>Quốc tế</b></div>
 <h2>Trekking châu Á</h2>
 <p>Chọn một cung để so giá giữa các nhà tour. Số ngày tính theo gói, chưa cộng thời gian bay ngoài lịch trình.</p>
 <div className="wfields">
 <label>Tìm cung hoặc nhà tour<input value={q} onChange={e=>Q(e.target.value)} placeholder="EBC, ABC, Rinjani…"/></label>
 <label>Quốc gia<select value={country} onChange={e=>C(e.target.value)}><option value="">Tất cả</option>{Array.from(new Set(trips.map(x=>x.country))).map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Tối đa bao nhiêu ngày<input type="number" min="1" value={days} onChange={e=>D(e.target.value)}/></label>
 <label>Ngân sách/người (₫)<input type="number" min="0" value={limit} onChange={e=>L(e.target.value)} placeholder="15000000"/></label>
 <label>Số người<input type="number" min="1" value={people} onChange={e=>P(e.target.value)} onBlur={()=>P(String(n))}/></label>
 <label>Dự phòng (%)<input type="number" min="0" value={reserve} onChange={e=>R(e.target.value)}/></label>
 </div>
 <details><summary>Chi phí ngoài tour · {money(extra.reduce((a,b)=>a+positive(b),0))}/người</summary>
 <p>Nhập đồng/người cho cả chuyến. Điền 0 nếu đã bao gồm. Các khoản này áp dụng chung cho mọi gói.</p>
 <div className="wfields">{extras.map((x,i)=><label key={x}>{x}<input type="number" min="0" placeholder="Chưa tính" value={extra[i]} onChange={e=>E(extra.map((a,j)=>j===i?e.target.value:a))}/></label>)}</div></details>
 {extra.includes("")&&<p><b>Tạm tính còn thiếu</b> · {extras.filter((_,i)=>!extra[i]).join(", ")}. Bộ lọc ngân sách chỉ tính các khoản đã nhập và dự phòng.</p>}
 <p>Giá tham khảo ngày 14/12/2026. Xác nhận lịch, dịch vụ và giá cho khách Việt trước khi đặt. Tỷ giá {stamp?<a href="https://www.exchangerate-api.com/">ExchangeRate-API · {stamp}</a>:<>tham khảo 14/12/2026 · <a href="https://www.vietinbank.vn/ca-nhan/cong-cu-tien-ich/ty-gia-khcn?t=rate">VietinBank</a> / <a href="https://www.vietcombank.com.vn/vi-VN/KHCN/Cong-cu-tien-ich/Ty-gia">Vietcombank</a></>} · USD {money(rates.USD)} · INR {money(rates.INR)}</p>
 <p aria-live="polite"><b>{rows.length} gói · {new Set(rows.map(t=>t.name)).size} cung</b> · Tạm tính từ thấp đến cao <button onClick={()=>{Q("");C("");D("");L("")}}>Xóa bộ lọc</button></p>
 <div className="wgrid">{rows.map(t=><div className="wcard" key={t.url}>
 <b>{t.country} · {t.days} ngày</b>
 <h3>{t.name}</h3>
 <div>{t.operator}</div>
 <p>{[t.region,t.grade,t.km&&t.km+" km",t.alt&&"Cao nhất "+t.alt+" m"].filter(Boolean).join(" · ")}</p>
 <div>{t.min===1?"Từ ":""}{t.price.toLocaleString("vi-VN")} {t.currency}{t.tax?" + 5% GST":""}/người</div>
 {t.min>1&&<b>Giá dành cho nhóm 2–3 người</b>}
 {n>=t.min&&n<=t.max?<><div>Tour/người ≈ {money(t.base)}</div>
 <p>Nhóm {n} người · {money(t.subtotal)}<br/>Dự phòng · {money(t.buffer)}</p>
 <b className="wtotal">Tạm tính {money(t.total)}</b></>:<p>Cần hỏi giá theo nhóm này.</p>}
 <div className="wactions">{trips.some(x=>x.name===t.name&&x.url!==t.url)&&<button onClick={()=>{Q(t.name);D("");L("");C(t.country)}}>So cùng cung</button>}
 <a href={t.url} target="_blank" rel="noopener noreferrer">Lịch trình & đặt tour ↗</a></div>
 </div>)}</div></div>
}