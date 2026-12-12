from api.index import routes,forecast
from datetime import datetime,timedelta,timezone
import os,httpx,re
def collect():
    day=datetime.now(timezone(timedelta(hours=7))).date().isoformat()
    report={'weather':{},'offers':[]}
    errors=[]
    for t in routes:
        try:report['weather'][str(t['id'])]=forecast(t['id'])
        except Exception:errors.append(t['id'])
    # Operator-approved JSON feeds only
    for url in os.getenv('PRICE_FEEDS','').split():
        assert url.startswith('https://')
        r=httpx.get(url,timeout=20)
        r.raise_for_status()
        for p in r.json():
            assert type(p['trail']) is int and 1<=p['trail']<=10 and type(p['price']) is int and 0<p['price']<10**9
            assert re.fullmatch(r'https://[^\s]+',p['url']) and 0<len(p['tour'])<=160 and isinstance(p['tour'],str)
            report['offers'].append({**{k:p[k] for k in ('trail','price','tour','url')},'day':day})
    if errors:raise RuntimeError('Weather missing for '+str(errors))
    return dict(day=day,payload=report)
if __name__=='__main__':
    row=collect()
    import json
    with open("snapshot.json","w") as f:json.dump(row,f,ensure_ascii=False)
    if not os.getenv("SUPABASE_URL") and not os.getenv("SUPABASE_SERVICE_ROLE_KEY"):
        print("Archive only: Supabase not configured")
        raise SystemExit(0)
    key=os.environ['SUPABASE_SERVICE_ROLE_KEY']
    httpx.post(os.environ['SUPABASE_URL']+'/rest/v1/snapshots',json=row,headers={'apikey':key,'Authorization':'Bearer '+key,'Prefer':'resolution=merge-duplicates'},timeout=20).raise_for_status()
