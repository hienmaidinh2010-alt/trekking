import {useState,useEffect,useRef} from "react";
import trails from "../trails.json";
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
 const touch=useRef<[number,number]|null>(null);
 const [direction,turn]=useState(0);
 const i=page==="blank"?list.length:Math.max(0,list.findIndex(e=>e.id===page)),v=list[i],peak=trails.find(t=>t.name===v?.name);
 function flip(delta:number){
  const next=i+delta;
  if(next<0||next>list.length)return;
  turn(delta);go(list[next]?.id??"blank");N("");
 }
 const count=new Set(list.map(x=>x.name.toLowerCase())).size;
 async function update(next:Entry[],id:string,msg:string){
 B(true);try{await access(scope,next);set(next);go(id);edit(null);N(msg)}catch{N("Chưa lưu được. Kiểm tra dung lượng trình duyệt rồi thử lại.")}finally{B(false)}
 }
 const linked=completed.some(x=>x.id===draft?.id);
 return <div className="ttPass">
 <div className="noticeTT"><b>{count} địa điểm · {list.length} chuyến đã đi</b><button className="green" disabled={!ready||busy||!!draft} onClick={()=>{edit(blank());N("")}}>＋ Thêm chuyến đã đi</button></div>
 {notice&&<p role="status"><b>{notice}</b></p>}
 {draft?<form className="trip" onSubmit={e=>{
 e.preventDefault();if(!draft.name.trim()||!draft.date||draft.date>today()||busy)return N("Nhập địa điểm và ngày đã đi.");
 const item={...draft,name:draft.name.trim(),id:draft.id||crypto.randomUUID()};
 if(list.some(x=>x.id!==item.id&&x.date===item.date&&x.name.toLowerCase()===item.name.toLowerCase()))return N("Chuyến này đã có dấu. Mở lại chuyến để thêm ảnh.");
 update([item,...data.filter(x=>x.id!==item.id)],item.id,"Đã lưu dấu "+item.name+" vào hộ chiếu.")
 }}>
 <h3>{draft.id?"Sửa kỷ niệm":"Ghi lại chuyến đi cũ"}</h3>
 <label>Địa điểm<input required readOnly={linked} placeholder="Chọn hoặc tự nhập tên địa điểm" list="summits" maxLength={60} value={draft.name} onChange={e=>edit({...draft,name:e.target.value})}/></label>
 <datalist id="summits">{trails.map(t=><option key={t.id} value={t.name}/>)}</datalist>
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
 <>{list.length>0&&<div className="pageNav"><button disabled={!i} onClick={()=>flip(-1)}>← Trước</button><small aria-live="polite">{v?"Chuyến "+(i+1)+" / "+list.length:"Trang trống"}</small><button disabled={!v} onClick={()=>flip(1)}>{i===list.length-1?"Trang trống":"Sau"} →</button></div>}
 <div className="ttBook" tabIndex={0} role="group" aria-label="Hộ chiếu. Vuốt ngang hoặc dùng phím mũi tên để lật trang"
 onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();flip(e.key==="ArrowLeft"?-1:1)}}}
 onTouchStart={e=>{touch.current=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null}}
 onTouchEnd={e=>{const start=touch.current;touch.current=null;if(!start)return;const end=e.changedTouches[0],dx=end.clientX-start[0];if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(end.clientY-start[1])*1.5)flip(dx<0?1:-1)}}>
 {direction!==0&&<i key={page} aria-hidden="true" className={direction>0?"leafNext":"leafPrev"} onAnimationEnd={()=>turn(0)}/>}
 <div><small>VIỆT NAM • TREK TALES</small>
 <div className="ttInk" style={{color:["#2b6358","#a84532","#305783"][i%3]}}><small>★ TREKKING ★</small>
 <svg viewBox="0 0 130 52" width="112" fill="none" stroke="currentColor" strokeWidth="3"><path d="M2 48 38 12 55 29 80 3 128 48Z M24 26l14-3 6 6 6-5M62 22l13-4 5 6 8-7 13 6 M28 48l27-19"/></svg>
 <b>{v?.name||"CHỜ ĐÓNG DẤU"}</b>{peak&&peak.h>0&&<small>{peak.h.toLocaleString("vi-VN")} m</small>}
 <span>{v?v.date.split("-").reverse().join("/"):"DD / MM / YYYY"}</span></div>
 <small>HỘ CHIẾU TREKKING</small></div>
 <div><small>KỶ NIỆM • {String(i+1).padStart(2,"0")}</small>
 <div className="ttPrints">{(["pic","medal"] as const).map(k=><figure key={k}>{v?.[k]?<img src={v[k]} alt={k==="pic"?"Kỷ niệm":"Huy chương"}/>:<svg viewBox="0 0 80 70" width="70" stroke="#987345" fill="none" strokeWidth="2"><path d={k==="pic"?"M5 9h70v52H5Z M6 54l20-23 17 16 9-10 22 19 M55 23a6 6 0 1 0 .1 0":"M15 3h15l13 21 M65 3H50L36 24 M40 23a21 21 0 1 0 .1 0 M40 31l4 8 9 1-7 7 1 9-7-5-8 5 2-9-7-7 9-1Z"}/></svg>}<figcaption>{k==="pic"?"Ảnh chuyến đi":"Huy chương"}</figcaption></figure>)}</div>
 <p>{v?.note||(v?"Thêm ảnh và ghi chú cho chuyến đi này.":"Từng đi trek rồi? Thêm địa điểm và ngày đi để nhận dấu đầu tiên.")}</p>
 {!v&&<button disabled={!ready} onClick={()=>edit(blank())}>＋ Ghi chuyến đi</button>}
 {v&&<button disabled={!ready} onClick={()=>{edit(v);N("")}}>Thêm ảnh / Sửa kỷ niệm</button>}</div></div>
 {!!v?.extra?.length&&<div className="albumTT">{v.extra.map((src,j)=><a key={j} href={src} download={"trek-"+j+".jpg"}><img src={src} alt={"Ảnh chuyến đi "+(j+1)}/>Tải ảnh {j+1}</a>)}</div>}
 {list.length>0&&<p>Vuốt ngang hoặc dùng phím ← → để lật trang.</p>}</>}
 <p>Ảnh và dấu tự ghi chỉ lưu trên trình duyệt này {scope==="guest"?"ở chế độ khách":"theo tài khoản"}. Xóa dữ liệu trình duyệt sẽ mất kỷ niệm. Hãy giữ ảnh gốc.</p>
 </div>
}
