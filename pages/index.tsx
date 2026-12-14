import tripsAbroad from "../world.json";
import photos from "../tourImages.json";
import World,{useRates,gradeVN} from "../components/World";
import {Beginner} from "../components/Beginner";
import {metricText} from "../components/metrics.mjs";
import {Shared,Attach,attach} from "../components/Shared";
import type {EstimateDraft} from "../components/Trips";
import {packageName} from "../components/selection.mjs";
import {Field,Specs} from "../components/Field";
import Crew from "../components/Crew";
import {Insights} from "../components/Insights";
import Globe from "../components/Globe";
import {Cover,Photo,Atlas,Compare,TourPicker} from "../components/Explore";
import {ChartNoAxesColumn,LayoutGrid} from "lucide-react";
import {Outlook} from "../components/Outlook";
import {Trips,packages} from "../components/Trips";
import {CalendarDays,MessagesSquare} from "lucide-react";
import Access from "../components/Access";
import Head from "next/head";
import { useState, useEffect, useRef } from "react";
import {
  MountainSnow,
  Search,
  Heart,
  MapPin,
  ArrowUpRight,
  BookOpen,
  UserRound,
  X,
  SlidersHorizontal,
  Map as MapIcon,
  Compass,
  ArrowRight,
} from "lucide-react";
import { createClient, User } from "@supabase/supabase-js";
import trails from "../trails.json";
import catalog from "../catalog.json";
import prices from "../prices.json";
const db = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    )
  : null;
import {tourChoices} from "../components/selection.mjs";
import {durationForPage,matchesQuery,routeOffers,overseasAreas,overseasMatch} from "../components/search.mjs";
const regions = Array.from(new Set(trails.map(t=>t.region)));
type Entry = {
  id: string;
  trail: number;
  author: string;
  kind: string;
  body: string;
  stars: number;
  created: string;
};
function TourPhoto({name}:{name:string}){
 const [failed,setFailed]=useState(false)
 const url=(photos as Record<string,string>)[name]
 const fallback=(process.env.NEXT_PUBLIC_BASE_PATH||"")+"/"+(tripsAbroad.findIndex(t=>t.name===name)%6)+".webp"
 return <div style={{position:"relative"}}><img loading="lazy" alt={url&&!failed?name:"Ảnh minh họa trekking"} referrerPolicy="no-referrer" src={url&&!failed?url:fallback} onError={()=>setFailed(true)}/>
 <div className="photoSourceTT">{url&&!failed?"Ảnh nhà tour":"Ảnh minh họa"}</div></div>
}
export default function Home() {
  const [q, Q] = useState(""),
    [region, setRegion] = useState(""), [area, A] = useState(""),
    [high, H] = useState(""),
    [saved, S] = useState<number[]>([]),
    [only, O] = useState(false),
    [panel, P] = useState(""),
    [idx, I] = useState(0),
    [msg, M] = useState(""),
    [user, U] = useState<User | null>(null),
    [rows, R] = useState<Entry[]>([]),
    [offers, F] = useState(prices),
    [draft,setDraft]=useState<EstimateDraft>(),
    [chosenDay, chooseDay] = useState(""),
    [snapshotDay, setSnapshotDay] = useState(""),
    [rev, V] = useState(0);
  const [recovery, setRecovery] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [selectedDays,setDays]=useState(""), [budget,setBudget]=useState(""), [level,setLevel]=useState(""), [tag,setTag]=useState(""), [initial,plan]=useState(0);
  const [activePack,setPack]=useState(0),[origin,setOrigin]=useState(""),[guests,setGuests]=useState(1),[compareIds,setCompare]=useState<number[]>([]);
  const packs=packages(offers);
  const levels=["Dễ","Trung bình","Khó","Rất khó"];
  const origins=["Hà Nội","Sa Pa","Huế","Đà Nẵng","Đà Lạt","TP.HCM"];
  const originPicker=<select aria-label="Nơi khởi hành" value={origin} onChange={e=>setOrigin(e.target.value)}><option value="">Nơi khởi hành</option>{origins.map(n=><option key={n}>{n}</option>)}</select>;
  const [page,setPage]=useState(0),[tab,T]=useState(0);
  const days=durationForPage(selectedDays,page);
  const matched=packs.filter(p=>matchesQuery(q,trails[p.destination_id-1],p)&&(!days || p.days===+days) && (!budget || p.quote.price<=+budget) && (!origin||p.departure?.includes(origin)) && (!level || (level==="unknown"?!p.difficulty:p.difficulty===level)) && (!tag || p.tags?.includes(tag)));
  const t = trails[idx],
    admin = user?.app_metadata.role === "admin";

  const [reviewId,setReviewId]=useState(0),[alerts,setAlerts]=useState(0);
  useEffect(()=>{
    if(!db||!user){setAlerts(0);return}
    const client=db,uid=user.id;
    let live=true;
    async function check(){
      if(document.hidden)return;
      const {data}=await client.from("trek_profiles").select("id,trail,departure").eq("seeking",true).neq("id",uid).gte("departure",new Date(Date.now()+25200000).toISOString().slice(0,10));
      if(!data||!live)return;
      let seen:string[]=[];
      try{seen=JSON.parse(localStorage.getItem("trek.board."+uid)||"[]")}catch{}
      setAlerts(data.filter(p=>!seen.includes([p.id,p.trail,p.departure].join("/"))).length)
    }
    check();const timer=setInterval(check,30000);
    return()=>{live=false;clearInterval(timer)}
  },[user?.id,page]);
  const label=(id:number)=>{const k=packs.find(p=>p.id===id);return k?"["+k.operator+" #"+id+"] ":""};
  function serviceStars(id:number){
    const votes=new Map<string,number>();
    for(const r of rows){
      if(r.kind!=="comment"||!r.body.startsWith(label(id))||votes.has(r.author)||r.trail!==packs.find(p=>p.id===id)?.destination_id)continue;
      const v=r.body.slice(label(id).length).match(/^Dịch vụ ([1-5])\/5 · /);
      if(v)votes.set(r.author,+v[1]);
    }
    return votes.size?(Array.from(votes.values()).reduce((a,b)=>a+b,0)/votes.size).toFixed(1)+" ★ · "+votes.size+" khách":"Chưa có điểm dịch vụ";
  }
  function review(id:number){
    const k=packs.find(p=>p.id===id);if(!k)return;
    I(k.destination_id-1);open("detail");setPack(id);switchTab(3);setReviewId(id)
  }
  const sections=[["home","Trang chủ"],["explore","Khám phá"],["atlas","Atlas"],["compare","So sánh"],["plan","Lên lịch"],["community","Cộng đồng"],["journey","Của tôi"],["crew","Ghép đội"]];

  function go(n:number){
    if(n===0)clear();
    if(location.hash!=="#"+sections[n][0])window.history.pushState(null,"","#"+sections[n][0]);
    setPage(n);window.scrollTo(0,0);
  }
  useEffect(()=>{
    function route(){
      if(location.hash==="#world")window.history.replaceState(null,"","#explore");
      const n=sections.findIndex(([s])=>location.hash==="#"+s);
      if(n<0&&location.hash)return;
      dialog.current?.close();setPage(Math.max(0,n));window.scrollTo(0,0)
    }
    route();window.addEventListener("hashchange",route);return()=>window.removeEventListener("hashchange",route)
  },[]);
  function switchTab(i:number){if(i===3&&activePack&&tab!==3)setReviewId(activePack);T(i);dialog.current?.scrollTo(0,0)}
  function visit(id:number){I(id-1);open("detail")}
  function open(name: string) {
    if(name==="diary")setReviewId(0);if(name==="detail"){setPack(0);T(0);setReviewId(0)}
    
    if(name!=="plan"){chooseDay("");setDraft(undefined)}
    M("");
    if (name === "auth" && user && db) {
      db.auth.refreshSession().then(({ error }) => {
        if (error) M("Chưa cập nhật được quyền. Hãy thử đăng nhập lại.");
      });
    }
    P(name);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }

  function clear() {setCountry("");setDistrict("");
    setOrigin("");setCompare([]);setGuests(1);setDays("");setBudget("");setLevel("");setTag("");
    Q("");
    A(""); setRegion("");
    H("");
    O(false);
  }
  useEffect(() => {
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") {
        setRecovery(true);
        open("auth");
      }
      if (event === "SIGNED_OUT") setRecovery(false);
      U(s?.user || null);
      V((v) => v + 1);
      R([]);
      S([]);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    let live = true;
    if (!user) S(JSON.parse(localStorage.getItem("saved") || "[]"));
    const refresh = () => { if (!document.hidden) db?.from("entries")
      .select("*")
      .order("created", { ascending: false })
      .then(({ data, error }) => {
        if (!live) return;
        if (error) M("Không tải được bài viết.");
        if (data) {
          R(data);
          if (user)
            S(data.filter((e) => e.kind === "favorite").map((e) => e.trail));
        }
      });
    };
    refresh();
    const timer = window.setInterval(refresh,60000);
    document.addEventListener("visibilitychange", refresh);
    db?.from("snapshots")
      .select("day,offers:payload->offers")
      .order("day", { ascending: false })
      .limit(365)
      .then(({ data }) => {
        if (live && data?.length) setSnapshotDay(data[0].day);
        if (live && data)
          F([...data.flatMap((d) => Array.isArray(d.offers) ? d.offers.filter((item): item is typeof prices[number] =>
            !!item && typeof item === "object" && !Array.isArray(item) &&
            typeof item.trail === "number" && typeof item.price === "number" &&
            typeof item.tour === "string" && typeof item.day === "string" &&
            typeof item.url === "string" && item.url.startsWith("https://")) : []), ...prices]);
      });
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange",refresh);
      live = false;
    };
  }, [user, rev]);
  async function save(id: number) {
    const exists = saved.includes(id),
      next = exists ? saved.filter((i) => i !== id) : [...saved, id];
    if (!user || !db) {
      localStorage.setItem("saved", JSON.stringify(next));
      S(next);
      return;
    }
    const { error } = await (exists
      ? db
          .from("entries")
          .delete()
          .eq("kind", "favorite")
          .eq("trail", id)
          .eq("author", user.id)
      : db.from("entries").insert({ kind: "favorite", trail: id }));
    if (error) alert("Không thể lưu. Vui lòng thử lại.");
    else S(next);
  }
  const [country,setCountry]=useState(""),[abroad,chooseAbroad]=useState("")
  const {rates,stamp}=useRates()
  const [district,setDistrict]=useState("")
  const overseas=page===1&&!!country&&country!=="Việt Nam"
  const districts:string[]=overseasAreas(tripsAbroad,country)
  const foreign=page!==1?[]:tripsAbroad.map(t=>({...t,priceVnd:Math.round(t.price*rates[t.currency]*(1+t.tax/100))}))
   .filter(t=>overseasMatch(t,country,district,Boolean(only||region||area||tag||origin))&&(!days||+days===t.days)&&(!budget||t.priceVnd<=+budget)
   &&(!high||!!t.alt&&((high==="up")===(t.alt>=3000)))
   &&(!level||(level==="unknown"?!t.grade:gradeVN(t.grade)===level||level==="Khó"&&t.grade==="Moderate to Difficult"||level==="Trung bình"&&t.grade==="Easy to Moderate"))
   &&matchesQuery(q,{name:t.name,region:t.country,area:t.region,id:0},{...t,tags:t.alias+" quốc tế "+(t.country==="Ấn Độ"?"India":"")}))
   .sort((a,b)=>a.priceVnd-b.priceVnd)
  const featured=foreign.filter((t,i)=>foreign.findIndex(x=>x.name===t.name)===i)
  const visible = trails.filter(
    (a) =>
      (page!==1||!country||country==="Việt Nam") && (!region || region===a.region) && ((page!==3 && !origin && !days && !budget && !level && !tag) || matched.some(p=>p.destination_id===a.id)) && (!only || saved.includes(a.id)) &&
      (!area || a.area === area) &&
      (!high || (high === "up") === a.h >= 3000) &&
      ((!packs.some(p=>p.destination_id===a.id)&&matchesQuery(q,a))||matched.some(p=>p.destination_id===a.id)),
  );
  const cardFav = (id: number) => (
    <button
      className="fav"
      aria-label={"Yêu thích " + trails[id - 1].name}
      aria-pressed={saved.includes(id)}
      onClick={() => save(id)}
    >
      <Heart fill={saved.includes(id) ? "currentColor" : "none"} />
    </button>
  );
  const selectTrail = (
    <select
      aria-label="Cung trekking"
      value={idx}
      onChange={(e) => I(+e.target.value)}
    >
      {trails.map((a, i) => (
        <option key={i} value={i}>
          {a.name}
        </option>
      ))}
    </select>
  );
  const items = rows.filter((e) =>
    panel === "diary"
      ? e.kind === "diary"
      : ["comment", "review"].includes(e.kind) &&
        (panel === "admin" || (e.trail === t.id && (!reviewId||e.body.startsWith(label(reviewId))))),
  );
  function score(id: number) {
    const reviews = rows.filter((e) => e.kind === "review" && e.trail === id);
    if (!reviews.length) return null;
    const mean = reviews.reduce((sum, e) => sum + e.stars, 0) / reviews.length;
    return (
      <span>
        ★ {mean.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}/5 ·{" "}
        {reviews.length} đánh giá
      </span>
    );
  }
  const story = catalog.stories.find(s=>s.trail===t.id) || {url:t.source,title:"Thông tin địa danh · "+t.name};
  const history = offers
    .filter((a) => a?.trail === t.id && /^https:\/\//.test(a.url))
    .filter(
      (a, i, all) =>
        all.findIndex((b) => b.day === a.day && b.tour === a.tour) === i,
    )
    .sort((a, b) => b.day.localeCompare(a.day));
  const options=(matched.some(p=>p.destination_id===t.id)&&(!activePack||matched.some(p=>p.id===activePack))?matched:packs).filter(p=>p.destination_id===t.id);
  const selectedPack=options.find(p=>p.id===activePack)||options[0];
  function compareTrail(id:number){
    const choices=(panel==="detail"&&t.id===id?options:matched).filter(p=>p.destination_id===id);
    setCompare(tourChoices(choices,t.id===id?activePack:0));dialog.current?.close();go(3)
  }
  const community=(<>
 {panel==="detail"&&!!options.length&&<><select aria-label="Nhận xét theo gói" style={{width:"100%"}} value={reviewId} onChange={e=>{setReviewId(+e.target.value);if(+e.target.value)setPack(+e.target.value)}}><option value={0}>Nhận xét chung về cung</option>{options.map(k=><option key={k.id} value={k.id}>{packageName(k)} · #{k.id}</option>)}</select><p>{reviewId?"Dịch vụ gói · "+serviceStars(reviewId)+". Mỗi thành viên tính lần chấm gần nhất.":"Sao cung đường tính riêng, mỗi tài khoản chấm một lần. Chọn gói để chấm dịch vụ."}</p></>}
            <h3>
              {panel === "diary"
                ? "Nhật ký riêng tư"
                : panel === "admin"
                  ? "Quản trị bài công khai"
                  : "Đánh giá & bình luận"}
            </h3>
            {panel === "admin" && admin && (
              <div className="admin-summary">
                <p>
                  <strong>
                    {items.filter((i) => i.kind === "review").length}
                  </strong>{" "}
                  đánh giá ·{" "}
                  <strong>
                    {items.filter((i) => i.kind === "comment").length}
                  </strong>{" "}
                  bình luận
                </p>
                <p>
                  Thời tiết cập nhật gần nhất ·{" "}
                  {snapshotDay || "Chưa có dữ liệu"}
                </p>
                <button className="green" onClick={() => V((v) => v + 1)}>
                  Tải lại dữ liệu
                </button>
                {items.length === 0 && (
                  <p>Chưa có bài công khai để kiểm duyệt.</p>
                )}
              </div>
            )}
            {!user ? (
              <button className="green" onClick={() => open("auth")}>
                Đăng nhập để viết
              </button>
            ) : (
              panel !== "admin" && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget,
                      f = new FormData(form),
                      stars = Number(f.get("stars"));
                    let content:string;
                    try{content=await attach(form,String(f.get("body")).trim(),panel==="detail"?2970-label(reviewId).length:3000)}catch(err){M(err instanceof Error?err.message:"Chưa đọc được ảnh.");return}
                    const { error } = await db!.from("entries").insert({
                      trail: t.id,
                      kind:
                        panel === "diary"
                          ? "diary"
                          : stars && !reviewId
                            ? "review"
                            : "comment",
                      stars: reviewId?null:stars || null,
                      body: (panel==="detail"?label(reviewId):"")+(panel==="detail"&&reviewId&&stars?"Dịch vụ "+stars+"/5 · ":"")+content,
                    });
                    M(
                      error
                        ? "Không thể lưu. Mỗi tài khoản chỉ đánh giá một lần mỗi cung."
                        : "Đã lưu",
                    );
                    if (!error) {
                      form.reset();
                      V(rev + 1);
                    }
                  }}
                >
                  {panel === "diary" ? (
                    selectTrail
                  ) : (
                    <select key={reviewId} name="stars" aria-label={reviewId?"Điểm dịch vụ":"Điểm cung đường"}>
                      <option value="">Bình luận</option>
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} sao · {reviewId?"Dịch vụ":"Cung đường"}
                        </option>
                      ))}
                    </select>
                  )}
                  <textarea
                    required
                    name="body"
                    maxLength={panel==="detail"?2970-label(reviewId).length:3000}
                    placeholder={
                      panel === "diary"
                        ? "Ghi lại chuyến đi…"
                        : "Viết chia sẻ công khai…"
                    }
                  />
                  <Attach/><button className="green">Lưu bài</button>
                </form>
              )
            )}
            {items.map((e) => (
              <p key={e.id}>
                {trails[e.trail - 1].name} · {e.created.slice(0, 10)}{" "}
                {"★".repeat(e.stars || 0)}
                <br />
                <Shared body={e.body}/>{" "}
                {(user?.id === e.author || admin) && (
                  <button
                    onClick={async () => {
                      if (confirm("Xóa bài này?")) {
                        const { error } = await db!
                          .from("entries")
                          .delete()
                          .eq("id", e.id);
                        if (error) M("Không thể xóa");
                        V(rev + 1);
                      }
                    }}
                  >
                    Xóa
                  </button>
                )}
              </p>
            ))}
          </>);
  return (
    <>
      <Head>
        <link rel="icon" type="image/svg+xml" href={(process.env.NEXT_PUBLIC_BASE_PATH || "") + "/trek-mark.svg"} />
        <title>{sections[page][1]} · Trek & Tales</title>
        <meta name="viewport" content="width=device-width,initial-scale=1" />
      </Head>
<header className="siteTop"><nav aria-label="Điều hướng chính">
<button className="brand" onClick={()=>go(0)}><MountainSnow/>Trek & Tales</button>
<div>{[1,3,7,5,6].map(n=>{const [slug,name]=sections[n];return <a key={slug} href={"#"+slug} aria-current={page===n?"page":undefined} onClick={e=>{if(!e.metaKey&&!e.ctrlKey){e.preventDefault();go(n)}}}>{n===6?"Chuyến của tôi":name}{n===7&&alerts>0&&page!==7&&<b className="badgeTT">{alerts}</b>}</a>})}</div>
<button className="green" onClick={()=>open("auth")}><UserRound/>{user?"Tài khoản":"Đăng nhập"}</button>
</nav></header>
{page===0&&<>
      <section>
        <div className="wrap">
          <small>TREKKING · VIỆT NAM & QUỐC TẾ</small>
          <h1>
            Bạn muốn đi đâu?
            <br />
            <em>Tìm cung vừa sức.</em>
          </h1>
          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              O(false);
              go(1);
            }}
          >
            <Search />
            <input
              aria-label="Tìm cung"
              placeholder="Tên cung, quốc gia hoặc nhà tour"
              value={q}
              onChange={(e) => Q(e.target.value)}
            />
            <button className="green">
              Tìm tour <ArrowRight />
            </button>
          </form>
        </div>
      </section>
</>}
<main id="list" className="wrap">
{page===0&&<>
 <div className="guideTT"><div><small>CHỌN NHANH</small><h2>Chưa biết bắt đầu từ đâu?</h2></div>{originPicker}
 <button onClick={()=>{setLevel("Dễ");go(1)}}>Lần đầu đi trek <b>Cung 2/5 →</b></button>
 <button onClick={()=>{setDays("1");setBudget("2000000");go(1)}}>Đi về trong ngày <b>Đến 2 triệu →</b></button>
 <button onClick={()=>go(7)}>Đi một mình <b>Tìm bạn đồng hành →</b></button></div>
 <Beginner packs={packs} origin={origin} setOrigin={setOrigin} origins={origins} pick={p=>{clear();visit(p.destination_id);setPack(p.id);setReviewId(p.id);switchTab(1)}}/>
 <div className="finderTT"><button onClick={()=>go(2)}>Tìm trên bản đồ</button><button onClick={()=>{setTag("Săn mây");go(1)}}>Săn mây</button><button onClick={()=>go(3)}>So sánh giá tour</button></div>
 <div className="storyHead"><small>VIỆT NAM / {new Set(packs.map(p=>p.operator)).size} NHÀ TOUR · {trails.length} CUNG · {packs.length} GÓI TOUR</small><h2>Ba miền, ba điểm đến</h2></div>
 <div className="featureTT">{[1,18,21].map(id=>{const a=trails[id-1];return <button key={id} onClick={()=>visit(id)}><Photo trail={a}/><div><b>{a.name}</b>{a.area} · {a.h} m<ArrowUpRight/></div></button>})}</div>
 <button className="green moreTT" onClick={()=>go(1)}>Xem tất cả cung <ArrowRight/></button>
</>}
{page>=1&&page<=3&&<>
<div className="storyHead"><small>TREK & TALES / {sections[page][1].toUpperCase()}</small>
<h2>{["","Bạn muốn đi đâu?","Khám phá Việt Nam trên bản đồ","So sánh hành trình"][page]}</h2>
<p>{visible.length+featured.length} cung · {matched.filter(p=>visible.some(v=>v.id===p.destination_id)).length+foreign.length} gói phù hợp</p>{page===3&&<p>Chỉ so sánh các điểm đã có gói tour và giá.</p>}</div>
<div className="filterTT">
<div className="flex flex-wrap items-center justify-between gap-4">
<input aria-label="Tìm cung, tuyến đường hoặc nhà tour" placeholder="Tên cung, quốc gia, nhà tour…" value={q} onChange={e=>Q(e.target.value)}/>
{!overseas&&<button aria-pressed={only} onClick={()=>O(!only)}><Heart fill={only?"currentColor":"none"}/> Yêu thích ({saved.length})</button>}
          <div className="flex flex-wrap gap-2 items-center">
            <SlidersHorizontal size={17} />
{page===1&&<select aria-label="Quốc gia" value={country} onChange={e=>{setCountry(e.target.value);setDistrict("");O(false);A("");setRegion("");setOrigin("");setTag("")}}><option value="">Tất cả quốc gia</option>{["Việt Nam",...Array.from(new Set(tripsAbroad.map(t=>t.country)))].map(x=><option key={x}>{x}</option>)}</select>}
{overseas?(districts.length>0&&<select aria-label="Khu vực" value={district} onChange={e=>setDistrict(e.target.value)}><option value="">Tất cả khu vực</option>{districts.map(x=><option key={x}>{x}</option>)}</select>):<>
<select aria-label="Vùng" value={region} onChange={e=>{setRegion(e.target.value);A("")}}><option value="">Vùng tại Việt Nam</option>{regions.map(r=><option key={r}>{r}</option>)}</select>
            <select
              aria-label="Khu vực"
              value={area}
              onChange={(e) => A(e.target.value)}
            >
              <option value="">Khu vực</option>
              {Array.from(new Set(trails.filter(t=>!region||t.region===region).map(t=>t.area))).map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select></>}
            <select
              aria-label="Độ cao"
              value={high}
              onChange={(e) => H(e.target.value)}
            >
              <option value="">Độ cao</option>
              <option value="up">Từ 3.000 m</option>
              <option value="down">Dưới 3.000 m</option>
            </select>
          </div>
        </div>
        <div className="tripfilters">
          {!overseas&&originPicker}<select aria-label="Thời lượng" value={days} onChange={e=>setDays(e.target.value)}><option value="">Số ngày</option>{Array.from({length:page===1?20:4},(_,i)=>i+1).map(d=><option key={d} value={d}>{d} ngày</option>)}</select>
          <select aria-label="Ngân sách" value={budget} onChange={e=>setBudget(e.target.value)}><option value="">Giá mỗi người</option>{[2,3,4,5,10,15,20,30,50].map(n=><option key={n} value={n*1000000}>Đến {n} triệu</option>)}</select>
          <select aria-label="Độ khó" value={level} onChange={e=>setLevel(e.target.value)}><option value="">Độ khó</option>{levels.map(l=><option key={l}>{l}</option>)}<option value="unknown">Chưa xếp loại</option></select>
          {!overseas&&<select aria-label="Trải nghiệm" value={tag} onChange={e=>setTag(e.target.value)}><option value="">Trải nghiệm</option>{["Săn mây","Ngắm hoa","Khám phá","Thử thách","Chinh phục","Mạo hiểm","Thong dong","Chữa lành"].map(x=><option key={x}>{x}</option>)}</select>}
          <button onClick={clear}>Xóa bộ lọc</button>
        </div>
</div>
<div className="finderTT">{page!==3&&<><button aria-pressed={page===1} onClick={()=>go(1)}>Danh sách</button><button aria-pressed={page===2} onClick={()=>go(2)}>Bản đồ Việt Nam</button></>}<details><summary>Chọn độ khó thế nào?</summary><p>Quy đổi theo nhà tour · Dễ (2/5), Trung bình (3/5), Khó (4/5 hoặc trung bình đến khó), Rất khó (5/5). Chưa xếp loại nghĩa là thiếu dữ liệu. Xem cả thời gian đi và tổng leo lên trước khi chọn.</p></details></div>
{page===2&&visible.length>0&&<><Globe key={region+area} list={visible} packs={matched} visit={visit}/><button className="green moreTT" onClick={()=>go(3)}>So sánh các cung đang lọc <ArrowRight/></button></>}
{page===3&&visible.length>0&&<Insights rating={serviceStars} ids={compareIds} setIds={setCompare} guests={guests} G={setGuests} showOffer={id=>{const p=packs.find(k=>k.id===id);if(p){visit(p.destination_id);setPack(id);setReviewId(id);switchTab(1)}}} comments={id=>rows.filter(e=>["review","comment"].includes(e.kind)&&e.trail===packs.find(p=>p.id===id)?.destination_id&&e.body.startsWith(label(id))).map(e=>e.body.slice(label(id).length).split("data:image/webp;")[0])} review={review} choose={(id,people)=>{setDraft(undefined);setGuests(people);chooseDay("");setPack(id);const k=packs.find(p=>p.id===id)!;I(k.destination_id-1);plan(id);open("plan")}} list={visible} packs={matched} visit={visit}/>}
        {!visible.length && !featured.length && (<>
          <p role="status">
            {page===3||origin||days||budget||level||tag?"Chưa tìm thấy gói khớp tất cả điều kiện.":"Chưa có điểm đến phù hợp."} </p>
          <div className="finderTT">
          {overseas&&district&&<button onClick={()=>setDistrict("")}>Bỏ khu vực</button>}
          {q&&<button onClick={()=>Q("")}>Bỏ từ khóa</button>}
          {!overseas&&only&&<button onClick={()=>O(false)}>Tìm ngoài mục yêu thích</button>}
          {level&&<button onClick={()=>setLevel("")}>Bỏ độ khó</button>}
          {days&&<button onClick={()=>setDays("")}>Bỏ số ngày</button>}
          {budget&&<button onClick={()=>setBudget("")}>Bỏ giới hạn giá</button>}
          {!overseas&&tag&&<button onClick={()=>setTag("")}>Bỏ trải nghiệm</button>}
          {high&&<button onClick={()=>H("")}>Bỏ độ cao</button>}
          {!overseas&&origin&&<button onClick={()=>setOrigin("")}>Bỏ điểm đón</button>}
          {!overseas&&area&&<button onClick={()=>A("")}>Bỏ khu vực</button>}
          {!overseas&&region&&<button onClick={()=>{A("");setRegion("")}}>Tìm toàn quốc</button>}
          <button onClick={clear}>Xem tất cả</button></div>
          </>
        )}
        {page===1&&<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[...visible.map((a,i)=>({local:a,foreign:null,order:i*2})),...featured.map((t,i)=>({local:null,foreign:t,order:i*2+1}))].sort((x,y)=>x.order-y.order).map(row=>{
            const a=row.local,t=row.foreign
            const offers=a?matched.filter(p=>p.destination_id===a.id).sort((x,y)=>x.quote.price-y.quote.price):[]
            const p=offers[0]
            const name=a?a.name:t!.name.replace(/ Trek$/,"")
            const height=a?a.h:t!.alt
            const show=()=>{if(a)visit(a.id);else{chooseAbroad(t!.name);open("international")}}
            const price=t?t.priceVnd:p?.quote.price
            const count=a?offers.length:routeOffers(foreign,t!.name).length
            return <article key={a?a.id:t!.name}>
              <button className="block w-full text-left" onClick={show}>
                {a?<Photo trail={a}/>:<TourPhoto name={t!.name}/>}
                <div className="p-5">
                  <h3>{name}<ArrowUpRight/></h3>
                  <span><MapPin/>{a?"Việt Nam · "+a.area:[t!.country,t!.region].filter(Boolean).join(" · ")}
                  {height?<><MountainSnow/>{height.toLocaleString("vi-VN")} m</>:null}</span>
                  {price?<div className="quote">
                  <div>{t?t.operator:p.operator} · {count} gói</div>
                  <div>{[t?t.days+" ngày":p.days&&p.days+" ngày"+(p.nights?" "+p.nights+" đêm":""),t?t.km?t.km+" km":"Chưa rõ quãng đường":metricText(p,"km"," km"),t?gradeVN(t.grade):p.difficulty||"Chưa xếp độ khó"].filter(Boolean).join(" · ")}</div>
                  <b>Từ {price.toLocaleString("vi-VN")} ₫/người</b>
                  {t?<div>{t.price.toLocaleString("vi-VN")} {t.currency}{t.tax?" + 5% GST":""}{t.min>1?" · Nhóm 2–3 khách":""}</div>:<div>{p.departure||"Hỏi điểm đón"}{p.id===30?" · Từ 5 khách · Đã gồm VAT":p.id===29?" · Chưa gồm VAT":""}</div>}</div>:<div className="quote">Điểm tham khảo · Chưa có giá tour</div>}
                  {a&&score(a.id)}
                </div>
              </button>
              {count>1&&<button className="compareLink" onClick={()=>a?compareTrail(a.id):show()}>So sánh các gói →</button>}
              {a&&cardFav(a.id)}
            </article>
          })}
        </div>}
</>}

{page===7&&<div className="workspaceTT"><Crew book={()=>go(6)} key={user?.id||"guest"} db={db} user={user} login={()=>open("auth")}/></div>}
{page>=4&&page<=6&&<div className={"workspaceTT p"+page}>
{(page===6||page===4)&&<div className="tripbar"><button className="green" onClick={()=>go(page===6?4:6)}>{page===6?"Lên kế hoạch":"Chuyến đã lưu"}</button><button onClick={()=>open("diary")}><BookOpen/>Nhật ký riêng</button><button onClick={()=>{clear();O(true);go(1)}}><Heart/>Cung đã lưu ({saved.length})</button></div>}
<Trips key={page+(user?.id||"guest")} chosenDay="" scope={user?.id||"guest"} initial={matched[0]?.id||packs[0].id} mode={page===4?"plan":page===5?"feed":"passport"} packs={packs} posts={rows} visit={visit}/>
</div>}
        <footer>
          Ảnh minh họa từ Unsplash · Địa danh và độ cao theo{" "}
          <a href="https://52hz.vn/top-10-dinh-nui-cao-nhat-viet-nam/">52Hz</a>{" "}
          · UpTrail · Viettrekking · Yêu thích khi chưa đăng nhập được lưu trên thiết bị.
        </footer>
      </main>
      <dialog className={panel==="detail"||panel==="international"?"detailTT":panel==="auth"?"authTT":""} ref={dialog} onClose={() => P("")}>
        <button
          aria-label="Đóng"
          className="close"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        {panel==="international"&&<><TourPhoto key={abroad} name={abroad}/><World offers={routeOffers(foreign,abroad)} name={abroad} rates={rates} stamp={stamp}/></>}
        {["feed","passport","plan"].includes(panel) && <Trips draft={draft} back={({id,day},estimate)=>{const p=packs.find(k=>k.id===id);if(!p)return;I(p.destination_id-1);open("detail");setDraft(estimate);chooseDay(day);setPack(id);setReviewId(id);switchTab(1)}} guests={guests} chosenDay={chosenDay} key={panel+(user?.id||"guest")} scope={user?.id||"guest"} mode={panel} initial={initial} packs={packs} posts={rows} visit={id=>{I(id-1);open("detail")}}/>}
        {panel === "auth" && (
          <>
            {user && !recovery ? (
              <>
                <h2>Tài khoản</h2>
                <>
                  <p>{user.email}</p><button className="green" onClick={()=>{dialog.current?.close();go(7)}}>Hồ sơ · Ghép đội · Tin nhắn</button>
                  {admin && (
                    <button className="green" onClick={() => open("admin")}>
                      Quản trị
                    </button>
                  )}
                  <button onClick={() => db?.auth.signOut()}>Đăng xuất</button>
                </>
              </>
            ) : db ? (
              <Access
                db={db}
                recovery={recovery}
                key={String(recovery)}
                done={(message) => {
                  setRecovery(false);
                  if(page===7)dialog.current?.close(); M(message);
                }}
              />
            ) : (
              <p>
                Đăng nhập và đồng bộ đang chờ kết nối Supabase. Bạn vẫn có thể
                lưu cung yêu thích trên thiết bị.
              </p>
            )}
          </>
        )}
        {panel==="detail"&&<>
          <Cover t={t} key={t.id}/>
          <div className="tabsTT">{["Tổng quan","Lịch trình & giá","Bản đồ","Đánh giá"].map((s,i)=><button key={i} aria-pressed={tab===i} onClick={()=>switchTab(i)}>{s}</button>)}</div>
          <div className="contentTT" key={tab}>
          {tab===0&&<>
            <div className="statsTT"><div>Độ cao<b>{t.h.toLocaleString("vi-VN")} m</b></div><div>{activePack?"Gói đang chọn":"Giá từ"}<b>{selectedPack?selectedPack.quote.price.toLocaleString("vi-VN")+" ₫":"Chưa có"}</b></div><div>Gói phù hợp<b>{options.length}</b></div></div>
            <div className="introTT"><div>{selectedPack?.tags||t.area}{score(t.id)}</div>
            <button className="green" onClick={()=>switchTab(1)}>{options.length?"Xem lịch trình từng ngày":"Thông tin tour"} <ArrowRight/></button></div>
            {selectedPack&&<Specs p={selectedPack}/>}
            {packs.filter(p=>p.destination_id===t.id).length>options.length&&<button className="reviewCTA" onClick={()=>{const all=packs.filter(p=>p.destination_id===t.id);clear();setCompare(tourChoices(all,activePack));dialog.current?.close();go(3)}}>Bỏ bộ lọc và so sánh {packs.filter(p=>p.destination_id===t.id).length} gói cùng cung →</button>}
            {options.length>1&&<button className="reviewCTA" onClick={()=>compareTrail(t.id)}>So sánh {Math.min(options.length,5)} gói tại {t.name} →</button>}
            <Field id={t.id}/>
            <Outlook id={t.id} key={t.id} cached={async()=>{
              if(!db)return;
              const {data}=await db.from("snapshots").select("payload").order("day",{ascending:false}).limit(1);
              return data?.[0]?.payload.weather[t.id];
            }}/>
            <div className="introTT"><button onClick={()=>switchTab(2)}><MapPin/> Xem vị trí</button><a href={t.id>16?t.source:t.id<=10?"https://52hz.vn/top-10-dinh-nui-cao-nhat-viet-nam/":t.id<=13?"https://uptrail.vn/tours/":"https://viettrekking.vn/tour-category/tour-trekking"}>Nguồn độ cao</a></div>
          </>}
          {tab===1&&!options.length&&<p>Chưa có giá hoặc lịch khởi hành cho {t.name}. Hãy kiểm tra điều kiện tham quan với đơn vị quản lý trước khi đi. <a href={t.source}>Xem nguồn ↗</a></p>}
{tab===1&&options.length>0&&<TourPicker initialDay={chosenDay} active={activePack} S={id=>{setPack(id);setReviewId(id)}} review={review} options={options} history={history} go={(id,day)=>{if(page!==3)setGuests(1);setPack(id);chooseDay(day);plan(id);open("plan")}}/>}
          {tab===2&&<Atlas list={[t]}/>}
          {tab===3&&<Field id={t.id}/>}
          {tab===3&&!reviewId&&<div className="storyTT"><h3>Góc trải nghiệm</h3>
          <a href={story.url} target="_blank" rel="noreferrer">{story.title} ↗</a>
          <p>Nguồn ngoài · {new URL(story.url).hostname}</p>{score(t.id)||"Chưa có đánh giá thành viên"}</div>}
          {tab===3 && community}<p role="status">{msg}</p>
          </div>
        </>}
        {["diary","admin"].includes(panel)&&community}
        {panel!=="detail"&&<p role="status">{msg}</p>}
      </dialog>
    </>
  );
}
