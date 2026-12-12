from fastapi.testclient import TestClient
from unittest.mock import patch
from api.index import app
from pipeline import collect
import os
c=TestClient(app)
assert len(c.get('/trails').json())==10
assert c.get('/weather/11').status_code==404
with patch('pipeline.collect_prices',return_value=[]),patch('api.index.weather',return_value={'temperature_2m':20}),patch.dict(os.environ,PRICE_FEEDS=''):
    assert c.get('/weather/1').json()['temperature_2m']==20
    assert len(collect()['payload']['weather'])==10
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
