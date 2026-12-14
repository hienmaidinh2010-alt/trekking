// Retain the user's exact packages when a filter hides part of a comparison.
export function compareSelection(rows,ids){
 const chosen=Array.from(new Set(ids)).map(id=>rows.find(p=>p.id===id)).filter(Boolean);
 if(ids.length||!rows.length)return chosen;
 const first=rows.find(p=>rows.some(q=>q.destination_id===p.destination_id&&q.operator!==p.operator))||rows[0];
 const other=rows.find(q=>q.destination_id===first.destination_id&&q.operator!==first.operator)
   ||rows.find(q=>q.destination_id===first.destination_id&&q.id!==first.id);
 return other?[first,other]:[first];
}
export function tourChoices(rows,preferred){
 const ordered=rows.slice().sort((a,b)=>Number(b.id===preferred)-Number(a.id===preferred));
 const providers=new Set();
 const first=[],rest=[];
 for(const p of ordered){
  (providers.has(p.operator)?rest:first).push(p.id);
  providers.add(p.operator);
 }
 return [...first,...rest].slice(0,5);
}

export function packageName(p){
 return Array.from(new Set([p.peak_name,p.operator,...p.quote.tour.split("·")].map(v=>v.trim()).filter(Boolean))).join(" · ");
}

export function fareBasis(pack){
 if(pack.average)return "Ước tính theo giá trung bình";
 return pack.price_basis==="Giá từ"?"Tính theo giá khởi điểm":"";
}

export function comparisonFare(pack, guests, money){
 return (pack.average?"≈ ":pack.price_basis==="Giá từ"?"Từ ":"")+money(pack.quote.price*guests);
}
