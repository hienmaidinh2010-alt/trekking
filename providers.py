"""Non-commercial price observations. No customer data or booking requests."""
from urllib.robotparser import RobotFileParser
from urllib.parse import urlsplit
import json,re,html
import httpx

AGENT = "TrekTales/1.0 (+https://github.com/hienmaidinh2010-alt/trekking)"
UP = "https://uptrail.vn/tours/"
FAN = "https://www.fansipanvietnam.com/tour-fansipan/"
SLUGS = {"pusilung":2,"pu-ta-leng":3,"ky-quan-san":4,"khang-su-van":5,
         "ta-lien-son":6,"ta-chi-nhu-tram-tau":7,"ta-chi-nhu-nam-nghiep":7,
         "po-ma-lung":8,"nhiu-co-san":9,"chung-nhia-vu":10}

def fetch(url):
    with httpx.Client(timeout=25,headers={"User-Agent":AGENT}) as c:
        robots = "https://" + urlsplit(url).netloc + "/robots.txt"
        rules = c.get(robots)
        rules.raise_for_status()
        policy = RobotFileParser()
        policy.parse(rules.text.splitlines())
        if not policy.can_fetch(AGENT,url):
            raise ValueError("Robots policy disallows collection")
        page = c.get(url)
        page.raise_for_status()
        return page.text

def offer(trail,tour,price,url,day):
    if type(price) is not int or not 100000<=price<=100000000:
        raise ValueError("Invalid VND price")
    return dict(trail=trail,tour=tour,price=price,url=url,day=day)

from pathlib import Path
BASE=json.loads(Path(__file__).with_name('prices.json').read_text())

def uptrail(source,day):
    match=re.search(r'id="uptrailSharedBookingData"[^>]*>(.*?)</script>',source,re.S)
    if not match: raise ValueError("Missing prices")
    data=json.loads(match[1])
    result=[]
    for item in BASE:
        url=item["url"]
        if not url.startswith("https://uptrail.vn/tour/") or url not in source: continue
        slug=url.split("/")[-2]
        if slug=="ta-chi-nhu" and "ta-chi-nhu-tram-tau" in data: slug+="-"+"tram-tau"
        row=data.get(slug,{})
        if row.get("id")!=slug or f"{row.get('durationDays')} ngày" not in item["tour"]: continue
        result.append(offer(item["trail"],item["tour"],row["basePrice"],url,day))
    return result

def fansipan(source,day):
    text=html.unescape(re.sub('<[^>]*>',' ',source))
    parts=re.split(r'\b(FSPVN\d{3})\b',text)
    if len(parts)<3: raise ValueError("Missing prices")
    result=[]
    for item in BASE:
        code=item["tour"][-8:]
        if not code.startswith("FSPVN") or code not in parts: continue
        part=parts[parts.index(code)+1]
        price=re.search(r'([0-9]{1,3}(?:,[0-9]{3})+)\s*[đ₫]',part)
        if price: result.append(offer(1,item["tour"],int(price[1].replace(',','')),item["url"],day))
    return result

def mam(source):
    text=" ".join(html.unescape(re.sub('<[^>]*>',' ',source)).split())
    m=re.search(r'Giá tour trọn gói\s*:?\s*(\d{1,3}(?:\.\d{3})+)\s*(?:VNĐ|đ|₫)',text,re.I)
    if not m: raise ValueError("Unrecognized package")
    return int(m[1].replace('.',''))

def collect_prices(day):
    rows=[]
    for url,parse in [(UP,uptrail),(FAN,fansipan)]:
        try: rows.extend(parse(fetch(url),day))
        except (httpx.HTTPError,ValueError,KeyError,IndexError,TypeError):
            print("::warning::Skipped "+url)
    for item in BASE:
        if item["url"].startswith("https://mamtravel.vn/tour/"):
            try:
                rows.append(offer(item["trail"],item["tour"],mam(fetch(item["url"])),item["url"],day))
            except (httpx.HTTPError,ValueError):
                print("::warning::Skipped "+item["url"])
    return rows
