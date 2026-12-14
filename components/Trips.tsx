import {shareTrip} from "./shareTrip.mjs";
import {gearNames,kitStatus,starterKit} from "./budget.mjs";
import refs from "../routeRefs.json";
import {metrics} from "./metrics.mjs";
import {Shared} from "./Shared";
import {Photo} from "./Explore";
import {firstTrekDate,canMarkTrek} from "./routeDays.mjs";
import {meanFare,breakdown,supplies,estimateInputs} from "./budget.mjs";
import {returnPreview} from "./dates.mjs";
import {Itinerary,routeFor} from "./Itinerary";
import {budgetError,totalCost,calendarEnd} from "./budget.mjs";
import {packageName,comparisonFare,fareBasis} from "./selection.mjs";
import Passport from "./Passport";
import {Field,Specs} from "./Field";
import {Dates,Outlook,fits} from "./Outlook";
import {useEffect,useState} from "react";
import catalog from "../catalog.json";
import prices from "../prices.json";
import trails from "../trails.json";
import {CalendarDays,Mountain,CheckCircle2} from "lucide-react";

type Offer = typeof prices[number];
export function packages(offers:Offer[]){
  const current=new Map<string,Offer>();
  for(const o of offers){
    const last=current.get(o.url);
    if(o.price>0&&(!last || last.day<o.day)) current.set(o.url,o);
  }
  return catalog.packages.map(p=>{const direct=current.get(p.tour_url)||prices.find(o=>o.url===p.tour_url&&o.price>0);const avg=direct?0:meanFare(p,catalog.packages,current);return {...p,metrics:metrics(p,refs),average:!!avg,difficulty:({"2/5":"Dễ","3/5":"Trung bình","4/5":"Khó","5/5":"Rất khó","Trung bình đến khó":"Khó"} as Record<string,string>)[p.difficulty||""]||p.difficulty,quote:direct||{url:p.tour_url,price:avg||p.list_vnd||p.price_vnd,day:p.spec_day||"",trail:p.destination_id,tour:p.peak_name}}})
    .sort((a,b)=>a.quote.price-b.quote.price);
}
type Pack=ReturnType<typeof packages>[number];
type Trip={qty?:Record<string,number>,reserve?:number,span?:number,id:string,pack:number,date:string,people:number,extra:number,porter:number,gear:number,items:string[],price:number,done:boolean};
type Post={id:string,trail:number,kind:string,body:string,created:string,stars:number};
const money=(v:number)=>v.toLocaleString("vi-VN")+" ₫";
const items=["Giày trekking","Áo mưa","Đèn pin","Nước uống","Đồ ăn nhẹ","Bộ sơ cứu","Giấy tờ","Sạc dự phòng",...gearNames.slice(1).filter(x=>x!=="Giày trekking")];
const covered=(d:Trip)=>items.filter(x=>kitStatus(d,x).covered).length;
const amount=(p:Trip)=>totalCost(p);
function today(){return new Date(Date.now()+7*3600000).toISOString().slice(0,10)}
function calendar(p:Trip,k:Pack){
  const day=(n:number)=>new Date(Date.parse(p.date)+86400000*n).toISOString().slice(0,10).replaceAll("-","");
  const text=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Trek Tales//VN","BEGIN:VEVENT","UID:"+p.id+"@trektales","DTSTAMP:"+new Date().toISOString().replace(/[-:]/g,"").split(".")[0]+"Z","DTSTART;VALUE=DATE:"+day(0),"DTEND;VALUE=DATE:"+calendarEnd(p.date,Math.max(k.days||1,routeFor(k)?.steps.length||0),k.nights).replaceAll("-",""),"SUMMARY:Dự kiến đi "+k.peak_name,"URL:"+k.tour_url,"END:VEVENT","END:VCALENDAR",""].join("\r\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:"text/calendar"}));a.download="TrekTales.ics";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
export type EstimateDraft=Pick<Trip,"qty"|"reserve"|"pack"|"people"|"extra"|"porter"|"gear"|"items">;
export function Trips({draft:previousEstimate,back,guests=1,mode,packs,posts,visit,initial,scope,chosenDay}:{draft?:EstimateDraft,back?:(preview:{id:number,day:string},draft:EstimateDraft)=>void,guests?:number,chosenDay:string,mode:string,packs:Pack[],posts:Post[],visit:(id:number)=>void,initial:number,scope:string}){
 const key="trek.plans.v1."+scope;
 const [notice,notify]=useState("");
 const [loaded,setLoaded]=useState(false);
 const [plans,set]=useState<Trip[]>([]),[error,warn]=useState(""),[draft,edit]=useState<Trip|null>(null),[filter,choose]=useState(0);
 useEffect(()=>{try{const value=JSON.parse(localStorage.getItem(key)||"[]");if(!Array.isArray(value))throw Error();set(value);setLoaded(true)}catch{warn("Không đọc được kế hoạch trên thiết bị.")}},[key]);
 function save(next:Trip[],message=""){
   if(!loaded){warn("Chưa đọc được kế hoạch cũ. Tải lại trang trước khi lưu.");return}try{localStorage.setItem(key,JSON.stringify(next));set(next);edit(null);warn("");notify(message)}catch{warn("Chưa lưu được. Hãy kiểm tra dung lượng trình duyệt.")}
 }
 function start(k:Pack){notify("");warn("");edit({id:crypto.randomUUID(),pack:k.id,date:mode==="plan"?chosenDay:"",...estimateInputs(previousEstimate,k.id,guests),reserve:previousEstimate?.pack===k.id?previousEstimate.reserve??10:10,span:k.days||1,price:k.quote.price,done:false})}
 useEffect(()=>{if(mode==="plan")start(packs.find(p=>p.id===initial) || packs[0])},[mode,initial]);
 const find=(p:Trip)=>packs.find(k=>k.id===p.pack)!;
 const done=plans.filter(p=>p.done&&find(p));
 if(mode==="feed"){
   const publicPosts=posts.filter(p=>["review","comment"].includes(p.kind)&&(!filter||p.trail===filter));
   return <div className="tt feedTT"><h2>Chuyện trên đường</h2>
     <select aria-label="Lọc bài theo cung" value={filter} onChange={e=>choose(+e.target.value)}><option value={0}>Tất cả các cung</option>{trails.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>
     <h3>Thành viên chia sẻ</h3>
     {!publicPosts.length && <p>Chưa có bài công khai ở đây. Mở một cung để viết đánh giá đầu tiên.</p>}
     {publicPosts.map(p=><div className="trip" key={p.id}><button onClick={()=>visit(p.trail)}>{trails[p.trail-1].name} ↗</button><p>{p.created.slice(0,10)} {p.stars ? " · "+p.stars+" ★":""}</p>{!p.body.includes("data:image/webp;base64,")&&<div className="postCover"><Photo trail={trails[p.trail-1]}/><small>Ảnh minh họa</small></div>}<Shared body={p.body}/></div>)}
     <Field id={filter} visit={visit}/></div>
 }
 if(draft){
   const k=find(draft),d={...draft,span:k.days||1},issue=budgetError(d),parts=breakdown(d);
   const trekDate=firstTrekDate(routeFor(k),d.date);
   return <div className="tt"><h2>Dự toán chuyến đi</h2>
     <form onSubmit={e=>{e.preventDefault();if(issue||!fits(k.id,d.date))return;save([d,...plans.filter(p=>p.id!==d.id)],"Đã lưu kế hoạch "+k.peak_name+" ngày "+d.date.split("-").reverse().join("/")+" trên trình duyệt này.");e.currentTarget.closest("dialog")?.scrollTo(0,0);if(!back)window.scrollTo(0,0)}}>
     <label>Chọn tour<select value={k.id} onChange={e=>{const n=packs.find(p=>p.id===+e.target.value)!;edit({...d,pack:n.id,span:n.days||1,price:n.quote.price,done:false,date:""})}}>
     {packs.map(p=><option value={p.id} key={p.id}>{packageName(p)} · {comparisonFare(p,1,money)}</option>)}</select></label>
     <p>{[k.departure,k.days && k.days+" ngày",k.nights && k.nights+" đêm",k.schedule].filter(Boolean).join(" · ")}</p>
     <Specs p={k}/><p>{k.notes}</p><p>{k.average?"Ước tính trung bình các gói cùng cung, cùng số ngày. Chưa có giá riêng":"Giá tham khảo từ "+k.operator} · {k.quote.day.split("-").reverse().join("/")}</p>
     <label>Số người<input required type="number" min={k.id===30?5:1} max={100} value={d.people||""} onChange={e=>edit({...d,people:+e.target.value})}/></label>
     {!issue&&<div className="liveCost" aria-live="polite"><b>{money(amount(d))} cả nhóm</b><span>{money(Math.round(amount(d)/d.people))} / người</span><small>{fareBasis(k)&&fareBasis(k)+" · "}Đã tính {d.reserve??0}% dự phòng · Chưa gồm khoản để 0</small></div>}
     <Dates key={k.id} id={k.id} value={d.date} pick={day=>edit({...d,date:day,done:false})}/>
     <label>Ngày khởi hành dự kiến<input required type="date" min={d.done?"2000-01-01":today()} max="2099-12-31" value={d.date} onChange={e=>edit({...d,date:e.target.value,done:d.done&&(e.target.value===d.date||canMarkTrek(routeFor(k),e.target.value,today()))})}/></label>
     <Itinerary p={k} start={d.date}/>
     {d.date && <>{trekDate!==d.date&&<p>Ngày leo đầu tiên là {trekDate.split("-").reverse().join("/")} sau đêm di chuyển. Dự báo mặc định theo ngày leo.</p>}<Outlook key={k.destination_id} id={k.destination_id} date={trekDate}/></>}
     <details className="prepTT"><summary>Đi lần đầu, cần tính thêm gì?</summary><p>Kiểm tra vé đến điểm đón và về nhà, bữa ngoài tour, thuế và tiền thuê đồ. Chỉ nhập khoản chưa gồm trong giá. Số 0 nghĩa là chưa tính, không có nghĩa được miễn phí.</p><p>Hỏi trước nhà tour về giày, áo mưa, gậy, nước, chỗ nghỉ và nhà vệ sinh. Người mang đồ thường báo giá theo nhóm hoặc theo kg.</p></details>
     <details className="costBox"><summary>Hành trang · {covered(d)}/{items.length} mục đã có hoặc dự tính</summary>
     <p>Đánh dấu khi cả nhóm đã có sẵn. Đồ dự tính mua hoặc thuê chưa được đặt.</p>
     {items.map(x=>{const status=kitStatus(d,x);return <label key={x} className="tick"><input type="checkbox" checked={status.own} onChange={e=>edit({...d,items:e.target.checked?[...d.items,x]:d.items.filter(t=>t!==x)})}/>{x}{status.included?" · Tour có":""}{status.planned?" · Dự tính "+status.planned+"/"+d.people:""}{status.own?" · Đã có":""}</label>})}</details>
     <details className="costBox" open><summary>Hành trang & porter · {d.span} ngày</summary>
     <p>Nhập số lượng cho cả nhóm. Đã có hoặc tour bao gồm thì để 0. Giá thuê nhân theo ngày, mua chỉ tính một lần.</p>
     <p>Chọn “Đã có” ở danh sách dưới nếu cả nhóm đã chuẩn bị đủ. Gợi ý chỉ thêm phần còn thiếu của gậy, giày, balo, mỗi người một bộ. Kiểm tra lại với nhà tour trước khi thuê.</p>
     <button className="green" disabled={!!issue} type="button" onClick={()=>edit({...d,qty:starterKit(d)})}>Tự tính đồ thuê cho người mới</button>
     <button type="button" onClick={()=>edit({...d,qty:{}})}>Xóa số lượng thuê và mua</button>
     {supplies.map((s,i)=><div className="gearItem" key={i}><strong>{s.name}</strong>
     {!i&&<p>Người hỗ trợ riêng. Đơn giá mẫu tại Fansipan, chưa xác nhận cho gói này.</p>}
     {i>0&&kitStatus(d,gearNames[i]).included&&<p>Gói đã có mục này. Chỉ nhập nếu cần thêm.</p>}
     {i>0&&kitStatus(d,gearNames[i]).planned>0&&(kitStatus(d,gearNames[i]).own||kitStatus(d,gearNames[i]).included||kitStatus(d,gearNames[i]).planned>d.people)&&<p role="alert">Có thể tính trùng. Chi phí vẫn tính cả số lượng bạn nhập.</p>}
     {["r","b"].map(m=>{const buy=m==="b",unit=buy?s.buy:s.rent,key=i+m,q=d.qty?.[key]||0;if(!unit)return null;
     return <div className="costLine" key={m}><a href={buy||!i?s.url:"https://uptrail.vn/"} target="_blank" rel="noreferrer">{buy?"Mua":"Thuê"} ↗<small>{money(unit)}{buy?"":" / ngày"}</small></a>
     <input aria-label={(buy?"Mua ":"Thuê ")+s.name} type="number" min={0} max={100} placeholder="0" value={q||""} onChange={e=>edit({...d,qty:{...d.qty,[key]:+e.target.value}})}/><b>{money(unit*q*(buy?1:d.span))}</b></div>})}</div>)}
     <small>Giá mẫu 14/12/2026 · Thuê theo UpTrail, mua theo WeTrek, porter theo Wild Adventure tại Fansipan. Các tuyến khác dùng chung mức tham khảo. Kiểm tra mẫu, phí giao hàng và giá thực tế tại nguồn.</small></details>
     <details className="costBox" open={!!(d.extra||d.porter||d.gear)}><summary>Khoản khác chưa có trong tour</summary>
     {(["extra","porter","gear"] as const).map((f,i)=><label key={f}>{["Đi lại, ăn uống khác / người (₫)","Phụ phí porter cả nhóm (₫)","Dụng cụ khác cả nhóm (₫)"][i]}<input type="number" min={0} max={100000000} value={d[f]||""} placeholder="0" onChange={e=>edit({...d,[f]:+e.target.value})}/></label>)}</details>
     <label>Dự phòng (% trên tổng chi phí)<input type="number" min={0} max={100} value={d.reserve??0} onChange={e=>edit({...d,reserve:+e.target.value})}/></label>
     <p>Chưa tính các khoản để 0, bao gồm chi phí tự đến điểm đón nếu chưa nhập.</p>
     {d.date&&!fits(k.id,d.date)&&<p role="alert">Ngày này ngoài lịch thường lệ. Tổng dưới đây dùng giá tham khảo của gói, chưa gồm phụ phí đi riêng. Chọn ngày phù hợp để lưu hoặc đặt tour.</p>}
     {issue?<p role="alert">{issue}</p>:<><div className="trip" aria-live="polite">Giá dự tính {money(d.price)} × {d.people}{fareBasis(k)&&<p>{fareBasis(k)}</p>}<h3>{money(amount(d))}</h3>{d.people>0 && money(Math.round(amount(d)/d.people))+" / người"}
     {amount(d)>0&&<div className="budgetViz"><div>{parts.map((v,i)=><i key={i} style={{width:100*v/amount(d)+"%"}}/>)}</div>
     {["Tour","Đi lại & chi khác","Porter","Đồ khác","Thuê đồ","Mua đồ","Dự phòng"].map((n,i)=><div key={n}><i/>{n}<b>{money(parts[i])}</b></div>)}</div>}
     {d.price!==k.quote.price && <button type="button" onClick={()=>edit({...d,price:k.quote.price})}>Dùng giá mới · {comparisonFare(k,1,money)}</button>}</div>
     <p>{k.id===29?"Chưa gồm VAT, tiền tip và chi riêng. ":""}Dự toán chưa giữ chỗ. Xác nhận giá, dịch vụ và ngày khởi hành khi đặt với nhà tour.</p>
     {d.date&&fits(k.id,d.date)&&!k.average&&d.date>=today()&&d.date<="2099-12-31"&&!issue&&d.price===k.quote.price?<a className="green bookTT" href={k.tour_url} target="_blank" rel="noreferrer">Đặt tại {k.operator} ↗</a>:<p>{k.average?"Liên hệ nhà tour để xác nhận giá trước khi đặt.":"Chọn ngày đi, số khách và giá hiện hành để mở liên kết đặt tour."}</p>}</>}
     {!issue&&<details className="costBox"><summary>Chia sẻ dự toán với nhóm</summary><textarea aria-label="Nội dung chia sẻ" readOnly onFocus={e=>e.target.select()} value={[shareTrip(k,routeFor(k),d.date),...(fareBasis(k)?[fareBasis(k)+" "+money(d.price)+"/người"]:[]),d.people+" người · "+money(amount(d))+" · "+money(Math.round(amount(d)/d.people))+"/người",...["Tour","Đi lại & chi khác","Porter","Đồ khác","Thuê","Mua","Dự phòng"].map((n,i)=>n+" "+money(parts[i])),"Dự tính, chưa xác nhận chỗ. "+k.tour_url].join("\n")} rows={7}/><p>Chạm vào nội dung để chọn và sao chép.</p></details>}
     <p>Lưu trên trình duyệt này {scope==="guest"?"ở chế độ khách":"theo tài khoản"}.</p>
     <button className="green" disabled={!loaded||!!issue||!!d.date&&!fits(k.id,d.date)}>Lưu kế hoạch</button><button type="button" onClick={()=>{if(back&&!plans.some(p=>p.id===d.id))back(returnPreview(k.id,d.date,today()),d);else edit(null)}}>{back&&!plans.some(p=>p.id===d.id)?"Quay lại tour này":"Quay lại"}</button><p role="alert">{error}</p></form></div>
 }
 return <div className="tt">{notice&&<div className="trip" role="status"><b>{notice}</b> <button onClick={()=>notify("")}>Đóng</button></div>}<h2>Hộ chiếu trekking</h2>
 <Passport scope={scope} completed={done.map(x=>({id:x.id,name:trails[find(x).destination_id-1].name,date:x.date}))}/>
 <h3>Kế hoạch của tôi</h3>
 <button className="green" onClick={()=>start(packs[0])}><CalendarDays/>Tạo chuyến đi</button><p role="alert">{error}</p>
 {[...plans].sort((a,b)=>a.date.localeCompare(b.date)).map(p=>{const k=find(p);if(!k)return <p key={p.id}>Gói #{p.pack} ngày {p.date} đã ngừng hiển thị. Kế hoạch vẫn được giữ trên thiết bị.</p>;return <div key={p.id} className="trip"><button onClick={()=>visit(k.destination_id)}>{k.peak_name} ↗</button>
 <p>{p.date.split("-").reverse().join("/")} · {p.people} người · {money(amount(p))}</p><p>{k.operator} · Hành trang {covered(p)}/{items.length}</p>
 <div className="actions"><button onClick={()=>{notify("");edit(p)}}>Chỉnh sửa</button><button onClick={()=>calendar(p,k)}>Tải lịch</button><button onClick={()=>edit(p)}>Xem dự toán và đặt tour</button>
 {!p.done&&p.date===today()&&routeFor(k)?.evening&&<p>Hôm nay lên xe. Bạn có thể đánh dấu “Đã chinh phục” từ ngày mai khi đã leo xong.</p>}
 {(p.done||canMarkTrek(routeFor(k),p.date,today())) && <button onClick={()=>save(plans.map(x=>x.id===p.id?{...p,done:!p.done}:x))}><CheckCircle2/>{p.done?"Bỏ hoàn thành":"Đã chinh phục"}</button>}
 <button onClick={()=>{if(confirm("Xóa kế hoạch này trên thiết bị?"))save(plans.filter(x=>x.id!==p.id))}}>Xóa</button></div></div>})}</div>
}
