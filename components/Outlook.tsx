import {useEffect,useState} from "react";
import {Sun,Moon,CloudSun,CloudMoon,Cloud,CloudFog,CloudRain,CloudSnow,CloudLightning,Wind,Droplets,CalendarDays} from "lucide-react";
import trails from "../trails.json";

export function iso(offset=0){
 return new Date(Date.now()+7*3600000+offset*86400000).toISOString().slice(0,10)
}
function fmt(date:string){
 const d=new Date(date+"T00:00:00Z");
 return (d.getUTCDay()?"T"+(d.getUTCDay()+1):"CN")+" · "+date.slice(8)+"/"+date.slice(5,7)
}
export function recurring(id:number){
 if([3,11,12,13,14,15,22,24].includes(id))return 4;
 if([1,2,4,5,6,7,8,9,10,16,23,25,26,27].includes(id))return 5;
 return 0
}
export function fits(id:number,date:string){
 const wd=new Date(date+"T00:00:00Z").getUTCDay();
 return id===30?wd===0||wd===6:!recurring(id)||wd===recurring(id)
}
export function Dates({id,value,pick}:{id:number,value?:string,pick:(day:string)=>void}){
 const [page,set]=useState(0),[ready,mount]=useState(false);
 useEffect(()=>mount(true),[]);
 const weekday=recurring(id);
 const first=id===30?(6-new Date(iso(1)).getUTCDay()+7)%7+1:weekday?(weekday-new Date(iso(1)).getUTCDay()+7)%7+1:1;
 const step=weekday?7:1;
 useEffect(()=>{
   if(value){const offset=(Date.parse(value)-Date.parse(iso(first)))/86400000;
    if(id===30){const j=Array.from({length:180},(_,i)=>iso(i+1)).filter(v=>fits(id,v)).indexOf(value);if(j>=0&&j<48)set(Math.floor(j/8))}else if(offset>=0 && offset<step*48)set(Math.floor(offset/(step*8)))}
 },[value,id]);
 if(!ready)return null;
 return <div className="depart">
 <div className="rowtt"><CalendarDays size={18}/>{id===30?"Cuối tuần dự kiến · Chưa xác nhận chỗ":weekday?"Lịch dự kiến · tối thứ "+(weekday+1):"Ngày muốn đi"}</div>
 <div className="dates">{Array.from({length:8},(_,i)=>{
 const day=id===30?Array.from({length:180},(_,j)=>iso(j+1)).filter(v=>fits(id,v))[page*8+i]:iso(first+(page*8+i)*step);
 return <button key={day} type="button" title={day} aria-pressed={value===day} onClick={()=>pick(day)}>{fmt(day)}</button>})}</div>
 <div className="rowtt"><button type="button" disabled={!page} onClick={()=>set(page-1)}>← Trước</button>
 <button type="button" disabled={page>=5} onClick={()=>set(page+1)}>Sau →</button></div>
 <div className="hint">{id===30?"Giá ghép từ 5 khách. Cần hỏi nhà tour về chỗ trống.":weekday?"Theo lịch tuần của nhà tour trong mùa. Cần xác nhận ngày và chỗ trống.":"Nhà tour chưa công bố lịch cụ thể. Các ngày này chỉ để bạn lên kế hoạch."}</div>
 {value && weekday!==0 && new Date(value).getUTCDay()!==weekday && <p>Ngày bạn chọn khác lịch tuần. Hãy hỏi nhà tour về chuyến riêng.</p>}
 </div>
}
type Current={temperature_2m:number,wind_speed_10m:number,time:string,weather_code?:number,is_day?:number,relative_humidity_2m?:number};
type Daily={time:string[],weather_code:number[],temperature_2m_max:number[],temperature_2m_min:number[],precipitation_probability_max:number[],wind_speed_10m_max:number[]};
type Report=Current & {daily?:Daily};
function sky(n?:number,night=false){
 if(n===0)return [night?Moon:Sun,night?"Trời quang":"Trời nắng","#ffcb52"] as const;
 if(n===1||n===2)return [night?CloudMoon:CloudSun,"Có mây","#ffd461"] as const;
 if(n===3)return [Cloud,"Nhiều mây","#cfe3fa"] as const;
 if(n===45||n===48)return [CloudFog,"Sương mù","#dce8ef"] as const;
 if(n!=null&&n>=95)return [CloudLightning,"Mưa dông","#ffb25e"] as const;
 if(n!=null&&((n>=71&&n<=77)||n===85||n===86))return [CloudSnow,"Tuyết","#d9eefc"] as const;
 if(n!=null&&n>=51)return [CloudRain,n<=57?"Mưa phùn":"Có mưa","#81cfff"] as const;
 return [Wind,"Ghi nhận thời tiết","#dce8ef"] as const
}
function num(v?:number,u="°"){return Number.isFinite(v)?Math.round(v!)+u:"—"}
export function Outlook({id,date,cached}:{id:number,date?:string,cached?:()=>Promise<Report|undefined>}){
 const t=trails[id-1];
 const [data,set]=useState<Report|null>(null),[status,mark]=useState("Đang tải dự báo…"),[focus,pick]=useState("");
 useEffect(()=>{
   let live=true;
   const direct="https://api.open-meteo.com/v1/forecast?latitude="+t.x+"&longitude="+t.y+"&timezone=Asia%2FHo_Chi_Minh&current=temperature_2m,wind_speed_10m,weather_code,is_day,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&forecast_days=7";
   async function load(){
     let best:Report|undefined,source="";
     for(const url of [process.env.NEXT_PUBLIC_API?process.env.NEXT_PUBLIC_API+"/weather/"+id:"",direct]){
       if(!url||!live)continue;
       try{
        const r=await fetch(url,{signal:AbortSignal.timeout(8000)});
        if(!r.ok)continue;
        const j=await r.json();
        const next=j.current?{...j.current,daily:j.daily}:j;
        if(Number.isFinite(next.temperature_2m)) best=next;
        if(best?.daily?.time.length)break;
       }catch{}
     }
     if(!best?.daily && cached && live){
       try{const saved=await cached(); if(saved && (!best||saved.daily?.time.includes(iso()))){best=saved;source="Bản lưu · "}}catch{}
     }
     if(live){set(best||null);mark(best?source:"Chưa tải được thời tiết khu vực.")}
   }
   load();const timer=setInterval(load,900000);
   return ()=>{live=false;clearInterval(timer)}
 },[id]);
 useEffect(()=>pick(""),[date]);
 if(!data)return <p>{status}</p>;
 const d=data.daily,selected=focus||date||"",idx=d?.time.indexOf(selected)??-1;
 const [Icon,label,color]=sky(idx>=0?d?.weather_code[idx]:data.weather_code,idx<0&&data.is_day===0);
 return <div className="outlook">
 <div className="rowtt"><b>{t.area} · {idx>=0?fmt(selected):"Hiện tại"}</b><span>{status}{data.time.slice(8,10)+"/"+data.time.slice(5,7)+" · "+data.time.slice(11,16)}</span></div>
 <div className="nowtt"><Icon size={48} color={color}/><div><b>{idx>=0?num(d?.temperature_2m_min[idx])+" – "+num(d?.temperature_2m_max[idx],"°C"):num(data.temperature_2m,"°C")}</b><div>{label}</div></div></div>
 <div className="rowtt"><span><Wind size={18}/>{idx>=0?"Gió tối đa":"Gió"} {num(idx>=0?d?.wind_speed_10m_max[idx]:data.wind_speed_10m," km/h")}</span><span><Droplets size={17}/>{idx>=0?"Mưa "+num(d?.precipitation_probability_max[idx],"%"):"Độ ẩm "+num(data.relative_humidity_2m,"%")}</span></div>
 {date&&!d?.time.includes(date)&&<div className="notice">Chưa có dự báo cho {fmt(date)}. Bên dưới là các ngày gần nhất.</div>}
 {d?<><div className="weektt">{d.time.map((day,i)=>{
 const [Glyph,title,tint]=sky(d.weather_code[i]);return <button type="button" key={day} aria-label={fmt(day)+" "+title} aria-pressed={selected===day} onClick={()=>pick(day)}>
 {i===0&&day===iso()?"Hôm nay":fmt(day).split(" · ")[0]}<div>{day.slice(8)}/{day.slice(5,7)}</div><Glyph color={tint} size={23}/><b>{num(d.temperature_2m_max[i])}</b>{num(d.temperature_2m_min[i])}<span><Droplets size={12}/>{num(d.precipitation_probability_max[i],"%")}</span></button>
 })}</div><div className="rowtt"><span>Giọt nước · Khả năng mưa</span><button type="button" onClick={()=>pick("now")}>Hiện tại</button></div></>:<div>Chưa có dự báo theo ngày.</div>}
 <div className="hint">Dữ liệu khu vực, thời tiết trên đỉnh có thể khác. <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></div>
 </div>
}
