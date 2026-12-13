const aliases = {1:"Phan Xi Păng Fan Si Pan",2:"Pu Si Lung",3:"Pu Ta Leng",4:"Bạch Mộc Lương Tử Kỳ Quan San",8:"Pơ Ma Lung",14:"Sa Mu U Bò",20:"Langbiang",23:"Thiên Cấm Sơn"};
const clean = s => String(s??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replaceAll("đ","d").replace(/[^a-z0-9]+/g," ").trim();
export function matchesQuery(query,trail,offer=null){
 const search=clean(query).replace(/\b(?:tp\s*)?(?:ho chi minh|sai gon|hcm)\b/g,"tphcm").replace(/\b(\d+)\s*(?:ngay|n)\s*(\d+)\s*(?:dem|d)\b/g,"$1n$2d");
 if(!search)return true;
 if(!trail)return false;
 const parts=[trail.name,offer?.tour_area||trail.area,trail.region,aliases[trail.id]];
 if(offer?.departure==="TP.HCM")parts.push("TP Hồ Chí Minh Sài Gòn","TPHCM");
 if(offer?.departure==="Sa Pa")parts.push("Sapa");
 if(offer)parts.push(offer.operator,offer.quote?.tour,offer.departure,offer.tags,offer.operator==="Fansipan Vietnam"?offer.notes?.split(" · ")[0]:offer.notes?.startsWith("Độ cao")?"":offer.notes,offer.days+"n"+offer.nights+"d",offer.days+" ngày",offer.nights+" đêm");
 const words=parts.map(clean).filter(Boolean);
 const terms=search.split(" ").filter(w=>!["tour","trekking","trek"].includes(w));
 if(!terms.length)return !!offer;
 return terms.every(w=>words.some(part=>part.split(" ").some(token=>token.startsWith(w))||part.replaceAll(" ","").startsWith(w)));
}
