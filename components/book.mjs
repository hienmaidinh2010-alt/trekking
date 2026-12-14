export function bookPages(entries){
 return entries.flatMap((entry,trip)=>{
  const photos=[entry.pic,...(entry.extra||[]),entry.medal].filter(Boolean);
  return (photos.length?photos:[""]).map((src,index)=>({
   key:index?entry.id+":"+index:entry.id,trip,src,index,count:photos.length,
   medal:!!entry.medal&&index===photos.length-1
  }));
 });
}
export function turnBy(dx,dy){
 return Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.4?(dx<0?1:-1):0;
}
