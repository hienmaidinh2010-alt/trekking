import {useEffect,useState} from "react"
import trips from "../world.json"
import {cost,estimateIssue} from "./worldCost.mjs"

const money=(n:number)=>n.toLocaleString("vi-VN")+" ₫"
const extras=["Vé máy bay khứ hồi","Visa","Giấy phép","Bảo hiểm","Hành trang","Lưu trú thêm","Di chuyển","Phụ thu khác"]
const positive=(s:string)=>Math.max(0,Math.floor(Number(s)||0))
export function useRates(){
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
 return {rates,stamp}
}
export default function World({offers,name,rates,stamp}:{offers:typeof trips,name:string,rates:Record<string,number>,stamp:string}){
 const [people,P]=useState("1"),[reserve,R]=useState("10")
 const [extra,E]=useState(extras.map(()=>""))
 const issue=estimateIssue(people,reserve,extra)
 const n=Number(people)
 const rows=offers.map(t=>({...t,...cost(t,rates[t.currency],n,extra.map(positive),Number(reserve))}))

 .sort((a,b)=>Number(n<a.min||n>a.max)-Number(n<b.min||n>b.max)||a.total-b.total)
 return <div className="worldTT">
 <h2>{name.replace(/ Trek$/,"")}</h2>
 <p>{rows.length} gói · Giá mỗi người đã quy đổi sang VNĐ. Thời gian chưa tính chuyến bay ngoài lịch trình.</p>
 <div className="wfields"><label>Số người<input type="number" min="1" value={people} onChange={e=>P(e.target.value)}/></label>
 <label>Dự phòng (%)<input type="number" min="0" step="any" value={reserve} onChange={e=>R(e.target.value)}/></label>
 </div>
 {issue&&<p role="alert">{issue}</p>}
 <details><summary>Chi phí ngoài tour{!issue&&" · "+money(extra.reduce((a,b)=>a+positive(b),0))+"/người"}</summary>
 <p>Nhập đồng/người cho cả chuyến. Điền 0 nếu đã bao gồm. Các khoản này áp dụng chung cho mọi gói.</p>
 <div className="wfields">{extras.map((x,i)=><label key={x}>{x}<input type="number" min="0" placeholder="Chưa tính" value={extra[i]} onChange={e=>E(extra.map((a,j)=>j===i?e.target.value:a))}/></label>)}</div></details>
 {extra.includes("")&&<p><b>Tạm tính còn thiếu</b> · {extras.filter((_,i)=>!extra[i]).join(", ")}. Bộ lọc ngân sách chỉ tính các khoản đã nhập và dự phòng.</p>}
 <p>Giá tham khảo ngày 14/12/2026. Xác nhận lịch, dịch vụ và giá cho khách Việt trước khi đặt. Tỷ giá {stamp?<a href="https://www.exchangerate-api.com/">ExchangeRate-API · {stamp}</a>:<>tham khảo 14/12/2026 · <a href="https://www.vietinbank.vn/ca-nhan/cong-cu-tien-ich/ty-gia-khcn?t=rate">VietinBank</a> / <a href="https://www.vietcombank.com.vn/vi-VN/KHCN/Cong-cu-tien-ich/Ty-gia">Vietcombank</a></>} · USD {money(rates.USD)} · INR {money(rates.INR)}</p>
 <div className="wgrid">{rows.map(t=><div className="wcard" key={t.url}>
 <b>{t.country} · {t.days} ngày</b>
 <h3>{t.operator}</h3>
 <p>{[t.region,gradeVN(t.grade),t.km&&t.km+" km",t.alt&&"Cao nhất "+t.alt+" m"].filter(Boolean).join(" · ")}</p>
 <div>{t.min===1?"Từ ":""}{t.price.toLocaleString("vi-VN")} {t.currency}{t.tax?" + 5% GST":""}/người</div>
 {t.min>1&&<b>Giá dành cho nhóm 2–3 người</b>}
 {issue?null:n>=t.min&&n<=t.max?<><div>Tour/người ≈ {money(t.base)}</div>
 <p>Nhóm {n} người · {money(t.subtotal)}<br/>Dự phòng · {money(t.buffer)}</p>
 <b className="wtotal">Tạm tính {money(t.total)}</b></>:<p>Cần hỏi giá theo nhóm này.</p>}
 <div className="wactions">
 <a href={t.url} target="_blank" rel="noopener noreferrer">Lịch trình & đặt tour ↗</a></div>
 </div>)}</div></div>
}
export function gradeVN(g?:string){
 return ({"Easy":"Dễ","Easy to Moderate":"Dễ đến trung bình","Moderate":"Trung bình","Moderate to Difficult":"Trung bình đến khó","Difficult":"Khó","Challenging":"Rất khó"} as Record<string,string>)[g||""]||"Chưa xếp độ khó"
}
