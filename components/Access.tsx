import {authReturn} from "./authReturn.mjs";
import { useState, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
type Mode = "login" | "register" | "forgot" | "reset";
const titles = {
  login: "Đăng nhập",
  register: "Đăng ký",
  forgot: "Gửi liên kết đặt lại",
  reset: "Lưu mật khẩu mới",
};
export function describeError(e: { code?: string; status?: number }) {
  if (e.status === 429)
    return "Bạn đã thử nhiều lần. Vui lòng đợi vài phút rồi thử lại.";
  if (e.status === 0)
    return "Không kết nối được máy chủ. Hãy kiểm tra mạng và thử lại.";
  switch (e.code) {
    case "invalid_credentials":
      return "Email hoặc mật khẩu Trek & Tales chưa đúng. Bạn có thể chọn Quên mật khẩu để đặt lại.";
    case "email_not_confirmed":
      return "Email chưa được xác nhận. Hãy mở thư xác nhận từ Supabase và kiểm tra cả mục thư rác.";
    case "email_address_not_authorized":
      return "Dịch vụ thư thử nghiệm chỉ gửi được tới email thuộc nhóm dự án.";
    case "weak_password":
      return "Mật khẩu mới quá yếu. Hãy dùng mật khẩu dài hơn và khó đoán hơn.";
    case "same_password":
      return "Hãy chọn mật khẩu mới khác mật khẩu cũ.";
    case "otp_expired":
    case "session_not_found":
      return "Liên kết đã hết hạn. Hãy yêu cầu một liên kết mới.";
    case "email_address_invalid":
      return "Địa chỉ email không hợp lệ.";
    default:
      return (
        "Chưa thể hoàn tất. Hãy thử lại sau." +
        (e.code ? " Mã lỗi: " + e.code : "")
      );
  }
}
export default function Access({
  db,
  recovery,
  done,
}: {
  db: SupabaseClient;
  recovery: boolean;
  done: (message: string) => void;
}) {
  const [mode, change] = useState<Mode>(recovery ? "reset" : "login");
  const [note, say] = useState(""),
    [busy, wait] = useState(false),
    [show, reveal] = useState(false),
    [email, setEmail] = useState("");
  function switchTo(next: Mode) {
    change(next);
    say("");
    reveal(false);
  }
  const login = mode === "login",
    reset = mode === "reset",
    forgot = mode === "forgot";
  async function social(provider:"google"|"facebook"){
    if(busy)return;
    wait(true);say("");
    try{
      const response=await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+"/auth/v1/settings",{headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!}});
      if(!response.ok)throw Error();
      if(!(await response.json()).external?.[provider]){
        say((provider==="google"?"Google":"Facebook")+" chưa được bật. Bạn có thể dùng địa chỉ Gmail ở ô email bên dưới.");
        return;
      }
      const {error}=await db.auth.signInWithOAuth({provider,options:{redirectTo:authReturn(location.origin,process.env.NEXT_PUBLIC_BASE_PATH)}});
      if(error)say(describeError(error));
    }catch{say("Chưa kết nối được. Hãy thử lại hoặc dùng email.")}
    finally{wait(false)}
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const password = String(
      new FormData(e.currentTarget).get("password") || "",
    );
    const redirectTo = authReturn(location.origin, process.env.NEXT_PUBLIC_BASE_PATH);
    const args = { email: email.trim(), password };
    wait(true);
    say("");
    try {
      const { error } = await (login
        ? db.auth.signInWithPassword(args)
        : reset
          ? db.auth.updateUser({ password })
          : forgot
            ? db.auth.resetPasswordForEmail(args.email, {
                redirectTo,
              })
            : db.auth.signUp({ ...args, options: { emailRedirectTo: redirectTo } }));
      if (error) {
        say(describeError(error));
        return;
      }
      if (login || reset) {
        done(reset ? "Đã đổi mật khẩu." : "Đã đăng nhập.");
        return;
      }
      switchTo("login");
      say(
        forgot
          ? "Nếu tài khoản đủ điều kiện, bạn sẽ nhận được thư đặt lại mật khẩu từ Supabase."
          : "Kiểm tra thư xác nhận từ Supabase, kể cả thư rác. Nếu đã có tài khoản, hãy đăng nhập.",
      );
    } catch {
      say("Kết nối bị gián đoạn. Hãy kiểm tra mạng rồi thử lại.");
    } finally {
      wait(false);
    }
  }
  return (
    <form className="access" onSubmit={submit}>
      <div className="authHero" style={{backgroundImage:"linear-gradient(15deg,#082f28ed,transparent),url("+(process.env.NEXT_PUBLIC_BASE_PATH||"")+"/hero.webp)"}}><small>TREK & TALES</small><h2>{login?"Mừng bạn trở lại":forgot||reset?"Khôi phục tài khoản":"Cùng nhau lên đường"}</h2></div>
      {!forgot&&!reset&&<div className="authSwitch">{(["login","register"] as const).map(k=><button type="button" key={k} disabled={busy} aria-pressed={mode===k} onClick={()=>switchTo(k)}>{titles[k]}</button>)}</div>}
      {!forgot&&!reset&&<div className="oauthTT">{(["google","facebook"] as const).map(p=><button key={p} disabled={busy} type="button" onClick={()=>social(p)}><b>{p==="google"?"G":"f"}</b> Tiếp tục với {p==="google"?"Google (Gmail)":"Facebook"}</button>)}<small>Hoặc dùng email và mật khẩu</small></div>}
      <h2 className="sr-only">
        {forgot ? "Quên mật khẩu" : reset ? "Đặt lại mật khẩu" : titles[mode]}
      </h2>
      {!reset && (
        <label>
          Email
          <input
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            required
            placeholder="ban@example.com"
          />
        </label>
      )}
      {!forgot && (
        <>
          <label>
            {login ? "Mật khẩu" : "Mật khẩu mới"}
            <input
              key={mode}
              name="password"
              type={show ? "text" : "password"}
              autoComplete={login ? "current-password" : "new-password"}
              minLength={login ? undefined : 8}
              required
              placeholder={
                login ? "Nhập mật khẩu" : "Tối thiểu 8 ký tự"
              }
            />
          </label>
          <div className="authlinks">
            <button type="button" onClick={() => reveal(!show)}>
              {show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            </button>
            {login && (
              <button
                type="button"
                disabled={busy}
                onClick={() => switchTo("forgot")}
              >
                Quên mật khẩu?
              </button>
            )}
          </div>
        </>
      )}
      <button className="green" type="submit" disabled={busy}>
        {busy ? "Đang xử lý…" : titles[mode]}
      </button>
      {note && <p role="alert">{note}</p>}
      {forgot && (
        <button
          type="button"
          disabled={busy}
          onClick={() => switchTo(login ? "register" : "login")}
        >
          {login ? "Chưa có tài khoản? Đăng ký" : "Quay lại đăng nhập"}
        </button>
      )}
      {!login && !reset && (
        <p>
          Hiện Supabase chỉ gửi thư xác nhận và đặt lại mật khẩu tới email thuộc
          nhóm dự án.
        </p>
      )}
    </form>
  );
}
