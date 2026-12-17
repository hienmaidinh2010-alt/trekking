import { PGlite } from "@electric-sql/pglite";
import { readFileSync as read } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
await db.exec(
  `create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);grant usage on schema auth to authenticated,anon;
create function auth.uid() returns uuid language sql as $$select current_setting('app.id',true)::uuid$$;
create function auth.jwt() returns jsonb language sql as $$select '{}'::jsonb$$;
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');` +
    read("schema.sql", "utf8"),
);
await db.exec(
  "set role authenticated;set app.id='00000000-0000-0000-0000-000000000001';insert into entries(trail,kind,body) values(1,'diary','private'),(1,'comment','test'),(2,'favorite','')",
);
await assert.rejects(
  db.exec("insert into entries(trail,kind) values(2,'favorite')"),
);
await assert.rejects(
  db.exec(
    "insert into entries(trail,kind,stars,body) values(2,'review',6,'x')",
  ),
);
await db.exec("set app.id='00000000-0000-0000-0000-000000000002'");
assert.equal((await db.query("select * from entries")).rows.length, 1);
assert.equal(
  (await db.query("delete from entries returning id")).rows.length,
  0,
);
await db.exec("set role anon");
assert.equal((await db.query("select * from entries")).rows.length, 1);
await db.exec("reset role; insert into auth.users values ('00000000-0000-0000-0000-000000000003');");
await db.exec(read("social.sql","utf8"));
const uid=i=>"00000000-0000-0000-0000-00000000000"+i;
const login=i=>db.exec("set role authenticated;set app.id='"+uid(i)+"'");
await login(1);
await db.exec("insert into trek_profiles(nickname,pace,trail,departure,seeking) values('Mai','slow',23,current_date+1,true)");
await login(2);
await db.exec("insert into trek_profiles(nickname,pace) values('An','slow')");
await db.exec("insert into trek_messages(recipient,body) values('"+uid(1)+"','hello')");
await login(1);
assert.equal((await db.query("select * from trek_messages")).rows.length,1);
await db.exec("insert into trek_messages(recipient,body) values('"+uid(2)+"','reply')");
await login(3);
assert.equal((await db.query("select * from trek_messages")).rows.length,0);
assert.equal((await db.query("update trek_profiles set nickname='x' returning id")).rows.length,0);
await assert.rejects(db.exec("insert into trek_messages(sender,recipient,body) values('"+uid(2)+"','"+uid(1)+"','spoof')"));
await db.exec("set role anon");
await assert.rejects(db.query("select * from trek_messages"));
await db.close();
console.log("RLS and constraints OK");

const summits=JSON.parse(read("trails.json","utf8"));
assert.equal(new Set(summits.map(({x,y})=>[x,y].join(","))).size,summits.length,"Duplicate terrain centers");
for(const t of summits)assert(t.x>8&&t.x<24&&t.y>102&&t.y<110&&t.coordinateSource.startsWith("https://"),t.name);

import {matchesQuery} from "./components/search.mjs";
const offersForSearch=JSON.parse(read("catalog.json","utf8")).packages;
const searchIds=q=>offersForSearch.filter(p=>matchesQuery(q,summits.find(t=>t.id===p.destination_id),p)).map(p=>p.id);
for(const [social,plain] of [["#LeoFansipan","Fansipan"],["#LeoTaChiNhu","Tà Chì Nhù"],["#LeoLaoThan","Lảo Thẩn"],["#DinhBachMocLuongTu","Bạch Mộc Lương Tử"],["#LeoFansipan2N1Đ","Fansipan 2N1Đ"]]){
 assert(searchIds(plain).length>0);
 assert.deepEqual(searchIds(social),searchIds(plain),social);
}
assert(searchIds("Tà Chì Nhù Nậm Nghiệp").includes(7));
assert(!searchIds("Tà Chì Nhù Nậm Nghiệp").includes(4));
assert(searchIds("UPTRAIL ta chi nhu 2n1d").includes(7));
assert(!searchIds("uptrail ta chi nhu").includes(26));
assert(searchIds("#bachmocluongtu").includes(3));
assert(searchIds("pu ta leng").includes(14));
assert(searchIds("Ba Den").includes(31));
assert.equal(searchIds("").length,offersForSearch.length);
assert(!searchIds("ta chi nhu tram tau").includes(7));

import {choices,allows,weeklyDay} from "./components/dates.mjs";
for(const p of offersForSearch){
 const dates=choices(p.schedule,"2026-12-12");
 assert.equal(new Set(dates).size,48);
 assert(dates.every(d=>allows(p.schedule,d)&&d>"2026-12-12"));
}
for(const id of [27,28]){
 const p=offersForSearch.find(x=>x.id===id);
 assert.equal(weeklyDay(p.schedule),5);
 assert.equal(p.departure,"Hà Nội");
 assert.equal(choices(p.schedule,"2026-12-13")[0],"2026-12-18");
}
assert.equal(choices("Cuối tuần","2026-12-12")[0],"2026-12-13");
assert(!allows(null,"2027-02-29"));
assert.equal(choices(null,"2026-12-31")[0],"2027-01-01");

import {compareSelection,tourChoices,packageName,comparisonFare} from "./components/selection.mjs";
const fanOffers=offersForSearch.filter(p=>p.destination_id===1);
const fanIds=tourChoices(fanOffers,21);
assert.equal(fanIds[0],21);
assert(fanIds.includes(25));
assert.equal(fanIds.length,5);
assert.equal(compareSelection(fanOffers,[7,25])[0].id,25);
assert.equal(compareSelection(fanOffers,[7,4]).length,0);
assert.equal(compareSelection(fanOffers,[7,25]).length,1);
assert.equal(compareSelection(fanOffers,[]).length,2);
assert.equal(compareSelection([fanOffers[0],offersForSearch[0]],[]).length,1);
assert.equal(packageName({peak_name:"Bạch Mã",operator:"Omely Tour",quote:{tour:"Omely Tour · 1 ngày · Bạch Mã"}}),"Bạch Mã · Omely Tour · 1 ngày");

import {totalCost,budgetError,calendarEnd} from "./components/budget.mjs";
const budgetCase={people:5,pack:30,price:1200000,extra:200000,gear:300000,porter:500000};
assert.equal(totalCost(budgetCase),7800000);
assert.equal(budgetError(budgetCase),"");
for(const change of [{people:4},{people:5.5},{people:101},{gear:-1},{extra:1.5},{porter:100000001}])assert(budgetError({...budgetCase,...change}));
assert.equal(calendarEnd("2026-12-31",2,3),"2027-01-04");
assert.equal(calendarEnd("2026-12-31",2,1),"2027-01-02");

assert(searchIds("Fansipan 2 ngày 1 đêm").includes(17));
assert(!searchIds("Fansipan 2 ngày 1 đêm").includes(25));
assert(searchIds("Fansipan 2N 3Đ").includes(25));
assert(searchIds("Bà Đen Sài Gòn").includes(31));
assert(searchIds("HCM Bà Đen").includes(32));
assert(searchIds("fansipan sapa").includes(18));

for(const [query,days,nights] of [["Fansipan 1 ngày",1,null],["Fansipan 2 ngày",2,null],["Fansipan 1 đêm",null,1],["Fansipan 2N1Đ",2,1],["Fansipan 2N 3Đ",2,3]]){
 const expected=offersForSearch.filter(p=>p.destination_id===1&&(days===null||days===p.days)&&(nights===null||nights===p.nights)).map(p=>p.id);
 assert.deepEqual(searchIds(query),expected,query);
}

import {routeDays} from "./components/routeDays.mjs";
const routesTT=JSON.parse(read("itineraries.json","utf8"));
for(const r of routesTT){
 const pack=offersForSearch.find(p=>p.id===r.id);
 assert.equal(r.url,pack.tour_url);
 assert.equal(r.source,pack.info_url||pack.tour_url);
 assert.ok(r.steps.length>=pack.days+Number(r.evening));
 assert.ok(r.steps.every(s=>s.trim().length>0));
}
assert.equal(new Set(routesTT.map(r=>r.id)).size,routesTT.length);
const fanRouteTT=routeDays({...routesTT.find(r=>r.id===25),days:2},"2026-12-31");
assert.deepEqual(fanRouteTT.map(r=>r.label),["Tối đi","Ngày 1","Ngày 2","Sáng về"]);
assert.equal(fanRouteTT[1].stamp,"T6 01/01/2027");
assert.equal(fanRouteTT[3].iso,"2027-01-03");
assert.equal(routeDays({...routesTT.find(r=>r.id===18),days:1})[0].label,"Ngày 1");
assert.equal(calendarEnd("2026-12-31",routesTT.find(r=>r.id===34).steps.length,2),"2027-01-04");

import {returnPreview} from "./components/dates.mjs";
assert.deepEqual(returnPreview(25,"2027-01-01","2026-12-13"),{id:25,day:"2027-01-01"});
for(const date of ["","2026-12-12","2027-02-29","2100-01-01"])assert.equal(returnPreview(25,date,"2026-12-13").day,"");

import {estimateInputs} from "./components/budget.mjs";
const omelyDraft={pack:30,people:5,extra:0,porter:0,gear:0,items:[]};
assert.equal(totalCost({...estimateInputs(omelyDraft,30,1),price:1390000}),6950000);
assert.equal(totalCost({...estimateInputs({...omelyDraft,extra:100000,porter:300000},30,1),price:1390000}),7750000);
assert.equal(estimateInputs(omelyDraft,29,2).people,2);
assert.equal(estimateInputs(undefined,30,1).people,1);

for(const q of ["Bà Đen","Núi Bà Đen","#nuibaden","#trekkingbaden"]){
 assert.deepEqual(searchIds(q),offersForSearch.filter(p=>p.destination_id===21).map(p=>p.id),q);
}
for(const [tag,plain] of [["#Fansipan2N1Đ","Fansipan 2 ngày 1 đêm"],["#TaChiNhu2N2D","Tà Chì Nhù 2N2Đ"],["#trekkinglaothan","Lảo Thẩn"],["#tourbachma","Bạch Mã"]]){
 assert(searchIds(plain).length>0);
 assert.deepEqual(searchIds(tag),searchIds(plain),tag);
}
assert.deepEqual(searchIds("Núi Bạch Mã"),offersForSearch.filter(p=>p.destination_id===18).map(p=>p.id));

for(const query of ["Núi Fansipan 2N1Đ","Đỉnh Fansipan 2N1Đ","#NuiFansipan2N1D","#DinhFansipan2N1D"]){
 assert.deepEqual(searchIds(query),searchIds("Fansipan 2N1Đ"),query);
}
for(const query of ["Núi Lảo Thẩn","#dinhlaothan","leo núi Lảo Thẩn"]){
 assert.deepEqual(searchIds(query),searchIds("Lảo Thẩn"),query);
}
assert.deepEqual(searchIds("Đỉnh Sa Mu"),offersForSearch.filter(p=>p.destination_id===14).map(p=>p.id));

import {firstTrekDate} from "./components/routeDays.mjs";
assert.equal(firstTrekDate(routesTT.find(r=>r.id===25),"2026-12-18"),"2026-12-19");
assert.equal(firstTrekDate(routesTT.find(r=>r.id===17),"2026-12-18"),"2026-12-18");
assert.equal(firstTrekDate(undefined,"2026-12-18"),"2026-12-18");
for(const r of routesTT){
 const days=offersForSearch.find(p=>p.id===r.id).days;
 const first=routeDays({...r,days},"2026-12-31").find(row=>row.label==="Ngày 1");
 assert.equal(firstTrekDate(r,"2026-12-31"),first.iso);
 assert.equal(firstTrekDate(r,""),"");
}

import {canMarkTrek} from "./components/routeDays.mjs";
for(const route of routesTT){
 assert.equal(canMarkTrek(route,"2026-12-31","2026-12-30"),false);
 assert.equal(canMarkTrek(route,"2026-12-31","2026-12-31"),!route.evening);
 assert.equal(canMarkTrek(route,"2026-12-31","2027-01-01"),true);
 assert.equal(canMarkTrek(route,"","2026-12-31"),false);
}
assert.equal(canMarkTrek(undefined,"2026-12-31","2026-12-31"),true);

import {areaPins} from "./components/areaPins.mjs";
for(const chosen of summits){
 const ordered=[chosen,...summits.filter(t=>t!==chosen)];
 const pins=areaPins(ordered);
 assert.equal(pins.find(t=>t.area===chosen.area),chosen);
 assert.deepEqual(pins.map(t=>t.area),[...new Set(ordered.map(t=>t.area))]);
}

import {authReturn} from "./components/authReturn.mjs";
assert.equal(authReturn("https://hienmaidinh2010-alt.github.io","/trekking"),"https://hienmaidinh2010-alt.github.io/trekking/");
assert.equal(authReturn("http://localhost:3000"),"http://localhost:3000/");

import {meanFare} from "./components/budget.mjs";
const kitCase={people:2,price:1000000,extra:0,porter:0,gear:0,span:3,qty:{"1r":2,"2b":1},reserve:10};
assert.equal(totalCost(kitCase),3628900);
assert.equal(totalCost({...kitCase,span:1,reserve:0}),3099000);
assert.ok(budgetError({...kitCase,qty:{"1r":-1}}));
assert.equal(meanFare({id:1,destination_id:2,days:2},[2,3,4].map(id=>({id,destination_id:2,days:id===4?3:2,tour_url:String(id)})),new Map([["2",{price:100}],["3",{price:200}],["4",{price:500}]])),150);

assert.doesNotMatch(read("components/Trips.tsx","utf8"),/<section key=\{i\}><strong>/);
assert.match(read("components/Explore.tsx","utf8"),/img\.dataset\.retry/);
assert.match(read("components/Shared.tsx","utf8"),/text\.length\+1\+src\.length<=max/);

{
 const screen=read("components/Trips.tsx","utf8");
 assert.match(screen,/\{issue\?<p role="alert">\{issue\}<\/p>:<>\s*<div className="trip" aria-live="polite">Giá dự tính/);
 assert.ok(screen.includes("d.date&&fits(k.id,d.date)&&!k.average"));
 assert.ok(!allows("Tối thứ Sáu trong mùa","2026-12-19"));
 assert.equal(totalCost({...kitCase,price:3200000,qty:{"1r":2},span:2,date:"2026-12-19"}),7260000);
}

import {metrics,metricText} from "./components/metrics.mjs";
for(const pack of JSON.parse(read("catalog.json","utf8")).packages){
 const m=metrics(pack,JSON.parse(read("routeRefs.json","utf8")));
 for(const key of ["km","gain","hours"]){
  assert.ok(Number.isFinite(m[key])&&m[key]>0);
  if(pack[key]!=null)assert.equal(m[key],pack[key]);
  else {assert.ok(m.ref.url.startsWith("https://"));assert.match(metricText({...pack,metrics:m},key,""),/^[≈≥]/)}
 }
}

import {bookPages,turnBy} from "./components/book.mjs";
const fivePhotos=bookPages([{id:"one",extra:["1","2","3","4","5"]}]);
assert.deepEqual(fivePhotos.map(p=>p.src),["1","2","3","4","5"]);
assert.equal(new Set(fivePhotos.map(p=>p.key)).size,5);
assert.equal(bookPages([{id:"one"}]).length,1);
assert.equal(bookPages([]).length,0);
assert.equal(bookPages([{id:"one",pic:"a",extra:["b"],medal:"c"}])[2].medal,true);
assert.deepEqual([turnBy(-80,3),turnBy(100,6),turnBy(43,120),turnBy(3,2)],[1,-1,0,0]);

import {kitStatus,starterKit,shortlist} from "./components/budget.mjs";
{
 const trip={people:2,items:[],pack:5,qty:{"1r":2,"2r":2},price:3200000,span:2,extra:0,porter:0,gear:0,reserve:10};
 assert.equal(totalCost(trip),7920000);
 assert.ok(kitStatus(trip,"Giày trekking").covered);
 assert.ok(!kitStatus({...trip,people:3},"Giày trekking").covered);
 assert.deepEqual(starterKit(trip),{...trip.qty,"3r":2});
 assert.deepEqual(starterKit({...trip,pack:34,qty:{},items:["Giày trekking"]}),{"3r":2});
 assert.deepEqual(starterKit({...trip,qty:starterKit(trip)}),starterKit(trip));
 const easy={difficulty:"Dễ",days:2,departure:"Hà Nội",tags:"Săn mây",metrics:{hours:7.5,gain:965},quote:{price:3200000},destination_id:13};
 assert.equal(shortlist([easy],"Hà Nội",2,4000000,8,"Săn mây").length,1);
 assert.equal(shortlist([easy],"Hà Nội",2,4000000,6,"Săn mây").length,0);
 assert.equal(shortlist([easy],"Hà Nội",2,3500000,8,"Săn mây").length,0);
}

import {timeLines,approach,walkingHours} from "./components/metrics.mjs";
assert.deepEqual(timeLines("Khoảng 01:00 tới Hà Nội."),[["Khoảng 01:00","tới Hà Nội."]]);
assert.deepEqual(timeLines("08:00–08:30 đón ở Huế. Khoảng 17:30 về Huế."),[["08:00–08:30","đón ở Huế."],["Khoảng 17:30","về Huế."]]);
assert.equal(timeLines("Về Hà Nội khoảng 23:30.").length,1);
assert.notEqual(approach(4),approach(7));
assert.equal(walkingHours({id:26}),"Chưa công bố");
assert.equal(JSON.parse(read("catalog.json","utf8")).packages.find(p=>p.id===26).difficulty,"Trung bình");

import {cost as worldCost} from "./components/worldCost.mjs";
const internationalTrips = JSON.parse(read("world.json","utf8"));
assert.equal(new Set(internationalTrips.map(x=>x.url)).size,internationalTrips.length);
for(const trip of internationalTrips){
  assert.ok(trip.days>0 && trip.price>0 && trip.url.startsWith("https://"));
  const {base,total}=worldCost(trip,100,2,[1000,500],10);
  assert.equal(base,Math.round(trip.price*(100+trip.tax)));
  assert.equal(total,Math.round((base+1500)*2.2));
}

for (const t of internationalTrips){
 const {matchesQuery:matchWorld}=await import("./components/search.mjs");
 const destination={id:0,name:t.name,region:t.country,area:t.region};
 assert.ok(matchWorld(t.alias||t.name,destination,{...t,tags:t.alias}));
 assert.ok(matchWorld(t.country,destination,t));
 assert.ok(!matchWorld("Việt Nam",destination,t));
}

{
 const {matchesQuery,routeOffers}=await import("./components/search.mjs")
 const filtered=internationalTrips.filter(t=>matchesQuery("EBC 15 ngày",{id:0,name:t.name,region:t.country,area:t.region},{...t,tags:t.alias}))
 const offers=routeOffers(filtered,"Everest Base Camp Trek")
 assert.equal(offers.length,2)
 assert.ok(offers.every(t=>t.days===15))
}

{
 const {estimateIssue,cost}=await import("./components/worldCost.mjs")
 for(const n of ["","0","-1","2.5"])assert.ok(estimateIssue(n,"10",[]))
 assert.ok(estimateIssue("2","-1",[]))
 assert.ok(estimateIssue("2","10",["-100"]))
 assert.equal(estimateIssue("2","7.5",["","0"]),"")
 const t=internationalTrips.find(x=>x.min===2&&x.max===3)
 const result=cost(t,6105263/t.price,2,[],7.5)
 assert.equal(result.buffer,915789)
 assert.equal(result.total,13126315)
}

{
 const {shareTrip}=await import("./components/shareTrip.mjs")
 const share=(id,date)=>shareTrip(offersForSearch.find(p=>p.id===id),routesTT.find(r=>r.id===id),date)
 assert.match(share(4,"2027-01-01"),/Mỏ Chì.*\n.*01\/01\/2027\n.*04\/01\/2027/)
 assert.doesNotMatch(share(4,"2027-01-01"),/Ngoài lịch/)
 assert.match(share(7,"2027-01-02"),/Nậm Nghiệp[\s\S]*Ngoài lịch.*phụ phí/)
 assert.match(share(7,""),/Chưa chọn ngày/)
}

{
 const {passportPlaces}=await import("./components/book.mjs")
 const lookup=passportPlaces(summits,internationalTrips)
 for(const t of internationalTrips){
  assert.equal(lookup(t.name.replace(/ Trek$/,"")).country,t.country)
  if(t.alias)assert.equal(lookup(t.alias).key,lookup(t.name).key)
 }
 assert.equal(lookup("  everest  base camp ").key,lookup("EBC").key)
 assert.equal(lookup("fansipan").h,lookup("Fansipan").h)
 for(const [alias,name] of [["Phan Xi Păng","Fansipan"],["Bạch Mộc Lương Tử","Ky Quan San"],["Ta Chi Nhu","Tà Chì Nhù"],["Thien Cam Son","Núi Cấm"]]){
  assert.deepEqual(lookup(alias),lookup(name))
  assert.equal(lookup(alias).country,"Việt Nam")
 }
 assert.equal(lookup().country,"")
 assert.equal(lookup("Everest").country,"")
}

{
 const {crewMonths}=await import("./components/crewMonths.mjs")
 const days=choices("Tối thứ Sáu trong mùa","2026-12-14")
 const selected=days[0].slice(0,7)
 const remaining=days.filter(d=>!d.startsWith(selected))
 assert.deepEqual(crewMonths(remaining,selected),crewMonths(days,""))
 assert.deepEqual(crewMonths([],selected),[selected])
 assert.deepEqual(crewMonths([],""),[])
 assert.ok(!crewMonths(remaining,"").includes(selected))
}

{
 const {overseasAreas,overseasMatch}=await import("./components/search.mjs")
 const areas=overseasAreas(internationalTrips,"Nepal")
 assert.ok(areas.includes("Kathmandu")&&!areas.includes("Kashmir"))
 for(const t of internationalTrips){
  assert.equal(overseasMatch(t,"Nepal","",true),t.country==="Nepal")
  assert.equal(overseasMatch(t,"Nepal","Kathmandu",true),t.country==="Nepal"&&t.region==="Kathmandu")
  assert.equal(overseasMatch(t,"","",true),false)
  assert.equal(overseasMatch(t,"","",false),true)
 }
}

{
  const {durationForPage}=await import("./components/search.mjs");
  assert.equal(durationForPage("15",1),"15");
  for(const page of [2,3]){
    assert.equal(durationForPage("15",page),"");
    for(const days of ["","1","2","3","4"]) assert.equal(durationForPage(days,page),days);
  }
}

for(const prefix of ["leo","núi","đỉnh","leo núi"]){
 assert.deepEqual(searchIds(prefix+" Bạch Mộc Lương Tử"),searchIds("Ky Quan San"));
 assert.deepEqual(searchIds(prefix+" Phan Xi Păng"),searchIds("Fansipan"));
}
assert.deepEqual(searchIds("leo"),[]);

{
 const fares=JSON.parse(read("prices.json","utf8"));
 for(const p of offersForSearch.filter(p=>p.destination_id===1)){
  const quote=fares.find(o=>o.url===p.tour_url);
  assert.equal(comparisonFare({...p,quote},3,String),(p.price_basis==="Giá từ"?"Từ ":"")+String(quote.price*3));
 }
}

{
 const {fareBasis}=await import("./components/selection.mjs");
 const fan=offersForSearch.find(p=>p.id===17);
 assert.equal(fareBasis(fan),"Tính theo giá khởi điểm");
 assert.equal(fareBasis(offersForSearch.find(p=>p.id===25)),"");
 assert.equal(fareBasis({...fan,average:true}),"Ước tính theo giá trung bình");
}

{
 const {shareTrip}=await import("./components/shareTrip.mjs");
 const prices=JSON.parse(read("prices.json","utf8"));
 for(const [id,code] of [[17,"FSPVN000"],[21,"FSPVN002"]]){
  const p=offersForSearch.find(o=>o.id===id);
  const quote=prices.find(o=>o.url===p.tour_url);
  for(const date of ["","2027-01-01"]) assert.ok(shareTrip({...p,quote},null,date).split("\n")[0].includes(code));
 }
}

{
 const {crewFields}=await import("./components/crewFields.mjs");
 const {peak_name,tour_url}=offersForSearch[0];
 assert.deepEqual(crewFields(tour_url),{bio:"",invite:"",resource:tour_url});
 assert.deepEqual(crewFields(peak_name+"\n"+tour_url),{bio:peak_name,invite:"",resource:tour_url});
 assert.equal(crewFields(peak_name+" "+tour_url).bio,peak_name+" "+tour_url);
 assert.equal(crewFields(undefined).resource,"");
}

{
 const {crewBody,crewFields}=await import("./components/crewFields.mjs");
 const {peak_name,operator,tour_url}=offersForSearch[0];
 for(const bio of ["",operator])for(const invite of ["",peak_name,peak_name+"\n"+operator])for(const resource of ["",tour_url]){
  assert.deepEqual(crewFields(crewBody(bio,invite,resource)),{bio,invite,resource});
 }
}

{
 const findTrips=q=>internationalTrips.filter(t=>matchesQuery(q,{id:0,name:t.name,region:t.country,area:t.region},{...t,tags:t.alias+" quốc tế"}));
 for(const alias of ["ABC","EBC","ACT"]){
  const expected=internationalTrips.filter(t=>t.alias===alias);
  assert.ok(expected.length);
  for(const suffix of ["Trek","Trekking","Tour"])assert.deepEqual(findTrips("#"+alias+suffix),expected);
  for(const t of expected)assert.deepEqual(findTrips("#"+alias+"Trek"+t.days+"N"),expected.filter(x=>x.days===t.days));
 }
 assert.deepEqual(findTrips("#EBCTrek India"),[]);
}
