export function weeklyDay(schedule=""){
 const m=String(schedule).toLowerCase().match(/thứ\s*(năm|sáu|5|6)/);
 return !m?0:["5","năm"].includes(m[1])?4:5;
}
export function allows(schedule,day){
 const d=Date.parse(day+"T00:00:00Z");
 if(!Number.isFinite(d)||new Date(d).toISOString().slice(0,10)!==day)return false;
 const w=new Date(d).getUTCDay();
 if(/cuối tuần/i.test(schedule))return w===0||w===6;
 return !weeklyDay(schedule)||w===weeklyDay(schedule);
}
export function choices(schedule,start){
 const dates=[];
 for(let i=1;dates.length<48&&i<=336;i++){
  const day=new Date(Date.parse(start)+i*86400000).toISOString().slice(0,10);
  if(allows(schedule,day))dates.push(day);
 }
 return dates;
}

export function returnPreview(pack,day,today){
 return {id:pack,day:day>=today&&day<="2099-12-31"&&allows("",day)?day:""};
}
