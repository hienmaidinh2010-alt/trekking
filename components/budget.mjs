export function budgetError(trip){
 if(Object.values(trip.qty||{}).concat(trip.reserve??0).some(n=>!Number.isInteger(n)||n<0||n>100))return "Số lượng và % dự phòng cần là số nguyên từ 0 đến 100.";
 if(!Number.isInteger(trip.people)||trip.people<1||trip.people>100)return "Nhập số khách từ 1 đến 100, dùng số nguyên.";
 if(trip.pack===30&&trip.people<5)return "Gói này cần ít nhất 5 khách. Tăng số khách hoặc chọn gói khác.";
 if([trip.extra,trip.porter,trip.gear].some(n=>!Number.isInteger(n)||n<0||n>100000000))return "Mỗi phụ phí phải là số nguyên từ 0 đến 100.000.000 ₫.";
 return "";
}
export const supplies=[
  {
    "name": "Porter riêng 1:1",
    "rent": 500000,
    "buy": 0,
    "url": "https://wildadventure.vn/tour-trekking-fansipang-noc-nha-dong-duong/"
  },
  {
    "name": "Gậy trekking",
    "rent": 50000,
    "buy": 215000,
    "url": "https://m.wetrek.vn/san-pham/gay-leo-nui-naturehike-trekking-pole-nh17d001-z.htm"
  },
  {
    "name": "Giày trekking",
    "rent": 150000,
    "buy": 999000,
    "url": "https://m.wetrek.vn/san-pham/trang-phuc.htm"
  },
  {
    "name": "Balo 40L / mua 35L",
    "rent": 80000,
    "buy": 1250000,
    "url": "https://m.wetrek.vn/san-pham/balo-trekking.htm"
  },
  {
    "name": "Áo gió",
    "rent": 100000,
    "buy": 759000,
    "url": "https://m.wetrek.vn/san-pham/ao-khoac-gio.htm"
  },
  {
    "name": "Túi ngủ",
    "rent": 70000,
    "buy": 595000,
    "url": "https://m.wetrek.vn/san-pham/tui-ngu.htm"
  }
];
export function breakdown(p){
 const parts=[p.price*p.people,p.extra*p.people,p.porter,p.gear,0,0,0];
 for(const [i,s] of supplies.entries()){
   parts[i?4:2]+=(p.qty?.[i+"r"]||0)*s.rent*(p.span||1);
   parts[5]+=(p.qty?.[i+"b"]||0)*s.buy;
 }
 parts[6]=Math.round(parts.reduce((a,b)=>a+b,0)*(p.reserve??0)/100);
 return parts;
}
export function totalCost(p){return breakdown(p).reduce((a,b)=>a+b,0)}
export function calendarEnd(start,days,nights){
 const count=Math.max(1,days||1,(nights||0)+1);
 return new Date(Date.parse(start)+86400000*count).toISOString().slice(0,10);
}

export function estimateInputs(draft,pack,guests){
 if(!draft||draft.pack!==pack)return {people:guests,extra:0,porter:0,gear:0,items:[]};
 const {people,extra,porter,gear,items,qty,reserve}=draft;
 return {people,extra,porter,gear,items,qty,reserve};
}

export function meanFare(pack,packs,current){
 const values=packs.filter(p=>p.destination_id===pack.destination_id&&p.days===pack.days&&p.id!==pack.id).map(p=>current.get(p.tour_url)?.price).filter(n=>n>0&&Number.isFinite(n));
 return values.length?Math.round(values.reduce((x,y)=>x+y,0)/values.length):0;
}

export const gearNames=["","Gậy trekking","Giày trekking","Balo","Áo gió","Túi ngủ"];
export function kitStatus(d,name){
 const i=gearNames.indexOf(name);
 const planned=i>0?(d.qty?.[i+"r"]||0)+(d.qty?.[i+"b"]||0):0;
 const included=(d.pack===34&&i===1)||([23,26,34].includes(d.pack)&&name==="Nước uống");
 const own=d.items.includes(name);
 return {planned,included,own,covered:own||included||(planned>=d.people&&d.people>0)};
}
export function starterKit(d){
 const qty={...d.qty};
 for(const i of [1,2,3]){
  const s=kitStatus(d,gearNames[i]);
  if(!s.covered&&d.people>s.planned)qty[i+"r"]=(qty[i+"r"]||0)+d.people-s.planned;
 }
 return qty;
}
export function shortlist(packs,origin,days,budget,hours,tag){
 const used=new Set();
 return packs.filter(p=>p.difficulty==="Dễ"&&(!origin||p.departure?.includes(origin))&&(!days||p.days===+days)&&(!budget||Math.round(p.quote.price*1.1)<=+budget)&&p.metrics.hours<=+hours&&(!tag||p.tags?.includes(tag)))
 .sort((a,b)=>a.metrics.hours-b.metrics.hours||a.metrics.gain-b.metrics.gain||a.quote.price-b.quote.price)
 .filter(p=>!used.has(p.destination_id)&&used.add(p.destination_id)).slice(0,3);
}
