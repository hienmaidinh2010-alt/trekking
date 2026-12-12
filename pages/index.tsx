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
const norm = (x: string) =>
  x
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d");
const areas = Array.from(new Set(trails.map((t) => t.area)));
type Entry = {
  id: string;
  trail: number;
  author: string;
  kind: string;
  body: string;
  stars: number;
  created: string;
};
export default function Home() {
  const [q, Q] = useState(""),
    [area, A] = useState(""),
    [high, H] = useState(""),
    [saved, S] = useState<number[]>([]),
    [only, O] = useState(false),
    [panel, P] = useState(""),
    [idx, I] = useState(0),
    [msg, M] = useState(""),
    [user, U] = useState<User | null>(null),
    [rows, R] = useState<Entry[]>([]),
    [offers, F] = useState(prices),
    [weather, W] = useState(""),
    [snapshotDay, setSnapshotDay] = useState(""),
    [rev, V] = useState(0);
  const [recovery, setRecovery] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [days,setDays]=useState(""), [budget,setBudget]=useState(""), [level,setLevel]=useState(""), [tag,setTag]=useState(""), [initial,plan]=useState(0);
  const packs=packages(offers);
  const matched=packs.filter(p=>(!days || p.days===+days) && (!budget || p.quote.price<=+budget) && (!level || p.difficulty===level) && (!tag || p.tags?.includes(tag)));
  const t = trails[idx],
    admin = user?.app_metadata.role === "admin";
  function open(name: string) {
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
  function list() {
    document.getElementById("list")?.scrollIntoView();
  }
  function clear() {
    setDays("");setBudget("");setLevel("");setTag("");
    Q("");
    A("");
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
  useEffect(() => {
    if (panel !== "detail") return;
    let live = true;
    W("Đang tải thời tiết…");
    const url = process.env.NEXT_PUBLIC_API
      ? process.env.NEXT_PUBLIC_API + "/weather/" + t.id
      : "https://api.open-meteo.com/v1/forecast?latitude=" +
        t.x +
        "&longitude=" +
        t.y +
        "&current=temperature_2m,wind_speed_10m&timezone=Asia%2FHo_Chi_Minh";
    async function load() {
      let c;
      let cached = false;
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(9000) });
        if (res.ok) {
          const j = await res.json();
          c = j.current || j;
        }
      } catch {}
      if (!c && db) {
        const { data } = await db
          .from("snapshots")
          .select("payload")
          .order("day", { ascending: false })
          .limit(1);
        c = data?.[0]?.payload.weather[t.id];
        cached = !!c;
      }
      if (live)
        W(
          c
            ? c.temperature_2m +
                " °C · Gió " +
                c.wind_speed_10m +
                " km/h · " +
                c.time.replace("T", " ") +
                (cached ? " (bản lưu)" : "")
            : "Chưa có dữ liệu thời tiết.",
        );
    }
    load();
    return () => {
      live = false;
    };
  }, [t, panel]);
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
  const visible = trails.filter(
    (a) =>
      matched.some(p=>p.destination_id===a.id) && (!only || saved.includes(a.id)) &&
      (!area || a.area === area) &&
      (!high || (high === "up") === a.h >= 3000) &&
      norm(
        a.name + " " + a.area + (a.id === 4 ? " Bạch Mộc Lương Tử" : ""),
      ).includes(norm(q.trim())),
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
        (panel === "admin" || e.trail === t.id),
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
  const story = catalog.stories[idx];
  const history = offers
    .filter((a) => a?.trail === t.id && /^https:\/\//.test(a.url))
    .filter(
      (a, i, all) =>
        all.findIndex((b) => b.day === a.day && b.tour === a.tour) === i,
    )
    .sort((a, b) => b.day.localeCompare(a.day));
  const latest = history
    .filter((a, i) => history.findIndex((b) => b.tour === a.tour) === i)
    .sort((a, b) => a.price - b.price);
  return (
    <>
      <Head>
        <title>Trek & Tales · Khám phá Tây Bắc</title>
        <meta name="viewport" content="width=device-width,initial-scale=1" />
      </Head>
      <header>
        <nav>
          <strong>
            <MountainSnow size={35} />
            Trek & Tales
          </strong>
          <button
            onClick={() => {
              clear();
              list();
            }}
          >
            <Compass />
            Khám phá
          </button>
          <button onClick={() => open("map")}>
            <MapIcon />
            Bản đồ
          </button>
          <button onClick={() => open("diary")}>
            <BookOpen />
            Nhật ký
          </button>
          <button
            onClick={() => {
              clear();
              O(true);
              list();
            }}
          >
            <Heart />
            Yêu thích {saved.length || ""}
          </button>
          <button className="green" onClick={() => open("auth")}>
            <UserRound />
            {user ? "Tài khoản" : "Đăng nhập"}
          </button>
        </nav>
      </header>
      <section>
        <div className="wrap">
          <small>VIỆT NAM / TÂY BẮC</small>
          <h1>
            Đi giữa núi rừng.
            <br />
            <em>Viết nên câu chuyện.</em>
          </h1>
          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              O(false);
              list();
            }}
          >
            <Search />
            <input
              aria-label="Tìm cung"
              placeholder="Bạn muốn chinh phục đỉnh nào?"
              value={q}
              onChange={(e) => Q(e.target.value)}
            />
            <button className="green">
              Tìm kiếm <ArrowRight />
            </button>
          </form>
        </div>
      </section>
      <main id="list" className="wrap">
        <div className="tripbar">
          <button onClick={()=>open("passport")}><CalendarDays/> Hộ chiếu & lịch đi</button>
          <button onClick={()=>open("feed")}><MessagesSquare/> Chuyện trên đường</button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <h2>
            {only ? "Yêu thích" : "Khám phá cung trekking"}{" "}
            <sup>{visible.length}</sup>
          </h2>
          <div className="flex gap-2 items-center">
            <SlidersHorizontal size={17} />
            <select
              aria-label="Khu vực"
              value={area}
              onChange={(e) => A(e.target.value)}
            >
              <option value="">Khu vực</option>
              {areas.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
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
          <select aria-label="Thời lượng" value={days} onChange={e=>setDays(e.target.value)}><option value="">Số ngày</option>{[1,2,3,4].map(d=><option key={d} value={d}>{d} ngày</option>)}</select>
          <select aria-label="Ngân sách" value={budget} onChange={e=>setBudget(e.target.value)}><option value="">Giá mỗi người</option>{[2,3,4,5].map(n=><option key={n} value={n*1000000}>Đến {n} triệu</option>)}</select>
          <select aria-label="Độ khó" value={level} onChange={e=>setLevel(e.target.value)}><option value="">Độ khó</option>{Array.from(new Set(packs.map(p=>p.difficulty).filter(Boolean))).map(l=><option key={l} value={l!}>{l}</option>)}</select>
          <select aria-label="Trải nghiệm" value={tag} onChange={e=>setTag(e.target.value)}><option value="">Trải nghiệm</option>{["Săn mây","Ngắm hoa","Khám phá","Thử thách","Chinh phục","Mạo hiểm","Thong dong","Chữa lành"].map(x=><option key={x}>{x}</option>)}</select>
          <button onClick={clear}>Xóa bộ lọc</button>
        </div>
        {!visible.length && (
          <p>
            Chưa có cung phù hợp. <button onClick={clear}>Xem tất cả</button>
          </p>
        )}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((a) => (
            <article key={a.id}>
              <button
                className="block w-full text-left"
                onClick={() => {
                  I(a.id - 1);
                  open("detail");
                }}
              >
                <img
                  src={
                    (process.env.NEXT_PUBLIC_BASE_PATH || "") +
                    "/" +
                    a.img +
                    ".webp"
                  }
                  alt=""
                />
                <div className="p-5">
                  <h3>
                    {a.name}
                    <ArrowUpRight />
                  </h3>
                  <span>
                    <MapPin />
                    {a.area} ·
                    <MountainSnow />
                    {a.h.toLocaleString("vi-VN")} m
                  </span>
                  {matched.filter(p=>p.destination_id===a.id).slice(0,1).map(p=><div className="quote" key={p.id}>
                  <div>{[p.days && p.days+" ngày",p.difficulty && "Độ khó "+p.difficulty,p.tags?.split(" · ")[0]].filter(Boolean).join(" · ")}</div>
                  <b>Từ {p.quote.price.toLocaleString("vi-VN")} ₫</b></div>)}
                  {score(a.id)}
                </div>
              </button>
              {cardFav(a.id)}
            </article>
          ))}
        </div>
        <footer>
          Ảnh minh họa từ Unsplash · Địa danh và độ cao theo{" "}
          <a href="https://52hz.vn/top-10-dinh-nui-cao-nhat-viet-nam/">52Hz</a>{" "}
          · UpTrail · Viettrekking · Yêu thích khi chưa đăng nhập được lưu trên thiết bị.
        </footer>
      </main>
      <dialog ref={dialog} onClose={() => P("")}>
        <button
          aria-label="Đóng"
          className="close"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        {["feed","passport","plan"].includes(panel) && <Trips key={panel+(user?.id||"guest")} scope={user?.id||"guest"} mode={panel} initial={initial} packs={packs} posts={rows} visit={id=>{I(id-1);open("detail")}}/>}
        {panel === "auth" && (
          <>
            {user && !recovery ? (
              <>
                <h2>Tài khoản</h2>
                <>
                  <p>{user.email}</p>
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
                  M(message);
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
        {panel === "map" && (
          <>
            <h2>Bản đồ khu vực</h2>
            {selectTrail}
            <button className="green" onClick={() => open("detail")}>
              Chi tiết cung
            </button>
          </>
        )}
        {panel === "detail" && (
          <>
            <h2>{t.name}</h2>
            <button className="green" onClick={()=>{plan((matched.find(p=>p.destination_id===t.id)||packs.find(p=>p.destination_id===t.id))!.id);open("plan")}}><CalendarDays/>Lên kế hoạch</button>
            {score(t.id) || <p>Chưa có đánh giá của thành viên.</p>}
            <p>
              {t.area} · {t.h} m ·{" "}
              <a href={t.id <= 10 ? "https://52hz.vn/top-10-dinh-nui-cao-nhat-viet-nam/" : t.id<=13 ? "https://uptrail.vn/tours/" : "https://viettrekking.vn/tour-category/tour-trekking"}>
                Nguồn độ cao
              </a>
            </p>
            <p>
              {weather} · <a href="https://open-meteo.com/">Open-Meteo</a>
            </p>
          </>
        )}
        {["map", "detail"].includes(panel) && (
          <>
            <iframe
              title="Bản đồ khu vực"
              width="100%"
              height="250"
              src={
                "https://www.openstreetmap.org/export/embed.html?bbox=" +
                [t.y - 0.3, t.x - 0.18, t.y + 0.3, t.x + 0.18].join(",") +
                "&layer=mapnik&marker=" +
                t.x +
                "," +
                t.y
              }
            />
            <p>
              Bản đồ và thời tiết theo <a href={t.source}>khu vực {t.area}</a>.
              Điểm đánh dấu chỉ để tham khảo, không dùng dẫn đường.
            </p>
          </>
        )}
        {panel === "detail" && (
          <>
            <h3>Góc trải nghiệm</h3>
            <p><a href={story.url} target="_blank" rel="noopener noreferrer">{story.title} ↗</a><br/>
            <small>Nguồn ngoài · {new URL(story.url).hostname} · Không tính vào điểm thành viên</small></p>
            <h3>So sánh giá tour ({latest.length})</h3>
            {!latest.length && <p>Chưa có báo giá có nguồn.</p>}
            {latest.map((o) => (
              <details key={o.tour}>
                <summary>
                  {o.tour} · {o.tour.startsWith("Fansipan") ? "từ " : ""}
                  {o.price.toLocaleString("vi-VN")} ₫ · {o.day}
                </summary>
                {catalog.packages.filter(p=>p.tour_url===o.url || (p.destination_id===1 && p.notes?.startsWith("FSPVN") && o.tour.endsWith(p.notes.slice(0,8)))).map(p=>
                  <div key={p.id}>
                    <p>{[p.departure && "Từ "+p.departure,p.days && p.days+" ngày",p.nights ? p.nights+" đêm":null,p.km && p.km+" km",p.difficulty && "Độ khó "+p.difficulty,p.schedule].filter(Boolean).join(" · ")}</p>
                    <button className="green" onClick={()=>{plan(p.id);open("plan")}}>Dự toán tour này</button>
                    {p.tags && <p>{p.tags}</p>}
                    {p.notes && <p>{p.notes}</p>}
                    {p.promo && <p>Ưu đãi ghi nhận 12/12/2026 · {p.promo} · {p.price_vnd.toLocaleString("vi-VN")} ₫/người. Hỏi nhà tour về hiệu lực.</p>}
                    <p><a href={p.tour_url} target="_blank" rel="noopener noreferrer">Xem tour ↗</a> · <a href={catalog.sources[p.source_id-1].url}>Bảng giá nguồn</a></p>
                  </div>)}
                {history.filter((b) => b.tour === o.tour).length < 2 ? (
                  <p>Mới có một lần ghi nhận, chưa thể tính biến động.</p>
                ) : (
                  <p>
                    Chênh lệch so với lần trước:{" "}
                    {(
                      o.price -
                      history.filter((b) => b.tour === o.tour)[1].price
                    ).toLocaleString("vi-VN", {
                      signDisplay: "exceptZero",
                    })}{" "}
                    ₫
                  </p>
                )}
                Ghi nhận theo ngày
                {history
                  .filter((b) => b.tour === o.tour)
                  .map((b, i) => (
                    <p key={i}>
                      {b.day} · {b.price.toLocaleString("vi-VN")} ₫ ·{" "}
                      <a href={b.url}>Nguồn giá</a>
                    </p>
                  ))}
              </details>
            ))}
            {latest.length > 0 && (
              <p>
                Giá tham khảo khi tra cứu. Mở từng gói để xem lịch sử và kiểm
                tra giá với nhà tour.
              </p>
            )}
          </>
        )}
        {["detail", "diary", "admin"].includes(panel) && (
          <>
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
                    const { error } = await db!.from("entries").insert({
                      trail: t.id,
                      kind:
                        panel === "diary"
                          ? "diary"
                          : stars
                            ? "review"
                            : "comment",
                      stars: stars || null,
                      body: String(f.get("body")).trim(),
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
                    <select name="stars">
                      <option value="">Bình luận</option>
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} sao
                        </option>
                      ))}
                    </select>
                  )}
                  <textarea
                    required
                    name="body"
                    maxLength={3000}
                    placeholder={
                      panel === "diary"
                        ? "Ghi lại chuyến đi…"
                        : "Viết chia sẻ công khai…"
                    }
                  />
                  <button className="green">Lưu bài</button>
                </form>
              )
            )}
            {items.map((e) => (
              <p key={e.id}>
                {trails[e.trail - 1].name} · {e.created.slice(0, 10)}{" "}
                {"★".repeat(e.stars || 0)}
                <br />
                {e.body}{" "}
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
          </>
        )}
        <p role="status">{msg}</p>
      </dialog>
    </>
  );
}
