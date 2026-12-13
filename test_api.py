from fastapi.testclient import TestClient
from unittest.mock import patch
from api.index import app
from pipeline import collect
import os
c=TestClient(app)
assert len(c.get('/trails').json())==23
assert c.get('/weather/24').status_code==404
with patch('pipeline.collect_prices',return_value=[]),patch('api.index.weather',return_value={'temperature_2m':20}),patch.dict(os.environ,PRICE_FEEDS=''):
    assert c.get('/weather/1').json()['temperature_2m']==20
    assert len(collect()['payload']['weather'])==23
print('API and dry run OK')
from pathlib import Path
assert Path('api/trails.json').read_bytes()==Path('trails.json').read_bytes()
assert c.get('/trails', headers={'Origin':'https://hienmaidinh2010-alt.github.io'}).headers['access-control-allow-origin']=='https://hienmaidinh2010-alt.github.io'
assert 'access-control-allow-origin' not in c.get('/trails',headers={'Origin':'https://example.org'}).headers
from providers import fansipan,uptrail
for parser in [fansipan,uptrail]:
    try: parser("no published prices","2026-12-12")
    except ValueError: pass
    else: raise AssertionError("missing source should fail")

from providers import mam, BASE
assert mam("Giá tour trọn gói <b>3.300.000 VNĐ</b>")==3300000
assert len({a['url'] for a in BASE})==34
assert set(a['trail'] for a in BASE)==set(range(1,17))|{18,20,21}
assert fansipan('FSPVN003 Giá từ: 1,760,000đ','2026-12-12')[0]['price']==1760000

from providers import rate
import json
catalog=json.loads(Path("catalog.json").read_text())
assert len(catalog["packages"])==len(BASE)
assert {p["tour_url"]:p["destination_id"] for p in catalog["packages"]}=={p["url"]:p["trail"] for p in BASE}
assert rate("Ghép Lẻ <b>4.000.000 VNĐ</b>", "antamtour.vn")==4000000
try: rate("Ghép Lẻ 4.000.000 VNĐ Ghép Lẻ 3.000.000 VNĐ", "antamtour.vn")
except ValueError: pass
else: raise AssertionError("ambiguous price")
