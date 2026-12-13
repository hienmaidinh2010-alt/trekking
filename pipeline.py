from providers import collect_prices
from api.index import routes,forecast
from datetime import datetime,timedelta,timezone
import os,httpx,re,json
from pathlib import Path
def collect():
    day=datetime.now(timezone(timedelta(hours=7))).date().isoformat()
    report={'weather':{},'offers':collect_prices(day)}
    catalog=json.loads(Path('catalog.json').read_text())
    report['catalog']=catalog
    report['trails']=routes
    previous=json.loads(Path('data/latest.json').read_text())['payload']
    last={a['url']:a for a in json.loads(Path('prices.json').read_text())}
    for a in previous['offers']+report['offers']:
        if a['url'] in last and a['day']>=last[a['url']]['day']:last[a['url']]=a
    report['offers']=list(last.values())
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
            assert type(p['trail']) is int and 1<=p['trail']<=len(routes) and type(p['price']) is int and 0<p['price']<10**9
            assert re.fullmatch(r'https://[^\s]+',p['url']) and 0<len(p['tour'])<=160 and isinstance(p['tour'],str)
            report['offers'].append({**{k:p[k] for k in ('trail','price','tour','url')},'day':day})
    for i in errors:
        print("::warning::No new weather for",i)
        if str(i) in previous['weather']: report['weather'][str(i)]=previous['weather'][str(i)]
    if not all(str(i) in report['weather'] for i in range(1,11)):raise RuntimeError('Missing weather')
    return dict(day=day,payload=report)
if __name__=='__main__':
    row=collect()
    import json
    with open("snapshot.json","w") as f:json.dump(row,f,ensure_ascii=False,separators=(',',':'))
