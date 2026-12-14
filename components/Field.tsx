import {approach,walkingHours} from "./metrics.mjs";
import {metricText} from "./metrics.mjs";
import notes from "../fieldnotes.json";
import trails from "../trails.json";
import type {packages} from "./Trips";
type Pack=ReturnType<typeof packages>[number];
export function Field({id,visit}:{id:number,visit?:(id:number)=>void}){
 return <div className="fieldTT"><h3>Trải nghiệm và thông tin từ các nguồn ngoài</h3>
 <p>Tóm tắt nguồn ngoài · Đối chiếu ngày 13–14/12/2026. Lộ trình trong bài có thể khác gói bạn chọn. Không tính vào sao thành viên.</p>
 {notes.filter(n=>!id||n.trail===id).map(n=><div className="fieldRow" key={n.url}>
 {visit&&<figure className="storyCover"><img loading="lazy" src={(process.env.NEXT_PUBLIC_BASE_PATH||"")+"/"+(trails[n.trail-1].img%6)+".webp"} alt=""/><figcaption>Ảnh minh họa</figcaption></figure>}
 {visit&&<button onClick={()=>visit(n.trail)}>{trails[n.trail-1].name} ↗</button>}
 <small>{n.kind}{n.date?" · "+n.date:""}</small><p>{n.body}</p>
 <a target="_blank" rel="noreferrer" href={n.url}>Đọc bản gốc · {new URL(n.url).hostname.replace(/^www\./,"")} ↗</a></div>)}</div>
}
export function EstimateSource({p}:{p:Pack}){
 const ref=p.metrics.ref;
 return ref?<details className="sourceTT"><summary>≈ Ước tính · Xem nguồn và cách tính</summary>
 <p>{ref.body} <a href={ref.url} target="_blank" rel="noreferrer">Nguồn tuyến ↗</a></p>
 <p>≈ là ước tính, ≥ là mức tối thiểu. {p.id===26?"Tổng leo mượn mốc Trạm Tấu của UpTrail, chưa có số đo riêng của MAM.":<>Giờ đi bộ trung bình mỗi ngày tính theo 3 km/giờ, cộng 1 giờ mỗi 600 m leo lên rồi chia đều số ngày, làm tròn lên nửa giờ. Chưa gồm nghỉ, xe và thời tiết. Không dùng để chốt giờ về.</>}</p></details>:null;
}
export function Specs({p}:{p:Pack}){
 return <div className="specTT"><b>{p.operator} · {p.departure||"Hỏi lại điểm đón"}</b>
 {approach(p.id)&&<p>Hướng lên · {approach(p.id)}</p>}
 <div className="factsTT"><div>Đi bộ<b>{metricText(p,"km"," km")}</b></div><div>Tổng leo lên<b>{metricText(p,"gain"," m")}</b></div><div>Đi bộ/ngày<b>{walkingHours(p)}</b></div></div>
 <p>{p.difficulty||"Chưa xếp độ khó"}{p.hours&&p.hours>=8?" · Ngày đi dài":""} · {p.schedule||"Cần xác nhận lịch"}</p>
 <EstimateSource p={p}/>
 {p.info_url&&<details><summary>Cách đọc thông số</summary><p>Tổng leo lên cộng tất cả đoạn lên dốc, khác độ cao đỉnh. Thời gian không có dấu ≈ theo lịch trình nhà tour, có thể thay đổi theo đoàn. Nguồn {new URL(p.info_url).hostname} · 13/12/2026.</p></details>}
 </div>
}