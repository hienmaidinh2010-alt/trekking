from fastapi.testclient import TestClient
from unittest.mock import patch
from api.index import app
from pipeline import collect
import os
c=TestClient(app)
assert len(c.get('/trails').json())==10
assert c.get('/weather/11').status_code==404
with patch('api.index.weather',return_value={'temperature_2m':20}),patch.dict(os.environ,PRICE_FEEDS=''):
    assert c.get('/weather/1').json()['temperature_2m']==20
    assert len(collect()['payload']['weather'])==10
print('API and dry run OK')
