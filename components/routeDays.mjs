export function routeDays(route,start=""){
 const ms=Date.parse(start+"T00:00:00Z");
 return route.steps.map((step,i)=>{
  const n=i+(route.evening?0:1);
  const date=Number.isFinite(ms)?new Date(ms+i*86400000):null;
  return {step,label:n===0?"Tối đi":n>route.days?"Sáng về":"Ngày "+n,
   iso:date?date.toISOString().slice(0,10):"",
   stamp:date?["CN","T2","T3","T4","T5","T6","T7"][date.getUTCDay()]+" "+date.toISOString().slice(0,10).split("-").reverse().join("/"):""};
 });
}

export function firstTrekDate(route,start){
 if(!start||!route?.evening)return start;
 return routeDays(route,start)[1]?.iso||start;
}

export function canMarkTrek(route,start,today){
 const first=firstTrekDate(route,start);
 return Boolean(first && first<=today);
}
