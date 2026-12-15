#!/usr/bin/env python3
"""Haalt windhonden op die nu vrij zijn voor vaste adoptie bij stichtingen en asielen
in NL en BE, en schrijft windhondjes/data.json + windhondjes/img/*.webp.

Elke bron draait apart: als één site faalt, blijven de honden van die bron uit de
vorige data.json staan, zodat de lijst nooit leeg raakt door een storing.
"""
import datetime, hashlib, io, json, os, re, sys, time
from concurrent.futures import ThreadPoolExecutor
from email.utils import parsedate_to_datetime
import requests
from bs4 import BeautifulSoup
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'windhondjes'))
IMG = os.path.join(ROOT, 'img')
DATA = os.path.join(ROOT, 'data.json')
SEEN = os.path.join(ROOT, 'seen.json')
TERUG = 14  # dagen: wie korter weg was (storing, optie die afketst) telt bij terugkomst niet als nieuw
TODAY = datetime.date.today()
S = requests.Session()
S.headers['User-Agent'] = 'Mozilla/5.0 (windhondjes-overzicht; bartsperling.com)'

def get(u, **kw):
    for i in range(3):
        try:
            r = S.get(u, timeout=45, **kw)
            if r.status_code == 404: return ''
            r.raise_for_status()
            return r.text
        except Exception:
            if i == 2: raise
            time.sleep(2)

def soup(h): return BeautifulSoup(h, 'html.parser')

def og(s, k):
    m = s.select_one(f'meta[property="og:{k}"]')
    return m['content'] if m and m.get('content') else ''

def maintext(s):
    s = BeautifulSoup(str(s), 'html.parser')
    for sel in ['article', 'main', '.entry-content', '#content', '.content', 'body']:
        m = s.select_one(sel)
        if m:
            for t in m.select('script,style,nav,header,footer,form'): t.decompose()
            return m.get_text(' | ', strip=True)
    return ''

LBL = {'geslacht', 'leeftijd', 'locatie', 'ras', 'naam', 'geboortedatum', 'land', 'schofthoogte', 'kleur', 'gewicht'}
def kv(t):
    parts = [p.strip().rstrip(':').strip() for p in t.split('|')]
    d = {}
    for i, p in enumerate(parts[:-1]):
        k = p.lower()
        if k in LBL and k not in d and parts[i + 1].lower().rstrip(':') not in LBL: d[k] = parts[i + 1]
    for p in parts:
        m = re.match(r'^(Naam|Ras|Leeftijd|Geslacht|Locatie|Geboortedatum|Geboren)\s*:\s*(.+)$', p, re.I)
        if m and m.group(1).lower() not in d: d[m.group(1).lower()] = m.group(2)
    return d

def yrs_dob(s):
    m = re.search(r'(\d{1,2})[-/](\d{1,2})[-/](\d{4})', s or '')
    if not m: return None
    try: d = datetime.date(int(m.group(3)), int(m.group(2)), int(m.group(1)))
    except ValueError: return None
    return round((TODAY - d).days / 365.25, 1)

def yrs_txt(s):
    s = (s or '').lower()
    m = re.search(r'(\d+)\s*-\s*(\d+)\s*jaar', s)
    if m: return (int(m.group(1)) + int(m.group(2))) / 2
    m = re.search(r'(\d+)(?:[,.](\d))?\s*(jaar|j\b)', s)
    if m: return float(m.group(1) + '.' + (m.group(2) or '0'))
    m = re.search(r'(\d+)\s*(maand|mnd|m\b)', s)
    if m: return round(int(m.group(1)) / 12, 1)
    return None

def gender(s):
    s = (s or '').lower()
    if re.search(r'teef|vrouw|female|galga', s): return 'f'
    if re.search(r'\breu|mannelijk|\bmale', s): return 'm'
    return ''

def breed(s):
    s = (s or '').lower()
    if 'podenco' in s and 'galgo' not in s: return None
    if 'lurcher' in s: return 'Lurcher'
    if 'greyhound' in s: return 'Greyhound'
    if 'whippet' in s: return 'Whippet'
    if 'deerhound' in s: return 'Windhondkruising'
    if 'kruising' in s: return 'Windhondkruising'
    if 'windhond' in s or 'saluki' in s or 'sloughi' in s: return 'Windhond'
    return 'Galgo'

def desc(t):
    for p in t.split('|'):
        p = p.strip()
        if len(p) > 70 and not re.search(r'cookies|adoptie@|bereikbaar per|Neem gerust contact|helpt .* een nieuwe thuis|verplicht u tot niets', p):
            return p[:230]
    return ''

def firstimg(s, pat=r'uploads|\.jpe?g|\.png|\.webp'):
    for im in s.select('img'):
        for a in ['data-src', 'data-lazy-src', 'src']:
            v = im.get(a) or ''
            if v.startswith('http') and re.search(pat, v) and not re.search(r'logo|icon|favicon|\.svg|sponsor|banner|cropped|flag|Belgium\.png', v, re.I):
                return v
    return ''

def img_of(s): return og(s, 'image') or firstimg(s)

def links(h, pat):
    return list(dict.fromkeys(re.findall(pat, h)))

def content_links(u, base):
    s = soup(get(u)); m = s.select_one('main') or s.select_one('#content') or s.body
    out = []
    for a in (m.select('a[href]') if m else []):
        h = a['href'].split('#')[0]
        if h.startswith(base) and a.find('img') and '/page/' not in h and '/category/' not in h: out.append(h)
    return list(dict.fromkeys(out))

def paged(u, base):
    out = []
    for p in range(1, 15):
        try: l = content_links(u if p == 1 else u + f'page/{p}/', base)
        except Exception: break
        new = [x for x in l if x not in out]
        if not new: break
        out += new
    return out

MISLUKT = set()  # hondpagina's die niet laadden: die honden blijven uit de vorige lijst staan
def pmap(f, items):
    def safe(x):
        try: return f(x)
        except Exception as e:
            if not isinstance(x, dict): MISLUKT.add(x if isinstance(x, str) else x[0])
            print('  overgeslagen:', x if isinstance(x, str) else x['u'] if isinstance(x, dict) else x[0], '-', type(e).__name__); return None
    with ThreadPoolExecutor(6) as ex: return list(ex.map(safe, items))

def dog(**k):
    d = dict(n='', g='', a=None, b='Galgo', where='', place='', st='', o='', u='', img='', x='')
    d.update(k); return d

# ---------------- bronnen ----------------

def ginn():
    urls = []
    for p in range(1, 12):
        h = get('https://greyhoundsinnood.nl/onze-honden/' + (f'page/{p}/' if p > 1 else ''))
        f = [u for u in links(h, r'https://greyhoundsinnood\.nl/onze-honden/[a-z0-9\-]+/') if not re.search(r'/(feed|page|scooby-honden)/$', u)]
        new = [u for u in f if u not in urls]
        if not new: break
        urls += new
    def one(u):
        s = soup(get(u)); t = maintext(s); d = kv(t)
        if re.search(r'\|\s*(Gereserveerd|In optie|Optie|Geadopteerd)\s*\|', t[:700]): return None
        b = breed(d.get('ras'))
        if b is None: return None
        loc = d.get('locatie', '')
        where = 'Spanje' if re.search(r'spanje|scooby|baas|fbm|benjamin', loc, re.I) else 'Ierland' if re.search(r'ierland|paws', loc, re.I) else 'NL'
        n = og(s, 'title').split(' | ')[0].strip()
        st = 'Via eigenaar' if 'ter-bemiddeling' in u else ''
        n = re.sub(r'^Ter bemiddeling:?\s*', '', n, flags=re.I)
        return dog(n=n, g=gender(d.get('geslacht')), a=yrs_txt(d.get('leeftijd')), b=b, where=where, place=loc,
                   st=st, o='Greyhounds in Nood Nederland', u=u, img=img_of(s), x=desc(t))
    return pmap(one, urls)

def ghr():
    urls = links(get('https://www.greyhoundsrescue.nl/adoptie-hondjes/'), r'https://www\.greyhoundsrescue\.nl/adoptie-hondjes/[a-z0-9\-]+/')
    def one(u):
        h = get(u); s = soup(h); t = maintext(s); d = kv(t)
        if re.search(r'\|\s*(Gereserveerd|Geadopteerd|In optie|Optie)', t[:250]): return None
        b = breed(d.get('ras'))
        if b is None: return None
        h1 = s.select_one('h1'); n = re.sub(r'^\d+\s*', '', h1.get_text(strip=True) if h1 else '')
        land = d.get('land', '')
        where = 'NL' if re.search(r'nederland', land, re.I) or re.search(r'pleeg', t[:250], re.I) else 'Spanje'
        img = ''
        for im in s.select('img'):
            v = im.get('data-src') or im.get('data-lazy-src') or im.get('src') or ''
            if 'aniday.io' in v or ('uploads' in v and not v.endswith('.svg')): img = v; break
        x = t.split('Omschrijving van', 1)[1].split('|', 1)[-1] if 'Omschrijving van' in t else t
        return dog(n=n, g=gender(d.get('geslacht')), a=yrs_dob(d.get('geboortedatum')) or yrs_txt(d.get('leeftijd')), b=b,
                   where=where, place='pleeggezin NL' if where == 'NL' else land, o='Greyhounds Rescue Holland', u=u, img=img, x=desc(x))
    return pmap(one, urls)

def dgl():
    base = 'https://www.dutchgalgolovers.nl/'
    nl = content_links(base + 'honden-in-nederland/', base)
    soon = content_links(base + 'honden-ter-adoptie/honden-binnenkort-in-nederland/', base)
    es = content_links(base + 'honden-ter-adoptie/honden-in-spanje/', base)
    urls = [u for u in dict.fromkeys(nl + soon + es) if not re.search(r'geadopteerd|gereserveerd', u)]
    def one(u):
        s = soup(get(u)); t = maintext(s); d = kv(t)
        if re.search(r'IS (ELDERS )?GERESERVEERD|is (Elders )?Gereserveerd\.?\s*\||is geadopteerd\.?\s*\|', t[:800], re.I): return None
        b = breed(d.get('ras', 'galgo'))
        if b is None: return None
        title = og(s, 'title').split(' - ')[0]
        n = d.get('naam') or re.split(r'\s+(is|komt)\s', re.sub(r'\s*\(.*?\)', '', title))[0]
        loc = d.get('locatie', '')
        where = 'NL' if re.search(r'nederland', loc, re.I) or u in nl else 'Spanje'
        place = 'binnenkort naar NL' if (u in soon and where != 'NL') else ('pleeggezin NL' if where == 'NL' else loc)
        a = yrs_txt(d.get('leeftijd')) or yrs_dob(d.get('leeftijd') or d.get('geboren'))
        return dog(n=n, g=gender(d.get('geslacht')), a=a, b=b, where=where, place=place, o='Dutch Galgo Lovers', u=u, img=img_of(s), x=desc(t))
    return pmap(one, urls)

def hobo():
    urls = paged('https://hobodogs.nl/category/ter-adoptie/galgos/', 'https://hobodogs.nl/')
    here = set(paged('https://hobodogs.nl/category/ter-adoptie/in-nl-of-be/', 'https://hobodogs.nl/'))
    def one(u):
        s = soup(get(u)); t = maintext(s); d = kv(t)
        if re.search(r'\|\s*(Gereserveerd|Geadopteerd)\s*\|', t[:500]): return None
        img = og(s, 'image')
        if not img:
            for im in s.select('img'):
                v = im.get('data-src') or im.get('src') or ''
                if 'uploads' in v and not re.search(r'logo|icon|\.svg', v): img = v; break
        where = 'NL' if u in here else 'Spanje'
        return dog(n=d.get('naam') or og(s, 'title').split(' - ')[0], g=gender(d.get('geslacht')), a=yrs_dob(d.get('geboortedatum')),
                   b=breed(d.get('ras')) or 'Galgo', where=where, place='pleeggezin NL/BE' if where == 'NL' else 'Spanje',
                   o='Stichting Hobodogs', u=u, img=img, x=desc(t))
    return pmap(one, urls)

def ginb():
    urls = ['https://www.greyhoundsinnood.be' + x for x in links(get('https://www.greyhoundsinnood.be/nl/ter-adoptie/adoptie'), r'/nl/dog/[a-z0-9\-]+')]
    def one(u):
        s = soup(get(u)); t = maintext(s); d = kv(t)
        if re.search(r'gereserveerd|in optie|geadopteerd', t, re.I): return None
        b = breed(d.get('ras'))
        if b is None: return None
        img = ''
        for im in s.select('img'):
            v = im.get('src') or ''
            if re.search(r'\.(jpe?g|png|webp)', v) and not re.search(r'logo|icon', v): img = v; break
        if img.startswith('/'): img = 'https://www.greyhoundsinnood.be' + img
        loc = re.sub(r'\s+', ' ', d.get('locatie', ''))
        return dog(n=re.sub(r'\s*\d{4}$', '', d.get('naam') or og(s, 'title')), g=gender(d.get('geslacht')), a=yrs_txt(d.get('leeftijd')),
                   b=b, where='Spanje' if 'spanje' in loc.lower() else 'BE', place=loc, o='Greyhounds in Nood Belgium', u=u, img=img, x=desc(t))
    return pmap(one, urls)

def gsb():
    urls = links(get('https://www.galgosavebelgium.be/nl/adoptie/ter-adoptie'), r'https://www\.galgosavebelgium\.be/nl/adoptie/ter-adoptie/[^"\'\s<>]+')
    def one(u):
        s = soup(get(u)); t = maintext(s); d = kv(t)
        if re.search(r'\((Gereserveerd|In optie|Geadopteerd)[^)]*\)', t[:500]): return None
        b = breed(d.get('ras'))
        if b is None: return None
        im = [i.get('src') for i in s.select('img') if 'uploads/aanbod' in (i.get('src') or '')]
        n = re.sub(r'-[0-9a-f]{12,}$', '', u.rstrip('/').split('/')[-1]).replace('-', ' ').title().replace(' Nog Alles', '')
        x = desc(t); loc = d.get('locatie', '')
        where = 'BE' if re.search(r'belgi|pleeg|opvang', loc, re.I) or re.search(r'opvang in Belgi|in België', x) else 'Spanje'
        return dog(n=n, g=gender(d.get('geslacht')), a=yrs_dob(d.get('geboortedatum')), b=b, where=where,
                   place='opvang België' if where == 'BE' else loc, o='Galgo Save Belgium', u=u, img=im[0] if im else '', x=x)
    return pmap(one, urls)

def gae():
    urls = []
    for p in range(1, 10):
        h = get('https://galgoaid.eu/adopties/' + (f'page/{p}/' if p > 1 else ''))
        new = [u for u in links(h, r'https://galgoaid\.eu/adoptie/[a-z0-9\-]+/') if u not in urls and 'rechtstreekse-adoptie' not in u]
        if not new: break
        urls += new
    def one(u):
        h = get(u); s = soup(h); t = maintext(s)
        if re.search(r'\|\s*(Geadopteerd|Gereserveerd|In optie)', t[:250]): return None
        h1 = s.select_one('h1'); nm = h1.get_text(strip=True) if h1 else ''
        where = 'Spanje' if 'spanje' in nm.lower() else 'BE'
        im = re.findall(r'https://galgoaid\.eu/wp-content/uploads/20(?:2[4-9]|[3-9]\d)/[^"\') ]+\.(?:jpe?g|png|webp)', h)
        return dog(n=re.sub(r'^Ter adoptie in Spanje:\s*', '', nm), g=gender(t[:300]), a=yrs_txt(t[:300]), b=breed(t[:300]) or 'Galgo',
                   where=where, place='opvanggezin België' if where == 'BE' else 'asiel in Spanje', o='Galgo Aid Europe', u=u,
                   img=im[0] if im else '', x=desc(t))
    return pmap(one, urls)

def adopteer():
    subs = ['169', '163', '35', '34', '201', '146', '74', '58']  # galgo, greyhound, whippet, windhond, deerhound, it. windhondje, saluki, sloughi
    data = [('action', 'adam_refresh_animal_overview'), ('paged', '1'), ('seed', '1'), ('animal_types[]', '17')]
    data += [('animal_types_sub[]', x) for x in subs]
    data += [(k, 'all') for k in ['dog_compatible', 'cat_compatible', 'child_small_compatible', 'child_large_compatible', 'home_alone_compatible', 'car_compatible', 'animal_castrated']]
    data += [('action_by_button', 'no'), ('is_lost_found', 'no')]
    cards = []
    for p in range(1, 15):
        data[1] = ('paged', str(p))
        j = S.post('https://adopteer.be/wp-admin/admin-ajax.php', data=data, timeout=30).json()
        s = soup(j.get('html', ''))
        new = 0
        for c in s.select('.colAnimals'):
            a = c.select_one('a')
            if a and a['href'] not in [x[0] for x in cards]:
                m = re.search(r'url\(([^)]+)\)', (c.select_one('.img') or {}).get('style', '') or '')
                cards.append((a['href'], m.group(1) if m else '')); new += 1
        if not new or p >= int(j.get('numb_pages') or 1): break
    def one(c):
        u, img = c
        s = soup(get(u)); t = maintext(s); parts = [p.strip() for p in t.split('|')]
        if re.search(r'Terug naar overzicht \| (Gereserveerd|Geadopteerd)', t): return None
        i = parts.index('Contact') if 'Contact' in parts else -1
        org = parts[i + 1] if i >= 0 else 'via adopteer.be'
        if org.startswith('ACE'): org = 'ACE / SHIN'
        j = parts.index('Algemeen') if 'Algemeen' in parts else 0
        it = ' | '.join(parts[j + 1:j + 8])
        if 'podenco' in it.lower() and 'galgo' not in it.lower(): return None
        where = 'Buitenland' if re.search(r'buitenland', it, re.I) else 'NL' if re.search(r'nederland', it, re.I) else 'BE'
        return dog(n=og(s, 'title').split(' | ')[0], g=gender(it), a=yrs_txt(it.replace(' oud', '')),
                   b='Windhondkruising' if 'Kruising' in it else breed(it) or 'Galgo', where=where,
                   place='nog in het buitenland' if where == 'Buitenland' else '', o=org, u=u, img=img, x=desc(' | '.join(parts[j:])))
    return pmap(one, cards)

def nvaw():
    """Losse windhonden in gewone asielen, verzameld door de NVAW. Per hond een bronlink naar het asiel."""
    h = get('https://nvaw.nl/asielhonden/'); s = soup(h)
    for t in s.select('script,style,nav,header,footer'): t.decompose()
    txt = s.get_text(' | ', strip=True)
    imgs = [a['href'] for a in s.select('a[href]') if re.search(r'nvaw\.nl/wp-content/uploads/.+\.(jpe?g|png)$', a['href'], re.I) and 'dog-chasing' not in a['href']]
    chunks = txt.split('Bronvermelding:')
    out = []
    for k, ch in enumerate(chunks[:-1]):
        m = re.findall(r'\|\s*([A-Z][^|.]{1,40}?)\.\s*Ter (adoptie|bemiddeling) sinds', ch)
        src = re.match(r'\s*\|\s*(https?://\S+?)\s*\|', chunks[k + 1])
        if not m or not src: continue
        name = m[-1][0].split('/')[-1].strip()
        body = ch.split('sinds', 1)[-1]
        out.append(dog(n=name, g=gender(body[:600]), a=yrs_txt(body[:400]), b=breed(body[:600]) or 'Windhond', where='NL',
                       place='asiel in Nederland', st='Via eigenaar' if m[-1][1] == 'bemiddeling' else '',
                       o='via NVAW', u=src.group(1), img=imgs[k] if k < len(imgs) else '', x=desc(body)))
    return out

SOURCES = [('Greyhounds in Nood Nederland', ginn), ('Greyhounds Rescue Holland', ghr), ('Dutch Galgo Lovers', dgl),
           ('Stichting Hobodogs', hobo), ('Greyhounds in Nood Belgium', ginb), ('Galgo Save Belgium', gsb),
           ('Galgo Aid Europe', gae), ('adopteer.be', adopteer), ('NVAW', nvaw)]

# ---------------- foto's ----------------

def fetch_img(d):
    if not d.get('img'): return None
    name = hashlib.md5(d['img'].encode()).hexdigest()[:14] + '.webp'
    p = os.path.join(IMG, name)
    if not os.path.exists(p):
        try:
            r = S.get(d['img'], timeout=40); r.raise_for_status()
            im = Image.open(io.BytesIO(r.content)).convert('RGB')
            w = 420; im = im.resize((w, max(1, round(im.height * w / im.width))))
            im.save(p, 'WEBP', quality=68)
        except Exception as e:
            print('  foto mislukt', d['n'], e); return None
    return 'img/' + name

# ---------------- sinds wanneer ----------------

def posted(d):
    """Datum waarop de stichting deze hond online zette (YYYY-MM-DD), of None als dat niet te achterhalen is."""
    u = d['u']
    if 'galgosavebelgium.be' in u:          # de slug eindigt op een PHP-uniqid: eerste 8 hextekens = aanmaaktijd
        m = re.search(r'-([0-9a-f]{13})$', u)
        return ok_date(datetime.datetime.fromtimestamp(int(m.group(1)[:8], 16), datetime.timezone.utc).date().isoformat()) if m else None
    if 'greyhoundsinnood.be' in u:          # geen datum op de site: uploaddatum van de foto
        m = re.search(r'/(20\d\d-\d\d)/', d['img'])
        if not m: return None
        lm = S.head(d['img'], timeout=30).headers.get('last-modified')
        day = parsedate_to_datetime(lm).date().isoformat() if lm else ''
        return ok_date(day if day.startswith(m.group(1)) else m.group(1) + '-01')
    h = get(u)
    m = re.search(r'article:published_time"[^>]*content="(\d{4}-\d\d-\d\d)', h) or re.search(r'"datePublished":"(\d{4}-\d\d-\d\d)', h)
    if m: return ok_date(m.group(1))
    m = re.search(r'https?:(?:\\?/){2}[^"\'\s<>]+?wp-json/wp/v2/(?!pages/|users/|media/|categories/|tags/)[a-z_\-]+/\d+', h)
    if m: return ok_date(json.loads(get(m.group(0) + '?_fields=date_gmt') or '{}').get('date_gmt', '')[:10])
    return None

def ok_date(x): return x if x and '2015' < x <= TODAY.isoformat() else None

def main():
    os.makedirs(IMG, exist_ok=True)
    old = json.load(open(DATA, encoding='utf8')) if os.path.exists(DATA) else {'dogs': [], 'src': {}}
    dogs, report = [], {}
    for label, fn in SOURCES:
        try:
            got = [d for d in fn() if d and d['n'].strip()]
            for d in got: d['src'] = label
            if not got and any(d.get('src') == label for d in old.get('dogs', [])):
                raise RuntimeError('0 honden gevonden, site waarschijnlijk veranderd')
            have = {d['u'] for d in got}
            keep = [d for d in old.get('dogs', []) if d.get('src') == label and d['u'] in MISLUKT and d['u'] not in have]
            if keep: print(f'{label}: {len(keep)} bewaard uit vorige lijst (pagina laadde niet)')
            got += keep
            report[label] = len(got); dogs += got
            print(f'{label}: {len(got)}')
        except Exception as e:
            keep = [d for d in old.get('dogs', []) if d.get('src') == label]
            report[label] = f'fout, {len(keep)} uit vorige lijst'; dogs += keep
            print(f'{label}: FOUT ({e}), {len(keep)} uit vorige lijst bewaard')
    # NVAW dubbelingen met stichtingen eruit
    names = {d['n'].lower() for d in dogs if d['src'] != 'NVAW'}
    dogs = [d for d in dogs if not (d['src'] == 'NVAW' and d['n'].lower() in names)]
    prev = len(old.get('dogs', []))
    if prev and len(dogs) < prev * 0.5:
        print(f'Veel minder honden dan vorige keer ({len(dogs)} vs {prev}), niets opgeslagen.'); sys.exit(1)
    for d in dogs:
        if d['n'].isupper(): d['n'] = d['n'].title()
        if d['a'] is not None: d['a'] = round(d['a'], 1)
    paths = pmap(fetch_img, dogs)
    for d, p in zip(dogs, paths):
        if p: d['i'] = p
    dogs = [d for d in dogs if d.get('i')]
    # 'd' = online gezet door de stichting, 's' = later op onze lijst verschenen (ontbreekt bij de eerste lading)
    now = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='minutes')
    oud = {d['u']: d for d in old.get('dogs', [])}
    seen = json.load(open(SEEN, encoding='utf8')) if os.path.exists(SEEN) else {u: {} for u in oud}
    grens = (TODAY - datetime.timedelta(days=TERUG)).isoformat()
    nieuw = []
    for d in dogs:
        e = seen.get(d['u'])
        if e is None or e.get('weg', '9') < grens:
            e = {'s': now} if oud else {}
            if oud: nieuw.append(d['n'])
        e.pop('weg', None); seen[d['u']] = e
        if e.get('s'): d['s'] = e['s']
    zonder = [d for d in dogs if not d.get('d')]
    for d in zonder: d['d'] = (oud.get(d['u']) or {}).get('d')
    zonder = [d for d in zonder if not d['d']]
    for d, x in zip(zonder, pmap(lambda d: posted({**d, 'img': d.get('img') or ''}), zonder)): d['d'] = x
    hier = {d['u'] for d in dogs}
    for u, e in seen.items():
        if u not in hier: e.setdefault('weg', TODAY.isoformat())
    seen = {u: e for u, e in seen.items() if e.get('weg', '9') >= grens}
    json.dump(seen, open(SEEN, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'), sort_keys=True)
    weg = [d['n'] for u, d in oud.items() if u not in hier]
    print(f'Nieuw ({len(nieuw)}):', ', '.join(nieuw) or '-'); print(f'Weg ({len(weg)}):', ', '.join(weg) or '-')
    for d in dogs: d.pop('img', None)
    dogs.sort(key=lambda d: (d['where'] not in ('NL', 'BE'), d['n'].lower()))
    used = {d['i'].split('/')[-1] for d in dogs}
    for f in os.listdir(IMG):
        if f not in used: os.remove(os.path.join(IMG, f))
    same = old.get('dogs', []) == dogs
    out = {'updated': old['updated'] if same else now, 'checked': now, 'src': report, 'dogs': dogs}
    json.dump(out, open(DATA, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print(f'Totaal {len(dogs)} honden, {"geen wijzigingen" if same else "bijgewerkt"}.')

if __name__ == '__main__':
    main()
