import {aliases} from "./search.mjs";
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

const keyOf=name=>name.trim().toLowerCase().replace(/\s+/g," ")
export function passportPlaces(trails,world){
 const places=new Map()
 const domestic=new Map()
 const plain=name=>keyOf(name).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replaceAll("đ","d")
 for(const t of world){
  const place={key:keyOf(t.name),country:t.country}
  for(const name of [t.name,t.name.replace(/ Trek$/,""),t.alias]){
   if(name)places.set(keyOf(name),place)
  }
 }
 for(const t of trails){
  const place={key:keyOf(t.name),country:"Việt Nam",h:t.h}
  for(const name of [t.name,...(aliases[t.id]?.split("|")??[])])domestic.set(plain(name),place)
 }
 return (name="")=>domestic.get(plain(name))||places.get(keyOf(name))||{key:keyOf(name),country:""}
}
