// Globe places the chosen trail first. Later trails must not replace its pin.
export function areaPins(trails){
 const seen=new Set();
 return trails.filter(t=>{
  if(seen.has(t.area))return false;
  seen.add(t.area);
  return true;
 });
}
