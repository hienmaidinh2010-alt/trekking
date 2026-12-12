from pathlib import Path
import json,os,httpx
from fastapi import FastAPI,HTTPException
from fastapi.middleware.cors import CORSMiddleware
from functools import lru_cache
from time import time
root=Path(__file__).resolve().parent
routes=json.loads((root/'trails.json').read_text())
app=FastAPI()
app.add_middleware(CORSMiddleware,allow_origins=[os.getenv('FRONTEND_ORIGIN','https://hienmaidinh2010-alt.github.io'),'http://localhost:3000'],allow_methods=['GET'])
@app.get('/trails')
def trails():
    return routes
@lru_cache(maxsize=32)
def weather(x,y,bucket):
    r=httpx.get('https://api.open-meteo.com/v1/forecast',params=dict(latitude=x,longitude=y,current='temperature_2m,wind_speed_10m,relative_humidity_2m,weather_code,is_day',daily='weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max',forecast_days=7,timezone='Asia/Ho_Chi_Minh'),timeout=15)
    r.raise_for_status()
    data=r.json()
    return {**data['current'],'daily':data['daily']}
@app.get('/weather/{trail}')
def forecast(trail:int):
    if not 1<=trail<=len(routes):raise HTTPException(404)
    t=routes[trail-1]
    try:return weather(t['x'],t['y'],int(time()//900))
    except (httpx.HTTPError,ValueError,KeyError):raise HTTPException(503,'Weather unavailable')

@app.get("/", include_in_schema=False)
def welcome():
    from fastapi.responses import RedirectResponse
    return RedirectResponse("/docs")
