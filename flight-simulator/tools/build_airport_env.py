"""fetch_airport_env.py nəticəsindən assets/airports/env/<ICAO>.json: aeroport ətrafının giriş yolları, parkinqləri və perimetr hasarı.
Zolaq/taksi yolu/apron üstünə düşən hissələr kəsilir; şəhər yol faylında artıq olan yollar təkrarlanmır. © OpenStreetMap contributors (ODbL)
İstifadə: python3 build_airport_env.py RAW_DIR DEM_CACHE_DIR
Format: {o:[lat0,lon0], roads:[[sinif, lat,lon,h ...]], park:[[lat,lon,h ...]], fence:[[lat,lon,h ...]]}  (lat/lon: 1e-6 dərəcə fərq, h: dm)
"""
import json, sys, os, math, struct, glob, io
from shapely.geometry import shape, LineString, MultiLineString, Polygon, Point
from shapely.ops import unary_union, linemerge
from shapely.strtree import STRtree
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here)
import regions as RG
raw, dem = sys.argv[1], sys.argv[2]
_code = open(os.path.join(here, 'build_city.py')).read()
_code = _code[_code.index('Z = 12; dem_cache'):_code.index('def elev(lat, lon)')] + _code[_code.index('def elev0('):_code.index('if INTL:\n    from shapely')]
import urllib.request
from PIL import Image
src = dem; exec(_code)
CLS = {'motorway': 0, 'trunk': 1, 'primary': 2, 'secondary': 3, 'tertiary': 4, 'residential': 5, 'unclassified': 6, 'living_street': 7, 'service': 7}
W = [24, 20, 15, 12, 10, 7.5, 6.5, 5]
FR = {'LTFM': 'IST', 'LTCG': 'TZX', 'UUEE': 'SVO', 'LYTV': 'TIV', 'LKPR': 'PRG', 'LIRF': 'FCO'}
MZ = RG.MZ
def bins(fr):
    names = {k for k, v in RG.CITIES.items() if v[0] == fr} | ({'BAK', 'GNJ', 'SGT', 'NAJ', 'LLK', 'GBB', 'ZTU', 'MNG', 'SHK'} if fr == 'AZ' else set())
    L = []
    for n in names:
        b = open(os.path.join(here, '..', 'assets', 'city', n + '_roads.bin'), 'rb').read(); cx, cz, k = struct.unpack_from('<ddI', b, 4); o = 24
        for _ in range(k):
            c, m = struct.unpack_from('<BH', b, o); o += 3; P = []; x = z = 0
            for j in range(m):
                if j == 0: x, z, _e = struct.unpack_from('<iih', b, o); o += 10
                else: dx, dz, _e = struct.unpack_from('<hhh', b, o); o += 6; x += dx; z += dz
                P.append((cx + x / 10, cz + z / 10))
            if len(P) > 1: L.append(LineString(P))
    return L
R = json.load(open(os.path.join(raw, 'env_raw.json'))); out = os.path.join(here, '..', 'assets', 'airports', 'env'); os.makedirs(out, exist_ok=True); cache = {}
def lines(g):
    if g.is_empty: return []
    if g.geom_type == 'LineString': return [g]
    return [q for q in getattr(g, 'geoms', []) for q in lines(q)]
def polys(g):
    if g.geom_type == 'Polygon': return [g]
    return [q for p in getattr(g, 'geoms', []) for q in polys(p)]
for icao, d in sorted(R.items()):
    fr = FR.get(icao, 'AZ'); LAT0, LON0 = RG.FRAMES[fr]; MX = 111320 * math.cos(math.radians(LAT0))
    ll2w = lambda lat, lon: ((lon - LON0) * MX, -(lat - LAT0) * MZ)
    AP = RG.Airport(icao, ll2w); J = json.load(open(os.path.join(here, '..', 'assets', 'airports', icao + '.json')))
    tr = lambda g: shape(g) and __import__('shapely').ops.transform(lambda x, y, z=None: ll2w(y, x), shape(g))
    rw = [LineString([ll2w(e['lat'], e['lon']) for e in r['ends'].values()]) for r in J['runways'] + J.get('extra_runways', [])]
    ap = unary_union([Polygon([ll2w(*q) for q in a]).buffer(0) for a in J['aprons'] if len(a) > 2]); tx = unary_union([LineString([ll2w(*q) for q in t['pts']]).buffer((t.get('w') or 23) / 2 + 9) for t in J['taxiways'] if len(t['pts']) > 1])
    bl = unary_union([Polygon([ll2w(*q) for q in b['poly']]).buffer(0) for b in J['buildings'] if len(b['poly']) > 2])
    ends = [r for r in rw]; X = unary_union([r.buffer(75) for r in rw] + [ap.buffer(3), tx, bl.buffer(1)]); XP = unary_union([r.buffer(110) for r in rw] + [ap.buffer(4), tx.buffer(6)])
    if fr not in cache: L = bins(fr); cache[fr] = (L, STRtree(L))
    L, tree = cache[fr]
    def h(x, z): return round(AP.fix(x, z, max(elev0(LAT0 - z / MZ, LON0 + x / MX), RG.SEA.get(fr, 0))) * 10)
    la0, lo0 = LAT0 - AP.c[1] / MZ, LON0 + AP.c[0] / MX
    enc = lambda P: [v for x, z in P for v in (round((LAT0 - z / MZ - la0) * 1e6), round((LON0 + x / MX - lo0) * 1e6), h(x, z))]
    def dense(P, s):
        o = [P[0]]
        for a, b in zip(P, P[1:]):
            k = max(1, math.ceil(math.dist(a, b) / s)); o += [(a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k) for i in range(1, k + 1)]
        return o
    roads = []; allr = []
    for r in d['segment']:
        c = CLS.get(r['class'])
        if c is None or r['geometry']['type'] != 'LineString': continue
        g = tr(r['geometry']); allr.append((g, W[c]))
        for q in lines(g.difference(X)):
            q = q.simplify(.8)
            if q.length < (30 if c == 7 else 12): continue
            # şəhər faylında varsa atla
            pts = [q.interpolate(q.length * t) for t in (.2, .5, .8)]
            if sum(1 for p in pts if tree.query(p.buffer(6), predicate='intersects').size) >= 2: continue
            roads.append((c, q))
    roads.sort(key=lambda r: (r[0], -r[1].length)); roads = roads[:2600]
    RO = [[c] + enc(dense(list(q.coords), 60)) for c, q in roads]
    PK = []
    for r in d['infrastructure']:
        if r['class'] != 'parking': continue
        for p in polys(tr(r['geometry'])):
            for q in polys(p.buffer(0).difference(XP).difference(bl.buffer(2))):
                q = q.simplify(1)
                if 250 < q.area < 120000: PK.append(q)
    fl = [tr(r['geometry']) for r in d['infrastructure'] if r['class'] in ('fence', 'wall')]
    peri = [p for r in d['infrastructure'] if 'airport' in r['class'] and r['geometry']['type'] != 'Point' for p in polys(tr(r['geometry']))]
    fl = [q for g in fl for q in lines(g)] + [LineString(p.exterior.coords) for p in peri]
    gap = unary_union([g.buffer(w / 2 + 3) for g, w in allr] + [r.buffer(70) for r in rw] + [tx, ap.buffer(2), bl.buffer(1)] + [p.buffer(1) for p in PK])
    C = LineString([ll2w(LAT0, LON0)] * 2) if 0 else Point(*AP.c)
    FN = [q for g in fl for q in lines(g.difference(gap)) if q.length > 25 and q.distance(C) < 5000]
    FN = [q.simplify(1) for q in FN]; FN.sort(key=lambda q: -q.length); tot = 0; F2 = []
    for q in FN:
        if tot > 26000: break
        tot += q.length; F2.append(enc(dense(list(q.coords), 60)))
    J2 = {'o': [round(la0, 7), round(lo0, 7)], 'roads': RO, 'park': [enc(list(q.exterior.coords)[:-1]) for q in PK], 'fence': F2}
    s = json.dumps(J2, separators=(',', ':')); open(os.path.join(out, icao + '.json'), 'w').write(s)
    print(icao, 'yol', len(RO), 'parkinq', len(PK), 'hasar km', round(tot / 1000, 1), 'KB', len(s) // 1024, flush=True)
