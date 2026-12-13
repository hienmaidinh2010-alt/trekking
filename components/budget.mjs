export function budgetError(trip){
 if(!Number.isInteger(trip.people)||trip.people<1||trip.people>100)return "Nhập số khách từ 1 đến 100, dùng số nguyên.";
 if(trip.pack===30&&trip.people<5)return "Gói này cần ít nhất 5 khách. Tăng số khách hoặc chọn gói khác.";
 if([trip.extra,trip.porter,trip.gear].some(n=>!Number.isInteger(n)||n<0||n>100000000))return "Mỗi phụ phí phải là số nguyên từ 0 đến 100.000.000 ₫.";
 return "";
}
export function totalCost(p){return (p.price+p.extra)*p.people+p.porter+p.gear}
export function calendarEnd(start,days,nights){
 const count=Math.max(1,days||1,(nights||0)+1);
 return new Date(Date.parse(start)+86400000*count).toISOString().slice(0,10);
}

export function estimateInputs(draft,pack,guests){
 if(!draft||draft.pack!==pack)return {people:guests,extra:0,porter:0,gear:0,items:[]};
 const {people,extra,porter,gear,items}=draft;
 return {people,extra,porter,gear,items};
}
