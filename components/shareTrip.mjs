import {packageName} from "./selection.mjs"
import {allows} from "./dates.mjs"
import {approach} from "./metrics.mjs"
import {routeDays} from "./routeDays.mjs"

export function shareTrip(pack,route,start){
 const name=pack.quote?.tour?packageName(pack):[pack.peak_name,pack.operator].filter(Boolean).join(" · ")
 const title=[name,approach(pack.id),pack.departure].filter(Boolean).join(" · ")
 if(!start)return title+"\nChưa chọn ngày"
 const rows=route?routeDays({...route,days:pack.days},start):[]
 const lines=[title,"Khởi hành dự kiến "+start.split("-").reverse().join("/")]
 if(rows.length>1)lines.push("Chặng cuối dự kiến · "+rows.at(-1).stamp)
 if(!allows(pack.schedule,start))lines.push("Ngoài lịch thường lệ · Cần xác nhận chuyến riêng và phụ phí với nhà tour.")
 return lines.join("\n")
}
