import {readFileSync,writeFileSync} from "node:fs"
const trips=JSON.parse(readFileSync("world.json","utf8"))
const queue=Array.from(new Set(trips.map(t=>t.name)))
const photos={}
async function worker(){
 while(queue.length){
  const name=queue.shift()
  for(const t of trips.filter(x=>x.name===name)){
   try{
    const r=await fetch(t.url,{signal:AbortSignal.timeout(6500)})
    if(!r.ok)continue
    const html=await r.text()
    const meta=html.match(/<meta\b[^>]*>/gi)?.find(s=>/["']og:image["']/i.test(s))
    const src=meta?.match(/content\s*=\s*["']([^"']+)/i)?.[1]
    if(!src)continue
    const u=new URL(src.replaceAll("&amp;","&"),r.url)
    if(u.protocol!=="https:"||/logo|placeholder|default/i.test(u.pathname))continue
    photos[name]=u.href
    break
   }catch{}
  }
 }
}
await Promise.all(Array.from({length:4},worker))
for(const [name,url] of Object.entries({...photos}))if(Object.values(photos).filter(v=>v===url).length>1){
 for(const key of Object.keys(photos))if(photos[key]===url)delete photos[key]
}
console.log("Tour images",Object.keys(photos).length)
writeFileSync("tourImages.json",JSON.stringify(photos))
