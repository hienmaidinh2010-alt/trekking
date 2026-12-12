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

def uptrail(source,day):
    match = re.search(r'id="uptrailSharedBookingData"[^>]*>(.*?)</script>',source,re.S)
    if not match:
        raise ValueError("Missing prices")
    data=json.loads(match[1])
    result=[]
    for slug,trail in SLUGS.items():
        row=data[slug]
        days=row["durationDays"]
        if row['id']!=slug or type(days) is not int or not 1<=days<=15:
            raise ValueError("Unexpected tour")
        route={"ta-chi-nhu-tram-tau":" · Trạm Tấu","ta-chi-nhu-nam-nghiep":" · Nậm Nghiệp"}.get(slug,"")
        dest="ta-chi-nhu" if slug=="ta-chi-nhu-tram-tau" else slug
        url="https://uptrail.vn/tour/"+dest+"/"
        if url not in source:
            raise ValueError("Unverified source link")
        result.append(offer(trail,f"UpTrail · {days} ngày{route} · giá gốc",row["basePrice"],url,day))
    return result

def fansipan(source,day):
    text=html.unescape(re.sub('<[^>]*>',' ',source))
    parts=re.split(r'\b(FSPVN\d{3})\b',text)
    result=[]
    for code,label in [('FSPVN000','Ghép 2N1Đ'),('FSPVN002','2N1Đ')]:
        part=parts[parts.index(code)+1]
        prices=re.findall(r'([0-9]{1,3}(?:,[0-9]{3})+)\s*[đ₫]',part)
        if not prices or not re.search(r'2\s*ngày\s*1\s*đêm',part,re.I):
            raise ValueError("Unexpected package")
        result.append(offer(1,f"Fansipan Vietnam · {label} · {code}",int(prices[0].replace(',','')),FAN,day))
    return result

def collect_prices(day):
    rows=[]
    for url,parse in [(UP,uptrail),(FAN,fansipan)]:
        try:
            rows.extend(parse(fetch(url),day))
        except (httpx.HTTPError,ValueError,KeyError,IndexError,TypeError) as error:
            print(f"::warning::Skipped {urlsplit(url).hostname} ({type(error).__name__})")
    return rows
