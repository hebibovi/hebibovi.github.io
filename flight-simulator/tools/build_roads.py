"""fetch_roads.py nəticəsindən yol fayllarını düzəldir: assets/city/BAK_roads.bin, GNJ_roads.bin
Hər yol: sinif, sadələşdirilmiş xətt, hər nöqtədə torpaq hündürlüyü (AWS Terrain Tiles).
Məlumat: © OpenStreetMap contributors (ODbL), Overture Maps.
İstifadə: python3 build_roads.py CITY_DIR OUT_DIR
"""
import json, sys, os, math, struct, io
from shapely.geometry import LineString
sys.argv = [sys.argv[0], sys.argv[1], sys.argv[2]]
src, out = sys.argv[1], sys.argv[2]
exec(open(os.path.join(os.path.dirname(__file__), 'build_city.py')).read().split('def hrand')[0])   # ll2w, elev, CENTERS
CLS = {'motorway': 0, 'trunk': 1, 'primary': 2, 'secondary': 3, 'tertiary': 4, 'residential': 5, 'unclassified': 6, 'living_street': 7, 'pedestrian': 7}
SKIP = [(40.4675, 50.0467, 2600), (40.7377, 46.3176, 2200), (39.1881, 45.4572, 2000), (38.7587, 48.8063, 1800), (40.8087, 47.7252, 1800), (41.5620, 46.6672, 1800)]   # aeroport əraziləri (apron/zolaqlar üstünə düşməsin)
R = json.load(open(os.path.join(src, 'city_roads.json')))
if INTL: R = {INTL: R[INTL]}
ONLY = set(os.environ.get('CITIES', '').split(',')) - {''}
for city, rows in R.items():
    if ONLY and city not in ONLY: continue
    c_lat, c_lon = CENTERS[city]; cx, cz = ll2w(c_lat, c_lon)
    sk = [(ll2w(a, b), r) for a, b, r in SKIP]
    roads = []
    for r in rows:
        pts = [ll2w(lat, lon) for lon, lat in r['p']]
        if INTL and (len(pts) < 2 or ROAD_X.intersects(LineString(pts))): continue
        if not INTL and any(math.hypot(x - s[0][0], z - s[0][1]) < s[1] for x, z in pts for s in sk): continue
        ls = LineString(pts).simplify(1.2)
        q = list(ls.coords)
        if len(q) < 2 or ls.length < 8: continue
        # uzun hissələri böl (int16 dm limiti) və nöqtə sayını məhdudlaşdır
        dense = [q[0]]
        for a, b in zip(q, q[1:]):
            d = math.hypot(b[0] - a[0], b[1] - a[1]); k = max(1, math.ceil(d / 60))
            for i in range(1, k + 1): dense.append((a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k))
        for i in range(0, len(dense) - 1, 250):
            seg = dense[i:i + 251]
            if len(seg) >= 2: roads.append((CLS[r['c']], seg))
    buf = io.BytesIO(); w = buf.write
    w(b'RDS1'); w(struct.pack('<ddI', cx, cz, len(roads)))
    for c, seg in roads:
        w(struct.pack('<BH', c, len(seg))); px = pz = 0
        for j, (x, z) in enumerate(seg):
            xi = round((x - cx) * 10); zi = round((z - cz) * 10); e = int(round(elev(LAT0 - z / MZ, LON0 + x / MX) * 10))
            if j == 0: w(struct.pack('<iih', xi, zi, e))
            else: w(struct.pack('<hhh', xi - px, zi - pz, e))
            px, pz = xi, zi
    data = buf.getvalue()
    open(os.path.join(out, f'{city}_roads.bin'), 'wb').write(data)
    print(city, 'yollar', len(roads), 'KB', len(data) // 1024, flush=True)
