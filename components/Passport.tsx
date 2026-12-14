import world from "../world.json";
import {bookPages,turnBy,passportPlaces} from "./book.mjs";
import {useState,useEffect,useRef} from "react";
import trails from "../trails.json";
const placeFor=passportPlaces(trails,world);
type Entry={id:string,name:string,date:string,note:string,pic:string,medal:string,extra?:string[]};
const today=()=>new Date(Date.now()+25200000).toISOString().slice(0,10);
const blank=():Entry=>({id:"",name:"",date:"",note:"",pic:"",medal:""});
function access(key:string,save?:Entry[]){
 return new Promise<Entry[]>((ok,fail)=>{
 const req=indexedDB.open("tt-passport",1);
 req.onupgradeneeded=()=>req.result.createObjectStore("books");
 req.onerror=req.onblocked=()=>fail();
 req.onsuccess=()=>{
 const db=req.result,tx=db.transaction("books",save?"readwrite":"readonly"),table=tx.objectStore("books");
 const op=save?table.put(save,key):table.get(key);
 tx.oncomplete=()=>ok(save||op.result||[]);tx.onabort=()=>fail();db.close()
 }
 })
}
async function photo(file:File){
 const img=await createImageBitmap(file);
 const ratio=Math.min(1,1400/Math.max(img.width,img.height)),canvas=document.createElement("canvas");
 canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));
 canvas.getContext("2d")!.drawImage(img,0,0,canvas.width,canvas.height);img.close();
 return canvas.toDataURL("image/jpeg",.84)
}
export default function Passport({scope,completed}:{scope:string,completed:{id:string,name:string,date:string}[]}){
 const [data,set]=useState<Entry[]>([]),[draft,edit]=useState<Entry|null>(null),[page,go]=useState(""),[busy,B]=useState(false),[notice,N]=useState(""),[ready,R]=useState(false);
 useEffect(()=>{access(scope).then(v=>{set(v);R(true)}).catch(()=>N("Không mở được hộ chiếu. Hãy cho phép lưu dữ liệu trên trình duyệt."))},[scope]);
 const list=[...data,...completed.filter(x=>!data.some(e=>e.id===x.id)).map(x=>({...blank(),...x}))].sort((a,b)=>b.date.localeCompare(a.date));
 const [opened,setOpened]=useState(false);
 const book=useRef<HTMLDivElement>(null);
 const cover=useRef<HTMLButtonElement>(null);
 function toggleBook(show:boolean){
  go("");turn(0);setOpened(show);
  requestAnimationFrame(()=> (show?book.current:cover.current)?.focus({preventScroll:true}));
 }
 const touch=useRef<[number,number]|null>(null);
 const [direction,turn]=useState(0);
 const pages=bookPages(list);
 const i=page==="blank"?pages.length:Math.max(0,pages.findIndex((x:{key:string})=>x.key===page)),frame=pages[i],v=frame?list[frame.trip]:undefined,peak=placeFor(v?.name);
 function flip(delta:number){
  const next=i+delta;
  if(next<0){toggleBook(false);return}
  if(!delta||next<0||next>pages.length)return;
  turn(delta);go(pages[next]?.key??"blank");N("");
 }
 const count=new Set(list.map(x=>placeFor(x.name).key)).size;
 async function update(next:Entry[],id:string,msg:string){
 B(true);try{await access(scope,next);set(next);setOpened(true);go(id);edit(null);N(msg)}catch{N("Chưa lưu được. Kiểm tra dung lượng trình duyệt rồi thử lại.")}finally{B(false)}
 }
 const linked=completed.some(x=>x.id===draft?.id);
 return <div className="ttPass">
 <div className="noticeTT"><b>{count} địa điểm · {list.length} chuyến đã đi</b><button className="green" disabled={!ready||busy||!!draft} onClick={()=>{edit(blank());N("")}}>＋ Thêm chuyến đã đi</button></div>
 {notice&&<p role="status"><b>{notice}</b></p>}
 {draft?<form className="trip" onSubmit={e=>{
 e.preventDefault();if(!draft.name.trim()||!draft.date||draft.date>today()||busy)return N("Nhập địa điểm và ngày đã đi.");
 const item={...draft,name:draft.name.trim(),id:draft.id||crypto.randomUUID()};
 if(list.some(x=>x.id!==item.id&&x.date===item.date&&placeFor(x.name).key===placeFor(item.name).key))return N("Chuyến này đã có dấu. Mở lại chuyến để thêm ảnh.");
 update([item,...data.filter(x=>x.id!==item.id)],item.id,"Đã lưu dấu "+item.name+" vào hộ chiếu.")
 }}>
 <h3>{draft.id?"Sửa kỷ niệm":"Ghi lại chuyến đi cũ"}</h3>
 <label>Địa điểm<input required readOnly={linked} placeholder="Chọn hoặc tự nhập tên địa điểm" list="summits" maxLength={60} value={draft.name} onChange={e=>edit({...draft,name:e.target.value})}/></label>
 <datalist id="summits">{trails.map(t=><option key={t.id} value={t.name}/>)}{Array.from(new Set(world.map(x=>x.name))).map(name=><option key={name} value={name}/>)}</datalist>
 <label>Ngày đã đi<input required readOnly={linked} type="date" max={today()} value={draft.date} onChange={e=>edit({...draft,date:e.target.value})}/></label>
 <label>Kỷ niệm<textarea maxLength={500} value={draft.note} onChange={e=>edit({...draft,note:e.target.value})}/></label>
 {(["pic","medal"] as const).map(k=><div key={k}><label>{k==="pic"?"Ảnh kỷ niệm":"Ảnh huy chương"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={async e=>{
 const f=e.target.files?.[0];e.target.value="";if(!f)return;
 B(true);N("");try{const url=await photo(f);edit(d=>d?{...d,[k]:url}:null)}catch{N("Không đọc được ảnh. Chọn ảnh JPG, PNG hoặc WebP.")}finally{B(false)}}}/></label>
 {draft[k]&&<><img src={draft[k]} alt="Xem trước" width="105"/><button type="button" disabled={busy} onClick={()=>edit({...draft,[k]:""})}>Gỡ ảnh</button></>}</div>)}
 <label>Album chuyến đi · tối đa 6 ảnh thêm<input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={busy||(draft.extra?.length||0)>=6} onChange={async e=>{
 const files=Array.from(e.target.files||[]);e.target.value="";const extra=[...(draft.extra||[])];
 if(files.length+extra.length>6)return N("Bạn còn có thể chọn "+(6-extra.length)+" ảnh.");
 B(true);N("");try{for(const f of files)extra.push(await photo(f));edit(d=>d?{...d,extra}:null)}catch{N("Không đọc được album. Hãy chọn ảnh JPG, PNG hoặc WebP.")}finally{B(false)}}}/></label>
 <div className="albumTT">{draft.extra?.map((src,j)=><button type="button" key={j} disabled={busy} onClick={()=>edit({...draft,extra:draft.extra?.filter((_,n)=>j!==n)})}><img src={src} alt={"Ảnh "+(j+1)}/>Gỡ ảnh {j+1}</button>)}</div>
 <button disabled={busy} className="green">{busy?"Đang xử lý…":"Lưu vào hộ chiếu"}</button> <button type="button" disabled={busy} onClick={()=>{edit(null);N("")}}>Hủy</button>
 {data.some(x=>x.id===draft.id)&&<button type="button" disabled={busy} onClick={()=>{if(confirm("Xóa kỷ niệm và ảnh đã lưu trên thiết bị?"))update(data.filter(x=>x.id!==draft.id),"","Đã xóa kỷ niệm.")}}>{linked?"Xóa ảnh và ghi chú":"Xóa chuyến"}</button>}</form>:
 <div className="passportStage" data-open={opened}>
 <div className="pageNav">
 {opened?<><button type="button" onClick={()=>flip(-1)}>{i?"← Trước":"← Bìa"}</button>
 <small aria-live="polite">{v?"Trang "+(i+1)+" / "+pages.length:"Trang trống"}</small>
 {i>0&&<button type="button" onClick={()=>toggleBook(false)}>Về bìa</button>}
 <button type="button" disabled={!v} onClick={()=>flip(1)}>{i===pages.length-1?"Trang trống":"Sau"} →</button></>:<small>NHẬT KÝ HÀNH TRÌNH</small>}
 </div>
 <div className="passportDesk">
 <button type="button" ref={cover} className="passportCover" tabIndex={opened?-1:0} aria-hidden={opened} aria-label="Mở hộ chiếu trekking" onClick={()=>toggleBook(true)} onKeyDown={e=>{if(e.key==="ArrowRight")toggleBook(true)}}>
 <small>TREK &amp; TALES</small>
 <b>HỘ CHIẾU<br/>TREKKING</b>
 <svg viewBox="0 0 200 150" width="175" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
 <circle cx="100" cy="75" r="69"/><circle cx="100" cy="75" r="63" strokeDasharray="2 4"/>
 <circle cx="125" cy="49" r="12"/><path d="M14 108 67 49 83 70 101 36 137 88 149 74 186 108Z M51 67l14-4 7 8 5-7 M83 70l12-9 9 7 7-8 15 12 M61 108l22-38 M58 116h84 M80 124h40"/>
 </svg>
 <small>TREK & TALES · {list.length} CHUYẾN</small>
 <span> Mở hộ chiếu → </span>
 </button>
 {opened&&<div ref={book} className="ttBook" tabIndex={0} role="group" aria-label="Hộ chiếu. Vuốt ngang hoặc dùng phím mũi tên để lật trang"
 onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();flip(e.key==="ArrowLeft"?-1:1)}}}
 onPointerDown={e=>{
  if(!e.isPrimary||e.button!==0||(e.target as Element).closest("a,button"))return;
  e.currentTarget.setPointerCapture(e.pointerId);touch.current=[e.clientX,e.clientY]
 }}
 onPointerCancel={()=>{touch.current=null}}
 onPointerUp={e=>{
  const start=touch.current;if(!start||!e.isPrimary)return;touch.current=null;
  const dx=e.clientX-start[0],dy=e.clientY-start[1];
  if(Math.abs(dx)+Math.abs(dy)<8){
   const rect=e.currentTarget.getBoundingClientRect();
   flip(e.clientX<rect.left+rect.width/2?-1:1)
  }else flip(turnBy(dx,dy))
 }}>
 {direction!==0&&<i key={page} aria-hidden="true" className={direction>0?"leafNext":"leafPrev"} onAnimationEnd={()=>turn(0)}/>}
 <div><small>{peak.country&&peak.country.toUpperCase()+" • "}TREK TALES</small>
 <div className="ttInk" style={{color:["#2b6358","#a84532","#305783"][i%3]}}><small>★ TREKKING ★</small>
 <svg viewBox="0 0 130 52" width="112" fill="none" stroke="currentColor" strokeWidth="3"><path d="M2 48 38 12 55 29 80 3 128 48Z M24 26l14-3 6 6 6-5M62 22l13-4 5 6 8-7 13 6 M28 48l27-19"/></svg>
 <b>{v?.name||"CHỜ ĐÓNG DẤU"}</b>{peak&&peak.h>0&&<small>{peak.h.toLocaleString("vi-VN")} m</small>}
 <span>{v?v.date.split("-").reverse().join("/"):"DD / MM / YYYY"}</span></div>
 <small>HỘ CHIẾU TREKKING</small></div>
 <div className="memoryPage">
 <small>{frame?.src?(frame.medal?"HUY CHƯƠNG":"KỶ NIỆM")+" · "+(frame.index+1)+" / "+frame.count:v?"NHẬT KÝ":"TRANG MỚI"}</small>
 {frame?.src&&<figure className="memoryPrint"><img draggable={false} src={frame.src} alt={(frame.medal?"Huy chương":"Kỷ niệm")+" · "+v?.name}/></figure>}
 {v?.note?<p>{v.note}</p>:!frame?.src&&<p>{v?"Lưu lại khoảnh khắc đáng nhớ của chuyến đi.":"Ghi lại một chuyến đi để nhận dấu mới."}</p>}
 <div className="memoryTools">
 {v?<button disabled={!ready} onClick={()=>{edit(v);N("")}}>Sửa kỷ niệm</button>:<button disabled={!ready} onClick={()=>edit(blank())}>＋ Ghi chuyến đi</button>}
 {frame?.src&&<a href={frame.src} download={"trek-"+(i+1)+".jpg"}>Tải ảnh ↓</a>}
 </div></div>
 <button type="button" className="turnEdge prevEdge" aria-label={i?"Lật trang trước":"Đóng hộ chiếu"} onClick={()=>flip(-1)}>‹</button>
 {v&&<button type="button" className="turnEdge nextEdge" aria-label="Lật trang sau" onClick={()=>flip(1)}>›</button>}
 </div>}
 </div>
 <p>{opened?"Bấm mép trang, kéo chuột hoặc vuốt ngang để lật từng ảnh.":"Chạm vào bìa để mở trang đầu tiên."}</p></div>}
 <p>Ảnh và dấu tự ghi chỉ lưu trên trình duyệt này {scope==="guest"?"ở chế độ khách":"theo tài khoản"}. Xóa dữ liệu trình duyệt sẽ mất kỷ niệm. Hãy giữ ảnh gốc.</p>
 </div>
}
