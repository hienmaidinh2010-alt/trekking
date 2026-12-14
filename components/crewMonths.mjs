// Keep the active filter visible even when a refresh removes its last invitation.
export function crewMonths(departures, selected){
 const months=new Set(departures.map(date=>date.slice(0,7)))
 if(selected)months.add(selected)
 return Array.from(months).sort()
}
