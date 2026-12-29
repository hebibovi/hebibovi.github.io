"""fetch_city.py nəticəsindən oyun üçün kompakt binar şəhər faylları düzəldir: assets/city/BAK.bin, GNJ.bin
Hər bina: sadələşdirilmiş kontur (≤8 nöqtə), hündürlük, torpaq hündürlüyü (AWS Terrain Tiles), rəng, LOD səviyyəsi.
Parklarda/meşələrdə ağac nöqtələri. Məlumat: © OpenStreetMap contributors (ODbL), Overture Maps.
İstifadə: python3 build_city.py CITY_DIR OUT_DIR
"""
import json, sys, os, math, struct, random, io, urllib.request
from shapely.geometry import shape, Polygon, Point
from shapely.prepared import prep
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
LAT0, LON0 = 40.6, 48.18
MX = 111320 * math.cos(math.radians(LAT0)); MZ = 110574
# ---- Beynəlxalq şəhərlər: hər biri öz çərçivəsində (regions.py) ----
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import regions as RG
INTL = os.environ.get('CITIES', '') if os.environ.get('CITIES', '') in RG.CITIES else None   # beynəlxalq şəhərlər tək-tək qurulur
if INTL: LAT0, LON0 = RG.FRAMES[RG.CITIES[INTL][0]]; MX = 111320 * math.cos(math.radians(LAT0))
def ll2w(lat, lon): return ((lon - LON0) * MX, -(lat - LAT0) * MZ)
CENTERS = {'BAK': (40.377, 49.852), 'GNJ': (40.683, 46.360), 'SGT': (40.590, 49.650), 'NAJ': (39.209, 45.413), 'LLK': (38.753, 48.851),
           'GBB': (40.981, 47.846), 'ZTU': (41.631, 46.643), 'MNG': (40.764, 47.050), 'SHK': (41.196, 47.170)}
# Aeroport əraziləri (ev/yol/ağac qoyulmur): bütün 6 aeroport
AIRPORTS_LL = [(40.4675, 50.0467), (40.7377, 46.3176), (39.1881, 45.4572), (38.7587, 48.8063), (40.8087, 47.7252), (41.5620, 46.6672)]

if INTL: CENTERS[INTL] = RG.CITIES[INTL][2]

# ---- DEM (terrarium, z12) ----
Z = 12; dem_cache = {}
def tile(x, y):
    k = (x, y)
    if k not in dem_cache:
        p = os.path.join(src, f'dem_{Z}_{x}_{y}.png')
        if not os.path.exists(p):
            urllib.request.urlretrieve(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png', p)
        im = Image.open(p).convert('RGB'); dem_cache[k] = im.load()
    return dem_cache[k]
def elev(lat, lon):
    h = elev0(lat, lon)
    if not INTL: return h
    return APT.fix(*ll2w(lat, lon), max(h, RG.SEA.get(RG.CITIES[INTL][0], 0)))
def elev0(lat, lon):
    n = 1 << Z; fx = (lon + 180) / 360 * n
    fy = (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n
    tx, ty = int(fx), int(fy); px = (fx - tx) * 255; py = (fy - ty) * 255
    t = tile(tx, ty); i, j = int(px), int(py); u, v = px - i, py - j
    def h(a, b):
        r, g, bb = t[min(255, a), min(255, b)]; return r * 256 + g + bb / 256 - 32768
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v

if INTL:
    from shapely.geometry import LineString as _L
    from shapely.ops import unary_union as _U
    APT = RG.Airport(RG.CITIES[INTL][1], ll2w)
    _d = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'airports', RG.CITIES[INTL][1] + '.json')))
    _rw = [_L([ll2w(e['lat'], e['lon']) for e in r['ends'].values()]) for r in _d['runways'] + _d['extra_runways']]
    _ap = [Polygon([ll2w(*q) for q in a]).buffer(0) for a in _d['aprons']]
    _tx = [_L([ll2w(*q) for q in t['pts']]) for t in _d['taxiways'] if len(t['pts']) > 1]
    BLD_X = prep(_U([r.buffer(400) for r in _rw] + [a.buffer(350) for a in _ap]))      # aeroport layout-u bu zonanın binalarını özü çəkir
    ROAD_X = prep(_U([r.buffer(170) for r in _rw] + [a.buffer(35) for a in _ap] + [t.buffer(45) for t in _tx]))
    TREE_X = prep(_U([r.buffer(260) for r in _rw] + [a.buffer(120) for a in _ap] + [t.buffer(70) for t in _tx]))
def hrand(*a):
    random.seed(hash(a) & 0xffffffff); return random.random()

B = json.load(open(os.path.join(src, 'city_buildings.json')))
if INTL:
    B = {INTL: B[INTL]}
    BAD = {'greenhouse_horticulture', 'stadium', 'pitch', 'track', 'playground', 'marina', 'beach_resort', 'resort', 'flowerbed'}
    GR = {INTL: [r for r in json.load(open(os.path.join(src, 'land_use.json')))[INTL] if r['class'] not in BAD] + [r for r in json.load(open(os.path.join(src, 'land_cover.json')))[INTL] if r['subtype'] != 'grass']}
else: GR = json.load(open(os.path.join(src, 'city_green.json')))
ONLY = set(os.environ.get('CITIES', '').split(',')) - {''}
for city, rows in B.items():
    if ONLY and city not in ONLY: continue
    c_lat, c_lon = CENTERS[city]; cx, cz = ll2w(c_lat, c_lon)
    blds = []
    for r in rows:
        g = shape(r['g'])
        if g.geom_type == 'MultiPolygon': g = max(g.geoms, key=lambda q: q.area)
        ring = [ll2w(lat, lon) for lon, lat in g.exterior.coords]
        p = Polygon(ring)
        if not p.is_valid: p = p.buffer(0)
        if p.geom_type != 'Polygon': continue
        if INTL and BLD_X.intersects(p): continue
        area = p.area
        if area < (90 if city in ('BAK', 'IST', 'TBS', 'PRG') else 60 if INTL else 40): continue
        tol = 0.6; q = p
        while True:
            q = p.simplify(tol, preserve_topology=True)
            if q.geom_type == 'Polygon' and len(q.exterior.coords) - 1 <= 8: break
            tol *= 1.6
            if tol > 40: q = p.minimum_rotated_rectangle; break
        pts = list(q.exterior.coords)[:-1]
        if len(pts) < 3: continue
        # Saat əqrəbinin əksinə (yuxarıdan, x-şərq z-cənub)
        s = sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))
        if s > 0: pts = pts[::-1]
        mx = sum(x for x, _ in pts) / len(pts); mz = sum(z for _, z in pts) / len(pts)
        lat = LAT0 - mz / MZ; lon = LON0 + mx / MX
        dist = math.hypot(mx - cx, mz - cz)
        rnd = hrand(round(mx), round(mz))
        cls = (r.get('class') or '')
        if r.get('height'): h = float(r['height'])
        elif r.get('num_floors'): h = float(r['num_floors']) * 3.1 + 1
        else:
            if cls in ('industrial', 'warehouse', 'commercial', 'retail', 'service', 'garage', 'garages', 'hangar'): h = 6 + rnd * 7
            elif area < 160: h = 3.2 + rnd * 3.5
            elif area < 400: h = 6 + rnd * 7
            elif area < 1600: h = 14 + rnd * 16
            else: h = 10 + rnd * 18
            if city == 'BAK' and dist < 4000 and area > 250: h *= 1.25 + rnd * 0.5
        if INTL:   # nəhəng boz bloklar olmasın: stadion/örtük (açıq forma), televiziya qülləsi, podiumlu qüllə, kilsə
            if cls in ('stadium', 'grandstand', 'roof', 'bridge_structure') and area > 6000: continue
            if h >= 200 and not cls and area > 900 and area < 3000: continue
            if h >= 90 and area > 6000: h = 45
            if cls in ('cathedral', 'church', 'mosque', 'temple', 'religious', 'monastery') and h > 30: h *= 0.5
        h = max(3, min(h, 250))
        big = area >= 250 or h >= 16
        # Rəng: 0 əhəngdaşı bej, 1 ağ, 2 açıq boz, 3 şüşə (hündür), 4 qırmızımtıl dam (kiçik evlər)
        col = 3 if h > 45 and rnd > 0.3 else (4 if area < 220 and h < 8 and rnd > 0.45 else int(rnd * 3))
        base = elev(lat, lon)
        blds.append((pts, h, base, col, 1 if big else 0))
    # ---- Xəritədə bina olmayan yaşayış küçələri boyunca kiçik evlər (yalnız boş yerlərdə) ----
    RD = os.path.join(src, 'city_roads.json')
    if os.path.exists(RD) and not INTL:
        from shapely.strtree import STRtree
        from shapely.geometry import LineString, box as sbox
        from shapely import affinity
        roads = json.load(open(RD))[city]
        lines = []; resid = []
        for r in roads:
            pts2 = [ll2w(lat, lon) for lon, lat in r['p']]
            if len(pts2) < 2: continue
            ln = LineString(pts2); lines.append(ln)
            if r['c'] in ('residential', 'unclassified', 'living_street'): resid.append(ln)
        bt = STRtree([Polygon(b[0]) for b in blds]); rt = STRtree(lines)
        R0 = {'BAK': 17000, 'GNJ': 9000}.get(city, 4500); cap = {'BAK': 40000, 'GNJ': 25000}.get(city, 9000)
        airports = [ll2w(a, b) for a, b in AIRPORTS_LL]
        taken = set(); added = 0
        for ln in resid:
            if added >= cap: break
            L = ln.length
            for d in [x * 17.0 + 8 for x in range(int(L // 17))]:
                if added >= cap: break
                p0 = ln.interpolate(d); p1 = ln.interpolate(min(L, d + 1)); tx, tz = p1.x - p0.x, p1.y - p0.y; tl = math.hypot(tx, tz) or 1; tx /= tl; tz /= tl
                for side in (-1, 1):
                    rnd = hrand(round(p0.x), round(p0.y), side)
                    if rnd < 0.18: continue
                    wd = 7 + rnd * 4; dp = 8 + hrand(side, round(p0.y)) * 5; off = 3.5 + 1.5 + dp / 2 + 1
                    cxh = p0.x - tz * off * side; czh = p0.y + tx * off * side
                    if math.hypot(cxh - cx, czh - cz) > R0 or any(math.hypot(cxh - a[0], czh - a[1]) < 2800 for a in airports): continue
                    k = (round(cxh / 11), round(czh / 11))
                    if k in taken: continue
                    fp = Polygon([(-wd / 2, -dp / 2), (wd / 2, -dp / 2), (wd / 2, dp / 2), (-wd / 2, dp / 2)])
                    fp = affinity.rotate(fp, math.atan2(tz, tx), origin=(0, 0), use_radians=True); fp = affinity.translate(fp, cxh, czh)
                    if bt.query(fp.buffer(6), predicate='intersects').size or rt.query(fp.buffer(2), predicate='intersects').size: continue
                    lat = LAT0 - czh / MZ; lon = LON0 + cxh / MX; base = elev(lat, lon)
                    if base < -26.5: continue
                    pts = list(fp.exterior.coords)[:-1]
                    s2 = sum(pts[i][0] * pts[(i + 1) % 4][1] - pts[(i + 1) % 4][0] * pts[i][1] for i in range(4))
                    if s2 > 0: pts = pts[::-1]
                    h = 3.4 + rnd * 3.4; col = 4 if rnd > 0.3 else 1
                    blds.append((pts, h, base, col, 0)); taken.add(k); added += 1
        print(city, 'əlavə evlər', added, flush=True)
    blds.sort(key=lambda b: -b[4])
    # Ağaclar: park/meşə sahələri
    trees = []
    cap = 70000 if city == 'BAK' else 35000 if INTL else 20000
    polys = []
    for r in GR[city]:
        g = shape(r['g'])
        for q in (g.geoms if g.geom_type == 'MultiPolygon' else [g]):
            if q.geom_type != 'Polygon': continue
            pq = Polygon([ll2w(lat, lon) for lon, lat in q.exterior.coords]).buffer(0)
            if pq.area > 400: polys.append(pq)
    tot = sum(p.area for p in polys); dens = min(1 / 90, cap / max(tot, 1))
    # Ağaclar yola, binaya, suya, aeroporta düşməsin
    from shapely.strtree import STRtree as _ST
    from shapely.geometry import LineString as _LS
    blk = [Polygon(b[0]).buffer(1.5) for b in blds]
    if os.path.exists(os.path.join(src, 'city_roads.json')):
        for r in json.load(open(os.path.join(src, 'city_roads.json'))).get(city, []):
            q2 = [ll2w(lat, lon) for lon, lat in r['p']]
            if len(q2) >= 2: blk.append(_LS(q2).buffer({'motorway': 14, 'trunk': 12, 'primary': 10, 'secondary': 8.5}.get(r['c'], 6)))
    WJ = os.path.join(src, 'water.json')
    if os.path.exists(WJ):
        if not hasattr(sys, '_wat'):
            _wj = json.load(open(WJ)); _wj = _wj.get(RG.CITIES[INTL][0] if RG.CITIES[INTL][0] != 'AZ' else INTL, []) if INTL else _wj
            sys._wat = [w for w in _wj if w['g']['type'] in ('Polygon', 'MultiPolygon')]
        x0c, z0c = cx - 12000, cz - 12000
        for w in sys._wat:
            g = shape(w['g'])
            for q in (g.geoms if g.geom_type == 'MultiPolygon' else [g]):
                b = q.bounds; bx0, bz0 = ll2w(b[3], b[0]); bx1, bz1 = ll2w(b[1], b[2])
                if bx1 < x0c or bx0 > cx + 12000 or bz1 < z0c or bz0 > cz + 12000: continue
                blk.append(Polygon([ll2w(lat, lon) for lon, lat in q.exterior.coords]).buffer(2))
    bst = _ST(blk); aps = [] if INTL else [ll2w(a, b) for a, b in AIRPORTS_LL]
    def free(x, z):
        if INTL and TREE_X.intersects(Point(x, z)): return False
        if any(math.hypot(x - a[0], z - a[1]) < 2200 for a in aps): return False
        return not bst.query(Point(x, z), predicate='intersects').size
    random.seed(7)
    for pq in polys:
        n = int(pq.area * dens); pp = prep(pq); x0, z0, x1, z1 = pq.bounds; k = 0; tries = 0
        while k < n and tries < n * 4:
            tries += 1; x = random.uniform(x0, x1); z = random.uniform(z0, z1)
            if pp.contains(Point(x, z)) and free(x, z):
                trees.append((x, z, elev(LAT0 - z / MZ, LON0 + x / MX))); k += 1
    # ---- Binar yazı ----
    buf = io.BytesIO(); w = buf.write
    w(b'CTY1'); w(struct.pack('<ddII', cx, cz, len(blds), len(trees)))
    for pts, h, base, col, big in blds:
        w(struct.pack('<BBHh', len(pts), col | (big << 4), int(h * 10), int(round(base * 10))))
        x0 = round((pts[0][0] - cx) * 10); z0 = round((pts[0][1] - cz) * 10)
        w(struct.pack('<ii', x0, z0)); px, pz = x0, z0
        for x, z in pts[1:]:
            xi = round((x - cx) * 10); zi = round((z - cz) * 10)
            w(struct.pack('<hh', max(-32768, min(32767, xi - px)), max(-32768, min(32767, zi - pz)))); px, pz = xi, zi
    for x, z, e in trees:
        w(struct.pack('<iih', round((x - cx) * 10), round((z - cz) * 10), int(round(e * 10))))
    data = buf.getvalue()
    open(os.path.join(out, f'{city}.bin'), 'wb').write(data)
    print(city, 'binalar', len(blds), 'böyük', sum(b[4] for b in blds), 'ağac', len(trees), 'KB', len(data) // 1024)
