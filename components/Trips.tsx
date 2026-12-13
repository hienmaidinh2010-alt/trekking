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
    if(!last || last.day<o.day) current.set(o.url,o);
  }
  return catalog.packages.map(p=>({...p,difficulty:({"2/5":"Dễ","3/5":"Trung bình","4/5":"Khó","5/5":"Rất khó","Trung bình đến khó":"Khó"} as Record<string,string>)[p.difficulty||""]||p.difficulty,quote:current.get(p.tour_url) || prices.find(o=>o.url===p.tour_url)!}))
    .sort((a,b)=>a.quote.price-b.quote.price);
}
type Pack=ReturnType<typeof packages>[number];
type Trip={id:string,pack:number,date:string,people:number,extra:number,porter:number,gear:number,items:string[],price:number,done:boolean};
type Post={id:string,trail:number,kind:string,body:string,created:string,stars:number};
const money=(v:number)=>v.toLocaleString("vi-VN")+" ₫";
const items=["Giày trekking","Áo mưa","Đèn pin","Nước uống","Đồ ăn nhẹ","Bộ sơ cứu","Giấy tờ","Sạc dự phòng"];
const amount=(p:Trip)=>(p.price+p.extra)*p.people+p.porter+p.gear;
function today(){return new Date(Date.now()+7*3600000).toISOString().slice(0,10)}
function calendar(p:Trip,k:Pack){
  const day=(n:number)=>new Date(Date.parse(p.date)+86400000*n).toISOString().slice(0,10).replaceAll("-","");
  const text=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Trek Tales//VN","BEGIN:VEVENT","UID:"+p.id+"@trektales","DTSTAMP:"+new Date().toISOString().replace(/[-:]/g,"").split(".")[0]+"Z","DTSTART;VALUE=DATE:"+day(0),"DTEND;VALUE=DATE:"+day(k.days||1),"SUMMARY:Dự kiến đi "+k.peak_name,"URL:"+k.tour_url,"END:VEVENT","END:VCALENDAR",""].join("\r\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:"text/calendar"}));a.download="TrekTales.ics";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
export function Trips({guests=1,mode,packs,posts,visit,initial,scope,chosenDay}:{guests?:number,chosenDay:string,mode:string,packs:Pack[],posts:Post[],visit:(id:number)=>void,initial:number,scope:string}){
 const key="trek.plans.v1."+scope;
 const [plans,set]=useState<Trip[]>([]),[error,warn]=useState(""),[draft,edit]=useState<Trip|null>(null),[filter,choose]=useState(0);
 useEffect(()=>{try{set(JSON.parse(localStorage.getItem(key)||"[]"))}catch{warn("Không đọc được kế hoạch trên thiết bị.")}},[key]);
 function save(next:Trip[]){
   try{localStorage.setItem(key,JSON.stringify(next));set(next);edit(null);warn("")}catch{warn("Chưa lưu được. Hãy kiểm tra dung lượng trình duyệt.")}
 }
 function start(k:Pack){edit({id:crypto.randomUUID(),pack:k.id,date:mode==="plan"?chosenDay:"",people:guests,extra:0,porter:0,gear:0,items:[],price:k.quote.price,done:false})}
 useEffect(()=>{if(mode==="plan")start(packs.find(p=>p.id===initial) || packs[0])},[mode,initial]);
 const find=(p:Trip)=>packs.find(k=>k.id===p.pack)!;
 const done=plans.filter(p=>p.done), count=new Set(done.map(p=>find(p).destination_id)).size;
 if(mode==="feed"){
   const publicPosts=posts.filter(p=>["review","comment"].includes(p.kind)&&(!filter||p.trail===filter));
   return <div className="tt feedTT"><h2>Chuyện trên đường</h2>
     <select aria-label="Lọc bài theo cung" value={filter} onChange={e=>choose(+e.target.value)}><option value={0}>Tất cả các cung</option>{trails.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>
     <h3>Thành viên chia sẻ</h3>
     {!publicPosts.length && <p>Chưa có bài công khai ở đây. Mở một cung để viết đánh giá đầu tiên.</p>}
     {publicPosts.map(p=><div className="trip" key={p.id}><button onClick={()=>visit(p.trail)}>{trails[p.trail-1].name} ↗</button><p>{p.created.slice(0,10)} {p.stars ? " · "+p.stars+" ★":""}</p><p style={{whiteSpace:"pre-wrap"}}>{p.body}</p></div>)}
     <Field id={filter} visit={visit}/></div>
 }
 if(draft){
   const d=draft,k=find(d);
   return <div className="tt"><h2>Dự toán chuyến đi</h2>
     <form onSubmit={e=>{e.preventDefault();if(!fits(k.id,d.date)||(k.id===30&&d.people<5))return;save([d,...plans.filter(p=>p.id!==d.id)])}}>
     <label>Chọn tour<select value={k.id} onChange={e=>{const n=packs.find(p=>p.id===+e.target.value)!;edit({...d,pack:n.id,price:n.quote.price,done:false,date:""})}}>
     {packs.map(p=><option value={p.id} key={p.id}>{p.peak_name} · {p.quote.tour} · {money(p.quote.price)}</option>)}</select></label>
     <p>{[k.departure,k.days && k.days+" ngày",k.nights && k.nights+" đêm",k.schedule].filter(Boolean).join(" · ")}</p>
     <Specs p={k}/><p>{k.notes}</p><p>Giá tham khảo từ {k.operator} · {k.quote.day.split("-").reverse().join("/")}</p>
     <Dates key={k.id} id={k.id} value={d.date} pick={day=>edit({...d,date:day,done:false})}/>
     <label>Ngày khởi hành dự kiến<input required type="date" min={d.done?"2000-01-01":today()} max="2099-12-31" value={d.date} onChange={e=>edit({...d,date:e.target.value,done:d.done&&e.target.value<=today()})}/></label>
     {d.date && <Outlook key={k.destination_id} id={k.destination_id} date={d.date}/>}
     <details className="prepTT"><summary>Đi lần đầu, cần tính thêm gì?</summary><p>Kiểm tra vé đến điểm đón và về nhà, bữa ngoài tour, thuế và tiền thuê đồ. Chỉ nhập khoản chưa gồm trong giá. Số 0 nghĩa là chưa tính, không có nghĩa được miễn phí.</p><p>Hỏi trước nhà tour về giày, áo mưa, gậy, nước, chỗ nghỉ và nhà vệ sinh. Người mang đồ thường báo giá theo nhóm hoặc theo kg.</p></details>
     {(["people","extra","porter","gear"] as const).map((f,i)=><label key={f}>{["Số người","Đi lại và chi khác / người (₫)","Người mang đồ cho nhóm (porter, ₫)","Thuê dụng cụ cả nhóm (₫)"][i]}<input required={i===0} type="number" step={1} min={i===0?(k.id===30?5:1):0} max={i===0?100:100000000} value={d[f]||""} placeholder="0" onChange={e=>edit({...d,[f]:Number(e.target.value)})}/></label>)}
     {d.date&&!fits(k.id,d.date)?<p role="alert">Ngày này ngoài lịch thường lệ. Hãy chọn lại ngày gợi ý hoặc hỏi nhà tour về lịch riêng.</p>:k.id===30&&d.people<5?<p role="alert">Giá ghép đoàn yêu cầu từ 5 người. Chọn gói khác hoặc tăng số người để tính đúng mức giá.</p>:<><div className="trip" aria-live="polite">Giá dự tính {money(d.price)} × {d.people}<h3>{money(amount(d))}</h3>{d.people>0 && money(Math.round(amount(d)/d.people))+" / người"}
     {amount(d)>0&&<div className="budgetViz"><div>{[d.price*d.people,d.extra*d.people,d.porter,d.gear].map((v,i)=><i key={i} style={{width:100*v/amount(d)+"%"}}/>)}</div>
     {["Tour","Đi lại & chi khác","Porter","Dụng cụ"].map((n,i)=><div key={n}><i/>{n}<b>{money([d.price*d.people,d.extra*d.people,d.porter,d.gear][i])}</b></div>)}</div>}
     {d.price!==k.quote.price && <button type="button" onClick={()=>edit({...d,price:k.quote.price})}>Dùng giá mới {money(k.quote.price)}</button>}</div>
     <p>{k.id===29?"Chưa gồm VAT, tiền tip và chi riêng. ":""}Dự toán chưa giữ chỗ. Xác nhận giá, dịch vụ và ngày khởi hành khi đặt với nhà tour.</p>
     {d.date&&d.date>=today()&&d.people>=1&&d.people<=100&&Number.isInteger(d.people)&&d.price===k.quote.price&&d.extra>=0&&d.porter>=0&&d.gear>=0?<a className="green bookTT" href={k.tour_url} target="_blank" rel="noreferrer">Đặt tại {k.operator} ↗</a>:<p>Chọn ngày đi, số khách và giá hiện hành để mở liên kết đặt tour.</p>}</>}
     <h3>Hành trang · {d.items.length}/{items.length}</h3>
     {items.map(x=><label key={x} className="tick"><input type="checkbox" checked={d.items.includes(x)} onChange={e=>edit({...d,items:e.target.checked?[...d.items,x]:d.items.filter(t=>t!==x)})}/>{x}</label>)}
     <p>Lưu trên trình duyệt này {scope==="guest"?"ở chế độ khách":"theo tài khoản"}.</p>
     <button className="green">Lưu kế hoạch</button><button type="button" onClick={()=>edit(null)}>Quay lại</button><p role="alert">{error}</p></form></div>
 }
 return <div className="tt"><h2>Hộ chiếu trekking</h2>
 <div className="trip"><strong><Mountain/>{count} / {trails.length} đỉnh</strong><progress max={trails.length} value={count}/><p>{done.length} chuyến hoàn thành · {count>=10?"Nhà thám hiểm":count>=3?"Người băng rừng":count?"Dấu chân đầu tiên":"Chờ dấu chân đầu tiên"}</p>
 {done.length>0 && <p>Đỉnh cao nhất · {Math.max(...done.map(p=>trails[find(p).destination_id-1].h))} m</p>}</div>
 <p>Lịch cá nhân lưu trên trình duyệt này. Thành tích do bạn tự đánh dấu.</p>
 <button className="green" onClick={()=>start(packs[0])}><CalendarDays/>Tạo chuyến đi</button><p role="alert">{error}</p>
 {[...plans].sort((a,b)=>a.date.localeCompare(b.date)).map(p=>{const k=find(p);return <div key={p.id} className="trip"><button onClick={()=>visit(k.destination_id)}>{k.peak_name} ↗</button>
 <p>{p.date} · {p.people} người · {money(amount(p))}</p><p>{k.operator} · Hành trang {p.items.length}/{items.length}</p>
 <div className="actions"><button onClick={()=>edit(p)}>Chỉnh sửa</button><button onClick={()=>calendar(p,k)}>Tải lịch</button><button onClick={()=>edit(p)}>Xem dự toán và đặt tour</button>
 {p.date<=today() && <button onClick={()=>save(plans.map(x=>x.id===p.id?{...p,done:!p.done}:x))}><CheckCircle2/>{p.done?"Bỏ hoàn thành":"Đã chinh phục"}</button>}
 <button onClick={()=>{if(confirm("Xóa kế hoạch này trên thiết bị?"))save(plans.filter(x=>x.id!==p.id))}}>Xóa</button></div></div>})}</div>
}
