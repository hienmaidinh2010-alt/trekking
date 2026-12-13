import {useEffect,useState,useRef} from "react";
import type {SupabaseClient,User} from "@supabase/supabase-js";
import {Users,MessageCircle,UserRound,Send} from "lucide-react";
import trails from "../trails.json";
type Profile={id:string,nickname:string,bio:string,pace:string,trail:number|null,departure:string|null,seeking:boolean};
type Msg={id:number,sender:string,recipient:string,body:string,created:string};
const today=()=>new Date(Date.now()+25200000).toISOString().slice(0,10);
const date=(s:string)=>s.split("-").reverse().join("/");
const paces=["Đi thong thả","Tốc độ vừa","Đi nhanh"];
export default function Crew({db,user,login}:{db:SupabaseClient|null,user:User|null,login:()=>void}){
 const [tab,T]=useState(0),[people,P]=useState<Profile[]>([]),[messages,M]=useState<Msg[]>([]),[peer,C]=useState(""),[filter,F]=useState(""),[day,D]=useState(""),[note,N]=useState(""),[ready,R]=useState(false),[busy,B]=useState(false),[draft,S]=useState(""),[error,E]=useState("");
 const log=useRef<HTMLDivElement>(null),seq=useRef(0);
 const me=people.find(p=>p.id===user?.id),other=people.find(p=>p.id===peer);
 async function refresh(){
  if(!db||!user)return;
  const n=++seq.current;
  const [a,b]=await Promise.all([db.from("trek_profiles").select("*"),db.from("trek_messages").select("*").order("id",{ascending:false}).limit(500)]);
  if(n!==seq.current)return;
  if(a.error||b.error){E("Chưa kết nối được dữ liệu ghép đội. Hãy thử lại sau.");return}
  E("");P(a.data||[]);M((b.data||[]).reverse());R(true);
 }
 useEffect(()=>{if(!user)return;refresh();const timer=setInterval(()=>{if(!document.hidden)refresh()},tab===2?7000:45000);return()=>{seq.current++;clearInterval(timer)}},[tab,user?.id]);
 useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight},[peer,messages[messages.length-1]?.id,tab]);
 const chats=Array.from(new Set([...messages].reverse().map(m=>m.sender===user?.id?m.recipient:m.sender)));
 const list=people.filter(p=>p!==me&&p.seeking&&p.departure&&p.departure>=today()&&(!filter||p.trail===+filter)&&(!day||p.departure===day)).sort((a,b)=>a.departure!.localeCompare(b.departure!));
 function switchTo(i:number){N("");T(i)}
 function chat(id:string){if(peer!==id)S("");C(id);switchTo(me?2:1);if(!me)N("Tạo hồ sơ trước khi nhắn tin. Bạn có thể để trống ngày đi.")}
 const avatar=(p:Profile)=><div className="crewAvatar">{p.nickname.slice(0,1).toUpperCase()}</div>;
 return <div className="crew">
 <small>TREK & TALES / BẠN ĐỒNG HÀNH</small>
 <h2>Đi cùng nhau</h2>
 <div className="crewTabs">{["Ghép đội","Hồ sơ","Tin nhắn"].map((s,i)=><button key={s} aria-pressed={tab===i} onClick={()=>switchTo(i)}>{i===0?<Users/>:i===1?<UserRound/>:<MessageCircle/>}{s}</button>)}</div>
 {!user?<div className="crewWelcome"><h3>{["Tìm người cùng cung, cùng ngày","Giới thiệu bạn với nhóm","Trò chuyện riêng với bạn đồng hành"][tab]}</h3><p>Đăng nhập để chọn cung đường, hẹn ngày đi và nhắn tin cho nhau.</p><button className="green" onClick={login}>Đăng nhập</button></div>:<>
 {error&&<button onClick={refresh}>{error} Thử lại</button>}
 {!ready&&!error&&<p>Đang tải…</p>}
 {ready&&tab===0&&<>
 <div className="crewFilters"><select aria-label="Chọn cung" value={filter} onChange={e=>F(e.target.value)}><option value="">Tất cả cung đường</option>{trails.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>
 <input aria-label="Ngày đi" type="date" min={today()} value={day} onChange={e=>D(e.target.value)}/><button className="green" onClick={()=>switchTo(1)}>{me?.seeking?"Sửa lịch":"Đăng lịch tìm đội"}</button></div>
 {!list.length&&<p>Chưa có ai tìm đội theo lựa chọn này. Bạn có thể đăng lịch của mình trước.</p>}
 <div className="crewGrid">{list.map(p=><div className="crewBox" key={p.id}>{avatar(p)}<h3>{p.nickname}</h3><b>{trails[p.trail!-1]?.name} · {date(p.departure!)}</b><p>{p.pace} · {p.bio}</p><button className="green" onClick={()=>chat(p.id)}>Nhắn tin</button></div>)}</div></>}
 {ready&&tab===1&&<form className="crewBox" key={me?.id||"new"} onSubmit={async e=>{
 e.preventDefault();if(!db||busy)return;
 const f=new FormData(e.currentTarget),val=(k:string)=>String(f.get(k)||"").trim();
 const p={id:user.id,nickname:val("nick"),bio:val("bio"),pace:val("pace"),trail:+val("trail")||null,departure:val("date")||null,seeking:f.has("seek")};
 if(!p.nickname)return N("Nhập tên hiển thị.");
 if(p.seeking&&(!p.trail||!p.departure||p.departure<today()))return N("Chọn cung và ngày từ hôm nay để tìm đội.");
 B(true);const result=await db.from("trek_profiles").upsert(p);B(false);
 if(result.error)return N("Chưa lưu được hồ sơ. Hãy thử lại.");
 await refresh();N("Đã lưu hồ sơ.");if(peer)T(2);
 }}>
 <label>Tên hiển thị<input name="nick" maxLength={40} required defaultValue={me?.nickname}/></label>
 <label>Giới thiệu<textarea name="bio" placeholder="Kinh nghiệm, điểm xuất phát, sở thích…" maxLength={240} defaultValue={me?.bio}/></label>
 <label>Nhịp đi<select name="pace" defaultValue={me?.pace}>{paces.map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Cung muốn đi<select name="trail" defaultValue={me?.trail||filter}><option value="">Chưa chọn</option>{trails.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
 <label>Ngày dự kiến<input type="date" name="date" defaultValue={me?.departure||day}/></label>
 <label><input name="seek" type="checkbox" defaultChecked={me?.seeking}/> Hiện trên bảng tìm đội đến hết ngày đi</label>
 <p>Người đã trò chuyện luôn xem được hồ sơ và lịch bạn lưu. Khi bật tìm đội, các thành viên khác cũng xem được. Không ghi thông tin nhạy cảm.</p>
 <button disabled={busy} className="green">Lưu hồ sơ</button></form>}
 {ready&&tab===2&&<>
 <p>Hiển thị 500 tin gần nhất trong hộp thư.</p>
 <div className="crewTabs">{chats.map(id=><button key={id} aria-pressed={peer===id} onClick={()=>chat(id)}>{people.find(p=>p.id===id)?.nickname||"Thành viên"}</button>)}</div>
 {!other?<button onClick={()=>switchTo(0)}>{chats.length?"Chọn cuộc trò chuyện hoặc tìm thêm bạn":"Tìm bạn để bắt đầu trò chuyện"} →</button>:<div className="crewBox">
 <h3>{avatar(other)}{other.nickname}</h3><p>{other.pace} · {other.bio}</p>
 <div className="crewLog" ref={log} role="log">{messages.filter(m=>m.sender===peer||m.recipient===peer).map(m=><div key={m.id} data-mine={m.sender===user.id}>{m.body}<time>{new Date(m.created).toLocaleString("vi-VN")}</time></div>)}</div>
 <form onSubmit={async e=>{e.preventDefault();if(!db||busy||!draft.trim())return;
 B(true);const res=await db.from("trek_messages").insert({recipient:peer,body:draft.trim()});B(false);
 if(res.error)return N("Chưa gửi được. Kiểm tra kết nối hoặc trạng thái tìm đội.");
 S("");N("");await refresh();
 }}><textarea aria-label="Tin nhắn" disabled={busy} placeholder="Nhắn cho bạn đồng hành…" maxLength={1500} required value={draft} onChange={e=>S(e.target.value)}/><button disabled={busy||!draft.trim()} className="green"><Send/>Gửi</button></form></div>}</>}
 {note&&<p role="status">{note}</p>}</>}
 </div>
}