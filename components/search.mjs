export const aliases = {1:"Phan Xi Păng|Fan Si Pan",2:"Pu Si Lung",3:"Pu Ta Leng",4:"Bạch Mộc Lương Tử|Kỳ Quan San",8:"Pơ Ma Lung",14:"Sa Mu U Bò",20:"Langbiang",23:"Thiên Cấm Sơn"};
const clean = s => String(s??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replaceAll("đ","d").replace(/[^a-z0-9]+/g," ").trim();
export function matchesQuery(query,trail,offer=null){
 // Separate common social tags and attached durations before applying filters.
 let search=clean(query)
  .replace(/\b(?:trekking|trek|tour)(?=[a-z])/g,"")
  .replace(/([a-z])(?=\d+(?:ngay|n)(?:\d+(?:dem|d))?\b)/g,"$1 ")
  .replace(/\b(?:nui\s*)?bach\s*ma\b/g,"bachma")
  .replace(/\b(?:nui\s*)?ba\s*den\b/g,"baden")
  .replace(/\b(?:tp\s*)?(?:ho chi minh|sai gon|hcm)\b/g,"tphcm").replace(/\b(\d+)\s*(?:ngay|n)\s*(\d+)\s*(?:dem|d)\b/g,"$1n$2d");
 if(!search)return true;
 // Treat durations as constraints, not independent word prefixes.
 let valid=true;
 search=search.replace(/\b(\d+)n(\d+)d\b/g,"$1n $2d").replace(/\b(\d+)\s*(ngay|n|dem|d)(?=\b)/g,(_,number,unit)=>{
  const field=unit.startsWith("n")?"days":"nights";
  if(offer?.[field]!==Number(number))valid=false;
  return " ";
 }).trim();
 if(!valid)return false;
 if(!search)return !!offer;
 if(!trail)return false;
 const parts=[trail.name,offer?.tour_area||trail.area,trail.region,trail.id>0?"Việt Nam":"",aliases[trail.id]];
 // Keep the place name intact when a hashtag includes a mountain prefix.
 const summit=clean(trail.name).replace(/^(?:nui|dinh) /,"");
 const compact=summit.replaceAll(" ","");
 if(search.replaceAll(" ","").includes(compact)){
  parts.push("leo "+summit,"nui "+summit,"dinh "+summit,"leo nui "+summit);
 }
 for(const name of aliases[trail.id]?.split("|")??[]){
  const normalized=clean(name);
  if(search.replaceAll(" ","").includes(normalized.replaceAll(" ","")))parts.push("leo nui "+normalized,"dinh "+normalized);
  for(const prefix of ["leo","leo nui","nui","dinh"]){
   const alias=prefix+" "+normalized;
   if(search.split(" ").some(term=>term.length>prefix.replaceAll(" ","").length&&alias.replaceAll(" ","").startsWith(term)))parts.push(alias);
  }
 }
 if(offer?.departure==="TP.HCM")parts.push("TP Hồ Chí Minh Sài Gòn","TPHCM");
 if(offer?.departure==="Sa Pa")parts.push("Sapa");
 if(offer)parts.push(offer.operator,offer.quote?.tour,offer.departure,offer.tags,offer.operator==="Fansipan Vietnam"?offer.notes?.split(" · ")[0]:offer.notes?.startsWith("Độ cao")?"":offer.notes,offer.days==null?"":offer.days+" ngày",offer.nights==null?"":offer.nights+" đêm");
 // Social posts also put the activity after the route abbreviation.
 const alias=clean(offer?.alias);
 if(alias)parts.push(alias,alias+"trek",alias+"trekking",alias+"tour");
 const words=parts.map(clean).filter(Boolean);
 const terms=search.split(" ").filter(w=>!["tour","trekking","trek"].includes(w));
 if(!terms.length)return !!offer;
 return terms.every(w=>words.some(part=>part.split(" ").some(token=>token.startsWith(w))||part.replaceAll(" ","").startsWith(w)));
}

export function routeOffers(filtered,name){
 return filtered.filter(t=>t.name===name)
}

export function overseasAreas(offers,country){
 return [...new Set(offers.filter(t=>t.country===country&&t.region).map(t=>t.region))].sort()
}
export function overseasMatch(t,country,district,domesticOnly){
 if(!country)return !domesticOnly
 return country===t.country&&(!district||t.region===district)
}

export function durationForPage(selected, page) {
  return (page === 2 || page === 3) && Number(selected) > 4 ? "" : selected;
}
