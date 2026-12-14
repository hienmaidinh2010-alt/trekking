export function metrics(p,refs){
 const ref=refs.find(r=>r.ids.includes(p.id));
 const km=p.km??ref?.km,gain=p.gain??ref?.gain;
 const hours=p.hours??(km&&gain&&p.days?Math.ceil((km/3+gain/600)*2/p.days)/2:null);
 return {km,gain,hours,ref};
}
export function metricText(p,key,unit){
 const val=p.metrics[key];
 if(!val)return "Chưa có dữ liệu";
 const prefix=p[key]!=null?"":key==="gain"&&[19,20].includes(p.id)?"≥ ":"≈ ";
 return prefix+val.toLocaleString("vi-VN")+unit;
}
