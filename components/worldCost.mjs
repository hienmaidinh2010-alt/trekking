export function cost(t, rate, count, extras, reserve) {
  const base = Math.round(t.price * rate * (1+t.tax/100))
  const subtotal = (base + extras.reduce((a,b)=>a+b,0))*count
  const buffer = Math.round(subtotal*reserve/100)
  return {base,subtotal,buffer,total:subtotal+buffer}
}