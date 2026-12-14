export function cost(t, rate, count, extras, reserve) {
  const base = Math.round(t.price * rate * (1+t.tax/100))
  const subtotal = (base + extras.reduce((a,b)=>a+b,0))*count
  const buffer = Math.round(subtotal*reserve/100)
  return {base,subtotal,buffer,total:subtotal+buffer}
}
export function estimateIssue(people,reserve,extras){
 if(!Number.isSafeInteger(Number(people))||Number(people)<1)return "Số người phải là số nguyên từ 1 trở lên."
 if(reserve===""||!Number.isFinite(Number(reserve))||Number(reserve)<0)return "Nhập tỷ lệ dự phòng từ 0% trở lên."
 if(extras.some(v=>!Number.isSafeInteger(Number(v))||Number(v)<0))return "Chi phí ngoài tour cần là số đồng nguyên từ 0 trở lên."
 return ""
}
