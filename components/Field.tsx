import notes from "../fieldnotes.json";
import trails from "../trails.json";
import type {packages} from "./Trips";
type Pack=ReturnType<typeof packages>[number];
export function Field({id,visit}:{id:number,visit?:(id:number)=>void}){
 return <div className="fieldTT"><h3>Trải nghiệm và thông tin từ các nguồn ngoài</h3>
 <p>Tóm tắt nguồn ngoài · Đọc ngày 13/12/2026. Lộ trình trong bài có thể khác gói bạn chọn. Không tính vào sao thành viên.</p>
 {notes.filter(n=>!id||n.trail===id).map(n=><div className="fieldRow" key={n.url}>
 {visit&&<button onClick={()=>visit(n.trail)}>{trails[n.trail-1].name} ↗</button>}
 <small>{n.kind}{n.date?" · "+n.date:""}</small><p>{n.body}</p>
 <a target="_blank" rel="noreferrer" href={n.url}>Đọc bản gốc · {new URL(n.url).hostname.replace(/^www\./,"")} ↗</a></div>)}</div>
}
export function Specs({p}:{p:Pack}){
 return <div className="specTT"><b>{p.operator} · {p.departure||"Hỏi lại điểm đón"}</b>
 <div className="factsTT"><div>Đi bộ<b>{p.km?p.km+" km":"Chưa rõ"}</b></div><div>Tổng leo lên<b>{p.gain?"+"+p.gain+" m":"Chưa rõ"}</b></div><div>Mỗi ngày<b>{p.hours?p.hours+" giờ":"Chưa rõ"}</b></div></div>
 <p>{p.difficulty||"Chưa xếp độ khó"}{p.hours&&p.hours>=8?" · Ngày đi dài":""} · {p.schedule||"Cần xác nhận lịch"}</p>
 {p.info_url&&<details><summary>Cách đọc thông số</summary><p>Tổng leo lên cộng tất cả đoạn lên dốc, khác độ cao đỉnh. Thời gian theo lịch trình nhà tour, có thể thay đổi theo đoàn. Nguồn {new URL(p.info_url).hostname} · 13/12/2026.</p></details>}
 </div>
}