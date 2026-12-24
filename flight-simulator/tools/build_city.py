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
def ll2w(lat, lon): return ((lon - LON0) * MX, -(lat - LAT0) * MZ)
CENTERS = {'BAK': (40.377, 49.852), 'GNJ': (40.683, 46.360)}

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
    n = 1 << Z; fx = (lon + 180) / 360 * n
    fy = (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n
    tx, ty = int(fx), int(fy); px = (fx - tx) * 255; py = (fy - ty) * 255
    t = tile(tx, ty); i, j = int(px), int(py); u, v = px - i, py - j
    def h(a, b):
        r, g, bb = t[min(255, a), min(255, b)]; return r * 256 + g + bb / 256 - 32768
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v

def hrand(*a):
    random.seed(hash(a) & 0xffffffff); return random.random()

B = json.load(open(os.path.join(src, 'city_buildings.json')))
GR = json.load(open(os.path.join(src, 'city_green.json')))
for city, rows in B.items():
    c_lat, c_lon = CENTERS[city]; cx, cz = ll2w(c_lat, c_lon)
    blds = []
    for r in rows:
        g = shape(r['g'])
        if g.geom_type == 'MultiPolygon': g = max(g.geoms, key=lambda q: q.area)
        ring = [ll2w(lat, lon) for lon, lat in g.exterior.coords]
        p = Polygon(ring)
        if not p.is_valid: p = p.buffer(0)
        if p.geom_type != 'Polygon': continue
        area = p.area
        if area < (90 if city == 'BAK' else 40): continue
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
        h = max(3, min(h, 250))
        big = area >= 250 or h >= 16
        # Rəng: 0 əhəngdaşı bej, 1 ağ, 2 açıq boz, 3 şüşə (hündür), 4 qırmızımtıl dam (kiçik evlər)
        col = 3 if h > 45 and rnd > 0.3 else (4 if area < 220 and h < 8 and rnd > 0.45 else int(rnd * 3))
        base = elev(lat, lon)
        blds.append((pts, h, base, col, 1 if big else 0))
    # ---- Xəritədə bina olmayan yaşayış küçələri boyunca kiçik evlər (yalnız boş yerlərdə) ----
    RD = os.path.join(src, 'city_roads.json')
    if os.path.exists(RD):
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
        R0 = 17000 if city == 'BAK' else 9000; cap = 40000 if city == 'BAK' else 25000
        airports = [ll2w(40.4675, 50.0467), ll2w(40.7377, 46.3176)]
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
    cap = 70000 if city == 'BAK' else 20000
    polys = []
    for r in GR[city]:
        g = shape(r['g'])
        for q in (g.geoms if g.geom_type == 'MultiPolygon' else [g]):
            if q.geom_type != 'Polygon': continue
            pq = Polygon([ll2w(lat, lon) for lon, lat in q.exterior.coords]).buffer(0)
            if pq.area > 400: polys.append(pq)
    tot = sum(p.area for p in polys); dens = min(1 / 90, cap / max(tot, 1))
    random.seed(7)
    for pq in polys:
        n = int(pq.area * dens); pp = prep(pq); x0, z0, x1, z1 = pq.bounds; k = 0; tries = 0
        while k < n and tries < n * 4:
            tries += 1; x = random.uniform(x0, x1); z = random.uniform(z0, z1)
            if pp.contains(Point(x, z)):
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
