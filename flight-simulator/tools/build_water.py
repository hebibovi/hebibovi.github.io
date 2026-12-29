"""fetch_world.py → water.json nəticəsindən daxili su və sahil faylı: assets/world/water.bin
Göllər, su anbarları, çay yataqları (poliqon), Xəzər (sahil xətti) və çay/kanal xətləri.
Böyük poliqonlar 0.1° hüceyrələrə kəsilir ki, hər relyef plitəsi yalnız öz hissəsini çəksin.
Məlumat: © OpenStreetMap contributors (ODbL), Overture Maps.  İstifadə: python3 build_water.py SRC_DIR OUT_DIR
"""
import json, sys, os, math, struct, io
from shapely.geometry import shape, box, Polygon, MultiPolygon, LineString
from shapely.ops import unary_union
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
LAT0, LON0 = 40.6, 48.18
MX = 111320 * math.cos(math.radians(LAT0)); MZ = 110574
REG = box(43.8, 37.4, 52.4, 43.3)
# WREG=IST kimi: beynəlxalq region üçün ayrıca fayl (assets/world/IST.bin), öz çərçivəsində
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import regions as RG
WREG = os.environ.get('WREG'); MINA = float(os.environ.get('MINA', 2500))
WBOX = {'IST': (27.9, 40.6, 29.7, 41.7), 'TZX': (38.9, 40.5, 40.7, 41.5), 'SVO': (36.0, 55.2, 38.9, 56.7), 'TIV': (17.8, 41.8, 19.6, 43.1), 'PRG': (13.2, 49.5, 15.4, 50.7), 'FCO': (11.3, 41.2, 13.2, 42.5)}
if WREG: LAT0, LON0 = RG.FRAMES[WREG]; MX = 111320 * math.cos(math.radians(LAT0)); REG = box(*WBOX[WREG])
POLY = {('water', 'water'), ('reservoir', 'reservoir'), ('lake', 'lake'), ('lake', 'oxbow'), ('lake', 'lagoon'), ('river', 'river'), ('ocean', 'ocean'), ('canal', 'canal'), ('pond', 'pond'), ('reservoir', 'basin')}
LINE = {('river', 'river'): 16, ('canal', 'canal'): 7}
rows = json.load(open(os.path.join(src, 'water.json')))
if WREG: rows = rows[WREG]
polys = []; lines = []
for r in rows:
    k = (r['s'], r['c']); g = shape(r['g'])
    if 'Polygon' in g.geom_type and k in POLY:
        g = g.buffer(0).intersection(REG)
        if g.is_empty: continue
        a = g.area * MX * MZ
        if a < (max(6000, MINA) if k[0] == 'pond' else MINA): continue
        polys.append(g)
    elif g.geom_type == 'LineString' and k in LINE:
        g = g.intersection(REG)
        if g.is_empty or g.geom_type != 'LineString': continue
        lines.append((LINE[k], g))
print('poliqon', len(polys), 'xətt', len(lines), flush=True)
U = unary_union(polys)
parts = list(U.geoms) if U.geom_type == 'MultiPolygon' else [U]
cells = []
C = 0.1
for p in parts:
    x0, y0, x1, y1 = p.bounds
    if (x1 - x0) < C and (y1 - y0) < C: cells.append(p); continue
    for i in range(math.floor(x0 / C), math.ceil(x1 / C)):
        for j in range(math.floor(y0 / C), math.ceil(y1 / C)):
            q = p.intersection(box(i * C, j * C, (i + 1) * C, (j + 1) * C))
            if q.is_empty: continue
            for qq in (q.geoms if hasattr(q, 'geoms') else [q]):
                if qq.geom_type == 'Polygon' and qq.area * MX * MZ > 500: cells.append(qq)
def W(lon, lat): return ((lon - LON0) * MX, -(lat - LAT0) * MZ)
def enc(w, pts):
    pts = [W(x, y) for x, y in pts]; q = [(round(x), round(z)) for x, z in pts]
    d = [q[0]]
    for a, b in zip(q, q[1:]):
        k = max(1, math.ceil(max(abs(b[0] - a[0]), abs(b[1] - a[1])) / 32000))
        for i in range(1, k + 1): d.append((a[0] + (b[0] - a[0]) * i // k, a[1] + (b[1] - a[1]) * i // k))
    w(struct.pack('<Iii', len(d), d[0][0], d[0][1]))
    for a, b in zip(d, d[1:]): w(struct.pack('<hh', b[0] - a[0], b[1] - a[1]))
buf = io.BytesIO(); w = buf.write
tol = 6 / MX
simp = []
for p in cells:
    s = p.simplify(tol, preserve_topology=True)
    if s.is_empty or s.geom_type != 'Polygon': continue
    simp.append(s)
w(b'WAT1'); w(struct.pack('<II', len(simp), len(lines)))
npt = 0
for p in simp:
    rings = [p.exterior] + list(p.interiors)
    w(struct.pack('<H', len(rings)))
    for r in rings: enc(w, list(r.coords)[:-1]); npt += len(r.coords)
for wd, l in lines:
    l = l.simplify(tol)
    w(struct.pack('<B', wd)); enc(w, list(l.coords)); npt += len(l.coords)
data = buf.getvalue()
open(os.path.join(out, (WREG or 'water') + '.bin'), 'wb').write(data)
print('hissə', len(simp), 'nöqtə', npt, 'KB', len(data) // 1024)
