import {crewFields} from "./crewFields.mjs";
import {crewMonths} from "./crewMonths.mjs";
import {Shared,Attach,attach} from "./Shared";
import {useEffect,useState,useRef} from "react";
import type {SupabaseClient,User} from "@supabase/supabase-js";
import {Users,MessageCircle,UserRound,Send} from "lucide-react";
import trails from "../trails.json";
type Profile={id:string,nickname:string,bio:string,pace:string,trail:number|null,departure:string|null,seeking:boolean};
type Msg={id:number,sender:string,recipient:string,body:string,created:string};
const today=()=>new Date(Date.now()+25200000).toISOString().slice(0,10);
const date=(s:string)=>s.split("-").reverse().join("/");
const paces=["Đi thong thả","Tốc độ vừa","Đi nhanh"];
export default function Crew({db,user,login,book}:{book:()=>void,db:SupabaseClient|null,user:User|null,login:()=>void}){
 const [publish,setPublish]=useState(false),[seen,Seen]=useState<string[]>([]);
 const key="trek.board."+(user?.id||"guest");
 useEffect(()=>{try{Seen(JSON.parse(localStorage.getItem(key)||"[]"))}catch{}},[key]);
 const stamp=(p:Profile)=>[p.id,p.trail,p.departure].join("/");
 const [tab,T]=useState(0),[people,P]=useState<Profile[]>([]),[messages,M]=useState<Msg[]>([]),[peer,C]=useState(""),[filter,F]=useState(""),[day,D]=useState(""),[note,N]=useState(""),[ready,R]=useState(false),[busy,B]=useState(false),[draft,S]=useState(""),[error,E]=useState("");
 const banner=useRef<HTMLParagraphElement>(null);
 useEffect(()=>{if(note)banner.current?.scrollIntoView({block:"center"})},[note,tab]);
 const log=useRef<HTMLDivElement>(null),seq=useRef(0);
 const me=people.find(p=>p.id===user?.id),other=people.find(p=>p.id===peer);
 const fields=crewFields(me?.bio);
 async function refresh(){
  if(!db||!user)return;
  const n=++seq.current;
  const [a,b]=await Promise.all([db.from("trek_profiles").select("*"),db.from("trek_messages").select("*").order("id",{ascending:false}).limit(500)]);
  if(n!==seq.current)return;
  if(a.error||b.error){E("Chưa kết nối được dữ liệu ghép đội. Hãy thử lại sau.");return}
  E("");P(a.data||[]);M((b.data||[]).reverse());R(true);
 }
 useEffect(()=>{if(!user)return;refresh();const timer=setInterval(()=>{if(!document.hidden)refresh()},tab===2?7000:20000);return()=>{seq.current++;clearInterval(timer)}},[tab,user?.id]);
 useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight},[peer,messages[messages.length-1]?.id,tab]);
 const chats=Array.from(new Set([...messages].reverse().map(m=>m.sender===user?.id?m.recipient:m.sender)));
 const active=people.filter(p=>p.seeking&&p.departure&&p.departure>=today()&&(!filter||p.trail===+filter))
 const list=active.filter(p=>!day||p.departure!.slice(0,7)===day).sort((a,b)=>Number(b===me)-Number(a===me)||Number(seen.includes(stamp(a)))-Number(seen.includes(stamp(b)))||a.departure!.localeCompare(b.departure!));
 const months:string[]=crewMonths(active.map(p=>p.departure!),day)
 const fresh=list.filter(p=>p!==me&&!seen.includes(stamp(p)));
 function mark(){const ids=Array.from(new Set([...seen,...list.map(stamp)]));Seen(ids);try{localStorage.setItem(key,JSON.stringify(ids))}catch{}}
 
 function switchTo(i:number){setPublish(false);N("");T(i)}
 function chat(id:string){if(peer!==id)S("");C(id);switchTo(me?2:1);if(!me)N("Tạo hồ sơ trước khi nhắn tin. Bạn có thể để trống ngày đi.")}
 const avatar=(p:Profile)=><div className="crewAvatar">{p.nickname.slice(0,1).toUpperCase()}</div>;
 return <div className="crew">
 <small>TREK & TALES / BẠN ĐỒNG HÀNH</small>
 <h2>Bảng tin tìm đồng đội</h2>
 <div className="crewTabs">{["Thông báo","Hồ sơ","Tin nhắn"].map((s,i)=><button key={s} aria-pressed={tab===i} onClick={()=>switchTo(i)}>{i===0?<Users/>:i===1?<UserRound/>:<MessageCircle/>}{s}</button>)}</div>
 {!user?<div className="crewWelcome"><h3>{["Tìm người cùng cung, cùng ngày","Giới thiệu bạn với nhóm","Trò chuyện riêng với bạn đồng hành"][tab]}</h3><p>Đăng nhập để chọn cung đường, hẹn ngày đi và nhắn tin cho nhau.</p><button className="green" onClick={login}>Đăng nhập</button></div>:<>
 {note&&<p ref={banner} className="noticeTT" role="status"><b>{note}</b><button onClick={()=>N("")} aria-label="Đóng thông báo">×</button></p>}
 {tab===1&&<button className="green" onClick={book}>Hộ chiếu · Thêm chuyến đã đi →</button>}
 {error&&<button onClick={refresh}>{error} Thử lại</button>}
 {!ready&&!error&&<p>Đang tải…</p>}
 {ready&&tab===0&&<>
 <div className="noticeTT" aria-live="polite"><b>{list.length} lời rủ đi trek · {fresh.length} tin mới</b>{!!fresh.length&&<button onClick={mark}>Đánh dấu đã xem</button>}</div>
 <p>Tin chưa xem hiện trước, sau đó xếp theo ngày đi gần nhất. Bạn có thể nhắn tin dù chưa chốt lịch.</p>

 <div className="crewFilters"><select aria-label="Chọn cung" value={filter} onChange={e=>F(e.target.value)}><option value="">Tất cả cung đường</option>{trails.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>
 <select aria-label="Tháng đi" value={day} onChange={e=>D(e.target.value)}><option value="">Tất cả thời gian</option>{months.map(m=><option key={m} value={m}>Tháng {date(m)}{day===m&&!list.length?" · Chưa có lời rủ":""}</option>)}</select>
 {(day||filter)&&<button type="button" onClick={()=>{F("");D("")}}>Xóa bộ lọc</button>}<button className="green" onClick={()=>{switchTo(1);setPublish(true)}}>{me?.seeking?"Sửa tin của tôi":"+ Đăng tin tìm đội"}</button></div>
 {!list.length&&<p>Chưa có ai tìm đội theo lựa chọn này. Bạn có thể đăng lịch của mình trước.</p>}
 <div className="crewFeed">{list.map(p=><div className="crewBox" key={p.id}><div className="noticeTT">{avatar(p)}<b>{p===me?"Tin của bạn · Đang hiển thị":p.nickname+" đang tìm bạn"}</b>{p!==me&&!seen.includes(stamp(p))&&<em>Mới</em>}</div><h3>{trails[p.trail!-1]?.name} · {date(p.departure!)}</h3><p>{p.pace}<Shared body={p.bio||""}/></p>{p===me?<button className="green" onClick={()=>switchTo(1)}>Sửa hoặc ẩn tin</button>:<><button className="green" onClick={()=>chat(p.id)}>Nhắn tin</button><button onClick={()=>{chat(p.id);S("Chào bạn, mình muốn tham gia chuyến "+trails[p.trail!-1].name+" ngày "+date(p.departure!)+". Nhóm còn chỗ không?")}}>Soạn lời xin tham gia →</button></>}</div>)}</div></>}
 {ready&&tab===1&&<form className="crewBox" key={me?.id||"new"} onSubmit={async e=>{
 e.preventDefault();if(!db||busy)return;
 const f=new FormData(e.currentTarget),val=(k:string)=>String(f.get(k)||"").trim();
 const p={id:user.id,nickname:val("nick"),bio:[val("bio"),val("invite"),val("resource")].filter(Boolean).join("\n"),pace:val("pace"),trail:+val("trail")||null,departure:val("date")||null,seeking:f.has("seek")};
 if(p.bio.length>240)return N("Giới thiệu, lời nhắn và link tối đa 240 ký tự.");
 if(val("resource")&&!/^https:\/\//.test(val("resource")))return N("Dùng đường dẫn https://");
 if(!p.nickname)return N("Nhập tên hiển thị.");
 if(p.seeking&&(!p.trail||!p.departure||p.departure<today()))return N("Chọn cung và ngày từ hôm nay để tìm đội.");
 B(true);N("");
 try{
 const result=await db.from("trek_profiles").upsert(p).select("*").single();
 if(result.error||!result.data)return N("Chưa lưu được hồ sơ. Kiểm tra kết nối rồi thử lại.");
 seq.current++;P(old=>[result.data,...old.filter(x=>x.id!==user.id)]);
 if(p.seeking){F("");D("");T(0);N("Đã lưu hồ sơ và đăng lời rủ. Thành viên khác có thể xem tin của bạn.");}
 else {N(me?.seeking?"Đã lưu hồ sơ và ẩn tin tìm đội.":"Đã lưu hồ sơ. Chưa bật hiển thị trên bảng tìm đội.");if(peer)T(2)}
 setPublish(false);
 }catch{N("Chưa xác nhận được kết quả lưu. Hãy kiểm tra kết nối và thử lại.")}finally{B(false)}
 }}>
 <label>Tên hiển thị<input name="nick" maxLength={40} required defaultValue={me?.nickname}/></label>
 <label>Giới thiệu<textarea name="bio" placeholder="Ví dụ, xuất phát Hà Nội, đã có 2 người, tìm thêm 3 bạn, đi tour, dự kiến 2 triệu/người…" maxLength={240} defaultValue={fields.bio}/></label>
 <label>Lời nhắn tìm đội<textarea name="invite" maxLength={240} defaultValue={fields.invite} placeholder="Nhóm còn mấy chỗ, hẹn ở đâu…"/></label>
 <label>Link ảnh hoặc tài liệu chia sẻ<input type="url" name="resource" defaultValue={fields.resource} placeholder="https://…"/></label><p>Tổng tối đa 240 ký tự. Người xem hồ sơ có thể đọc nội dung này. Gửi ảnh riêng trong Tin nhắn.</p>
 <label>Nhịp đi<select name="pace" defaultValue={me?.pace}>{paces.map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Cung muốn đi<select name="trail" defaultValue={me?.trail||filter}><option value="">Chưa chọn</option>{trails.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
 <label>Ngày dự kiến<input type="date" name="date" defaultValue={me?.departure||""}/></label>
 <label><input name="seek" type="checkbox" defaultChecked={publish||me?.seeking}/> Hiện trên bảng tìm đội đến hết ngày đi</label>
 <p>Người đã trò chuyện luôn xem được hồ sơ và lịch bạn lưu. Khi bật tìm đội, các thành viên khác cũng xem được. Không ghi thông tin nhạy cảm.</p>
 <button disabled={busy} className="green">{busy?"Đang lưu…":publish?"Lưu và cập nhật bảng tin":"Lưu hồ sơ"}</button></form>}
 {ready&&tab===2&&<>
 <p>Hiển thị 500 tin gần nhất trong hộp thư.</p>
 <div className="crewTabs">{chats.map(id=><button key={id} aria-pressed={peer===id} onClick={()=>chat(id)}>{people.find(p=>p.id===id)?.nickname||"Thành viên"}</button>)}</div>
 {!other?<button onClick={()=>switchTo(0)}>{chats.length?"Chọn cuộc trò chuyện hoặc tìm thêm bạn":"Tìm bạn để bắt đầu trò chuyện"} →</button>:<div className="crewBox">
 <h3>{avatar(other)}{other.nickname}</h3><p>{other.pace} · <Shared body={other.bio||""}/></p>
 <div className="crewLog" ref={log} role="log">{messages.filter(m=>m.sender===peer||m.recipient===peer).map(m=><div key={m.id} data-mine={m.sender===user.id}><Shared body={m.body}/><time>{new Date(m.created).toLocaleString("vi-VN")}</time></div>)}</div>
 <form key={peer} onSubmit={async e=>{e.preventDefault();if(!db||busy)return;const form=e.currentTarget;
 B(true);try{const body=await attach(form,draft.trim(),1500);if(!body)return N("Nhập lời nhắn hoặc chọn tệp.");const res=await db.from("trek_messages").insert({recipient:peer,body});
 if(res.error)return N("Chưa gửi được. Kiểm tra kết nối hoặc trạng thái tìm đội.");
 form.reset();S("");N("");await refresh();}catch(err){N(err instanceof Error?err.message:"Không thể gửi tệp.")}finally{B(false)}
 }}><textarea aria-label="Tin nhắn" disabled={busy} placeholder="Nhắn cho bạn đồng hành…" maxLength={1500} value={draft} onChange={e=>S(e.target.value)}/><Attach chat/><button disabled={busy} className="green"><Send/>Gửi</button></form></div>}</>}
 </>}
 </div>
}