"""Overture/OSM aeroport həndəsəsindən flight-simulator/assets/airports/*.json layout fayllarını qurur.

Stand-lar həndəsi olaraq hesablanır:
  * contact stand-lar: OSM-dəki terminal gate nöqtələrindən fasada perpendikulyar, burun terminala;
  * remote stand-lar: apron poliqonunun kənarları boyunca, burun apron kənarına baxır.
Hər stand üçün ICAO kod yoxlanılır: təyyarənin footprint-i (qanad açıqlığı x uzunluq + təhlükəsizlik
məsafəsi) apronun içinə sığmalı, binalara, taksi yollarına, zolağa və qonşu stand-lara toxunmamalıdır.
  C = A320 (35.8 x 37.6 m), E = A350-900 (64.75 x 66.8 m), F = A380-800 (79.75 x 72.7 m)
Taksi marşrutu OSM taksi yolu şəbəkəsində Dijkstra ilə tapılır.

İstifadə: python3 build_layouts.py DATA_DIR OUT_DIR   (DATA_DIR = fetch_overture.py nəticəsi)
"""
import json, math, sys, heapq, os
from shapely.geometry import shape, Point, Polygon, LineString
from shapely.ops import unary_union

data_dir, out_dir = sys.argv[1], sys.argv[2]
infra = json.load(open(os.path.join(data_dir, 'infra.json')))
blds = json.load(open(os.path.join(data_dir, 'buildings.json')))

AC = {'C': (35.8, 37.6, 4.5), 'E': (64.75, 66.8, 7.5), 'F': (79.75, 72.7, 7.5)}   # span, length, clearance
ALLOWED = {'C': ['A320'], 'E': ['A320', 'A350'], 'F': ['A320', 'A350', 'A380']}

AIRPORTS = {
    'UBBB': dict(name='Bakı · Heydər Əliyev', city='Bakı', elev=-5,
                 runway=dict(id='16/34', width=60, ends={'16': (40.490929, 50.030434), '34': (40.455917, 50.041431)}),
                 default_departure='34', max_code='F', limits={'F': 3, 'E': 4, 'C': 14}, focus=(40.4663, 50.0522),
                 # gate nöqtələri terminalın V formalı iki qolundadır
                 gate_groups=[['1-2', '3-4', '5-6'], ['7-8', '9-10', '11-12']]),
    'UBBG': dict(name='Gəncə', city='Gəncə', elev=329,
                 runway=dict(id='12/30', width=45, ends={'12': (40.748016, 46.304798), '30': (40.729794, 46.335472)}),
                 default_departure='12', max_code='E', limits={'E': 2, 'C': 6}, focus=(40.7390, 46.3005), gate_groups=[]),
    'UBBN': dict(name='Naxçıvan', city='Naxçıvan', elev=862,
                 runway=dict(id='14R/32L', width=45, ends={'14R': (39.1987197, 45.4448258), '32L': (39.177586, 45.4696199)}),
                 default_departure='32L', max_code='F', limits={'F': 1, 'E': 2, 'C': 6}, focus=(39.1932, 45.44729), gate_groups=[]),
    'UBBL': dict(name='Lənkəran', city='Lənkəran', elev=-16,
                 runway=dict(id='15/33', width=45, ends={'15': (38.7721737, 48.796806), '33': (38.7452043, 48.8158336)}),
                 default_departure='33', max_code='E', limits={'E': 1, 'C': 4}, focus=(38.74298, 48.82257), gate_groups=[]),
    'UBBQ': dict(name='Qəbələ', city='Qəbələ', elev=340,
                 runway=dict(id='16/34', width=45, ends={'16': (40.824003, 47.7206156), '34': (40.7934817, 47.7298215)}),
                 default_departure='16', max_code='F', limits={'F': 1, 'E': 2, 'C': 5}, focus=(40.82666, 47.71285), gate_groups=[]),
    'UBBY': dict(name='Zaqatala', city='Zaqatala', elev=382,
                 runway=dict(id='15/33', width=45, ends={'15': (41.5713316, 46.6623181), '33': (41.5527451, 46.6720685)}),
                 default_departure='15', max_code='F', limits={'F': 1, 'E': 1, 'C': 4}, focus=(41.56263, 46.66483), gate_groups=[]),
    # ---- Beynəlxalq aeroportlar (auto_gates: hər real gate nöqtəsi üçün ən yaxın terminal fasadına perpendikulyar) ----
    'LTFM': dict(name='İstanbul', city='İstanbul', elev=99, auto_gates=True,
                 runway=dict(id='17L/35R', width=60, ends={'17L': (41.2988196, 28.727016), '35R': (41.261944, 28.727735)}),
                 default_departure='35R', max_code='F', limits={'F': 5, 'E': 14, 'C': 22}, remote={'F': 1, 'E': 1, 'C': 4}, focus=(41.2611, 28.7370), gate_groups=[]),
    'LTCG': dict(name='Trabzon', city='Trabzon', elev=32,
                 runway=dict(id='11/29', width=45, ends={'11': (40.9995596, 39.7751436), '29': (40.9905549, 39.8041742)}),
                 default_departure='11', max_code='E', limits={'E': 2, 'C': 6}, focus=(40.9948, 39.7822), gate_groups=[]),
    'UGTB': dict(name='Tbilisi · Şota Rustaveli', city='Tbilisi', elev=495, auto_gates=True,
                 runway=dict(id='13R/31L', width=45, ends={'13R': (41.6780596, 44.9398557), '31L': (41.6582654, 44.964827)}),
                 default_departure='13R', max_code='F', limits={'F': 1, 'E': 3, 'C': 10}, focus=(41.6725, 44.9590), gate_groups=[]),
    'UUEE': dict(name='Moskva · Şeremetyevo', city='Moskva', elev=190, auto_gates=True,
                 runway=dict(id='06R/24L', width=60, ends={'06R': (55.9671601, 37.3866493), '24L': (55.9757022, 37.4437267)}),
                 default_departure='24L', max_code='F', limits={'F': 3, 'E': 10, 'C': 20}, remote={'F': 1, 'E': 1, 'C': 4}, gate_r=1300, focus=(55.9645, 37.4090), gate_groups=[]),
    'LYTV': dict(name='Tivat', city='Tivat', elev=6,
                 runway=dict(id='14/32', width=45, ends={'14': (42.4131015, 18.7133415), '32': (42.3962406, 18.7332096)}),
                 default_departure='32', max_code='E', rwy_buf=75, limits={'E': 1, 'C': 6}, focus=(42.4117, 18.7182), gate_groups=[]),
    'LKPR': dict(name='Praqa · Vatslav Havel', city='Praqa', elev=380, auto_gates=True,
                 runway=dict(id='06/24', width=45, ends={'06': (50.10183, 14.2262884), '24': (50.1159554, 14.2733972)}),
                 default_departure='24', max_code='F', limits={'F': 2, 'E': 6, 'C': 22}, remote={'F': 1, 'E': 1, 'C': 4}, focus=(50.1070, 14.2670), gate_groups=[]),
    'LIRF': dict(name='Roma · Fiumiçino', city='Roma', elev=4, auto_gates=True,
                 runway=dict(id='16R/34L', width=60, ends={'16R': (41.8155228, 12.2263624), '34L': (41.7820135, 12.2404062)}),
                 default_departure='34L', max_code='F', limits={'F': 3, 'E': 10, 'C': 20}, remote={'F': 1, 'E': 1, 'C': 4}, focus=(41.7965, 12.2470), gate_groups=[]),
}
# ONLY=UBBN,UBBL ilə yalnız seçilmiş aeroportlar qurulur (UBBG-dəki əl ilə əlavə olunmuş S9 itməsin deyə)
if os.environ.get('ONLY'): AIRPORTS = {k: v for k, v in AIRPORTS.items() if k in os.environ['ONLY'].split(',')}


def run(icao, cfg):
    feats = infra[icao]
    lat0, lon0 = cfg['runway']['ends'][list(cfg['runway']['ends'])[0]]
    KX, KY = 111320 * math.cos(math.radians(lat0)), 110574.0
    P = lambda lon, lat: ((lon - lon0) * KX, (lat - lat0) * KY)
    U = lambda x, y: (round(lat0 + y / KY, 7), round(lon0 + x / KX, 7))

    def proj(g):
        if g['type'] == 'Point': return Point(P(*g['coordinates']))
        if g['type'] == 'LineString': return LineString([P(*c) for c in g['coordinates']])
        if g['type'] == 'Polygon': return Polygon([P(*c) for c in g['coordinates'][0]], [[P(*c) for c in r] for r in g['coordinates'][1:]])
        if g['type'] == 'MultiPolygon': return unary_union([Polygon([P(*c) for c in p[0]]) for p in g['coordinates']])
        raise ValueError(g['type'])

    aprons = [proj(f['geometry']).buffer(0) for f in feats if f['class'] == 'apron']
    apron = unary_union(aprons).buffer(0)
    taxi = [(proj(f['geometry']), f['source_tags']) for f in feats if f['class'] in ('taxiway', 'taxilane') and f['geometry']['type'] == 'LineString']
    rw_lines = [proj(f['geometry']) for f in feats if f['class'] == 'runway']
    gates = {f['source_tags'].get('ref'): proj(f['geometry']) for f in feats if f['class'] == 'airport_gate'}
    def clean(g):   # auto_gates: terminal konturundakı nazik "barmaqlar" (OSM telekörpüləri) silinir — körpünü oyun özü qurur
        if not cfg.get('auto_gates') or g.area < 3000: return g
        q = g.buffer(-4.5, join_style=2).buffer(4.5, join_style=2)
        if q.geom_type == 'MultiPolygon': q = max(q.geoms, key=lambda x: x.area)
        return q if q.geom_type == 'Polygon' and q.area > g.area * .7 else g
    def finger(g):   # OSM-də ayrıca çəkilmiş telekörpülər (nazik uzun kontur)
        if not cfg.get('auto_gates') or g.geom_type != 'Polygon' or g.area > 1100: return False
        r = list(g.minimum_rotated_rectangle.exterior.coords); a, b = sorted((math.dist(r[0], r[1]), math.dist(r[1], r[2])))
        return b > 18 and b > 2.2 * a and g.distance(apron) < 25 and any(g.distance(t) < 6 for t in bigs)
    bigs = [q for q in (proj(b['geometry']) for b in blds[icao] if b['geometry']['type'] == 'Polygon') if q.area > 4000 and q.distance(apron) < 120]
    bpolys = []
    for b in blds[icao]:
        try:
            g = proj(b['geometry'])
        except ValueError:
            continue
        if finger(g): continue
        g = clean(g)
        if g.distance(apron) < 300: bpolys.append(g)
    buildings = unary_union(bpolys)
    # Apronu kəsən əsas taksi yolları (stand onların üstündə ola bilməz)
    main_taxi = unary_union([g for g, t in taxi if t.get('ref') and g.intersects(apron)]) if taxi else None
    rwy = unary_union(rw_lines).buffer(cfg.get('rwy_buf', 150))

    def footprint(nose, hdg, code, clr=True):
        span, L, c = AC[code]
        if not clr: c = 0
        hx, hy = math.sin(math.radians(hdg)), math.cos(math.radians(hdg))   # x=şərq, y=şimal
        rx, ry = hy, -hx
        w, n = span / 2 + c, nose
        a = (n[0] + hx * c, n[1] + hy * c)
        b = (n[0] - hx * (L + c), n[1] - hy * (L + c))
        return Polygon([(a[0] + rx * w, a[1] + ry * w), (a[0] - rx * w, a[1] - ry * w),
                        (b[0] - rx * w, b[1] - ry * w), (b[0] + rx * w, b[1] + ry * w)])

    def fits(nose, hdg, code, taken, contact=False):
        fp = footprint(nose, hdg, code)
        body = footprint(nose, hdg, code, clr=False)
        if not apron.buffer(12 if contact else 4).contains(body): return False
        if fp.intersects(rwy): return False
        if fp.intersects(buildings.buffer(-0.5) if contact else buildings): return False
        if main_taxi is not None and not contact and body.buffer(6).intersects(main_taxi): return False
        return not any(fp.intersects(t) for t in taken)

    stands, taken = [], []
    order = ['F', 'E', 'C']
    order = order[order.index(cfg['max_code']):]

    # ---- Contact stand-lar (terminal gate-ləri) ----
    for gi, grp in enumerate(cfg['gate_groups']):
        pts = [gates[r] for r in grp if r in gates]
        if len(pts) < 2: continue
        term = min(bpolys, key=lambda b: b.distance(pts[0]) - b.area * 1e-6)
        c = term.centroid
        dx, dy = pts[-1].x - pts[0].x, pts[-1].y - pts[0].y
        nx, ny = dy, -dx
        l = math.hypot(nx, ny); nx, ny = nx / l, ny / l
        mid = Point(sum(p.x for p in pts) / len(pts), sum(p.y for p in pts) / len(pts))
        if (mid.x - c.x) * nx + (mid.y - c.y) * ny < 0: nx, ny = -nx, -ny
        for ref, g in zip(grp, pts):
            d = 0
            while term.buffer(1).contains(Point(g.x + nx * d, g.y + ny * d)) and d < 120: d += 1
            nose = (g.x + nx * (d + 6), g.y + ny * (d + 6))
            hdg = (math.degrees(math.atan2(-nx, -ny)) + 360) % 360   # burun terminala
            for code in order:
                if fits(nose, hdg, code, taken, contact=True):
                    taken.append(footprint(nose, hdg, code))
                    stands.append(dict(kind='contact', ref='Gate ' + ref, nose=nose, hdg=hdg, code=code))
                    break

    gate_pts = [proj(f['geometry']) for f in feats if f['class'] == 'airport_gate']
    if cfg.get('auto_gates'):
        big = [b for b in bpolys if b.geom_type == 'Polygon' and b.area > 1500]
        G = []
        for f in feats:
            if f['class'] != 'airport_gate': continue
            g = proj(f['geometry'])
            if math.dist((g.x, g.y), P(cfg['focus'][1], cfg['focus'][0])) > cfg.get('gate_r', 2500): continue
            b = min(big, key=lambda b: (b.distance(g) > 12, b.distance(g)), default=None)
            if b is None or b.distance(g) > 60: continue
            ring = list(b.exterior.coords); ccw = b.exterior.is_ccw; opts = []
            for (x1, y1), (x2, y2) in zip(ring, ring[1:]):
                L = math.hypot(x2 - x1, y2 - y1)
                if L < 12: continue
                ex, ey = (x2 - x1) / L, (y2 - y1) / L; nx, ny = ((ey, -ex) if ccw else (-ey, ex))
                t = max(4, min(L - 4, (g.x - x1) * ex + (g.y - y1) * ey)); px, py = x1 + ex * t, y1 + ey * t
                d = math.dist((px, py), (g.x, g.y))
                if d < 75: opts.append((d, (px, py), (nx, ny)))
            G.append(((f['source_tags'].get('ref') or '').split(';')[0].split('-')[0], sorted(opts)[:5]))
        G.sort(key=lambda q: q[1][0][0] if q[1] else 1e9); used = set(); nn = 0
        for code in order:
            for ref, opts in G:
                if sum(1 for s in stands if s['code'] == code) >= cfg['limits'].get(code, 99): break
                if (ref or id(opts)) in used: continue
                ok = None
                for d, (px, py), (nx, ny) in opts:
                    for off in (8, 14, 20, 28):
                        nose = (px + nx * off, py + ny * off); hdg = (math.degrees(math.atan2(-nx, -ny)) + 360) % 360
                        if fits(nose, hdg, code, taken, contact=True): ok = (nose, hdg); break
                    if ok: break
                if ok:
                    used.add(ref or id(opts)); nn += 1
                    taken.append(footprint(ok[0], ok[1], code)); stands.append(dict(kind='contact', ref='Gate ' + (ref or 'X%d' % nn), nose=ok[0], hdg=ok[1], code=code))
    # ---- Remote stand-lar (apron kənarları boyunca) ----
    cands = []
    fx, fy = P(cfg['focus'][1], cfg['focus'][0])
    for poly in ([apron] if apron.geom_type == 'Polygon' else list(apron.geoms)):
        ring = list(poly.exterior.coords)
        ccw = poly.exterior.is_ccw
        for (x1, y1), (x2, y2) in zip(ring, ring[1:]):
            L = math.hypot(x2 - x1, y2 - y1)
            if L < 30: continue
            ex, ey = (x2 - x1) / L, (y2 - y1) / L
            ox, oy = (ey, -ex) if ccw else (-ey, ex)       # xaricə normal
            hdg = (math.degrees(math.atan2(ox, oy)) + 360) % 360
            s = 0.0
            while s <= L:
                cands.append(((x1 + ex * s - ox * 9, y1 + ey * s - oy * 9), hdg))
                s += 4.0
    fx, fy = P(cfg['focus'][1], cfg['focus'][0])
    cands.sort(key=lambda c: math.dist(c[0], (fx, fy)))
    for code in order:
        lim = cfg['remote'].get(code, 0) + sum(1 for s in stands if s['code'] == code) if 'remote' in cfg else cfg['limits'].get(code, 99)
        n = sum(1 for s in stands if s['code'] == code)
        for nose, hdg in cands:
            if n >= lim: break
            if fits(nose, hdg, code, taken):
                taken.append(footprint(nose, hdg, code))
                stands.append(dict(kind='remote', nose=nose, hdg=hdg, code=code)); n += 1

    # ---- Taksi qrafı ----
    nodes, adj, grid = {}, {}, {}
    def nid(p):
        k = (round(p[0], 1), round(p[1], 1)); ci, cj = int(k[0] // 2.5), int(k[1] // 2.5)
        for i in (ci - 1, ci, ci + 1):
            for j in (cj - 1, cj, cj + 1):
                for kk in grid.get((i, j), ()):
                    if abs(kk[0] - k[0]) < 2.5 and abs(kk[1] - k[1]) < 2.5: return kk
        nodes[k] = k; adj[k] = []; grid.setdefault((ci, cj), []).append(k); return k
    for g, t in taxi:
        if t.get('ref') == 'Out Of Operation': continue
        cs = list(g.coords)
        for a, b in zip(cs, cs[1:]):
            A, B = nid(a), nid(b)
            if A == B: continue
            w = math.dist(A, B); adj[A].append((B, w)); adj[B].append((A, w))

    dcache = {}
    def dijkstra(src):
        if src not in dcache: dcache[src] = _dij(src)
        return dcache[src]
    def _dij(src):
        dist, prev, pq = {src: 0}, {}, [(0, src)]
        while pq:
            d, u = heapq.heappop(pq)
            if d > dist[u]: continue
            for v, w in adj[u]:
                if d + w < dist.get(v, 1e18): dist[v] = d + w; prev[v] = u; heapq.heappush(pq, (d + w, v))
        return dist, prev

    ends = {k: P(v[1], v[0]) for k, v in cfg['runway']['ends'].items()}
    obstacles = buildings.buffer(2)
    routes_ok = 0
    for s in stands:
        span, L, _ = AC[s['code']]
        hx, hy = math.sin(math.radians(s['hdg'])), math.cos(math.radians(s['hdg']))
        push = L * 0.5 + 30
        cx, cy = s['nose'][0] - hx * L / 2, s['nose'][1] - hy * L / 2
        pb = (cx - hx * push, cy - hy * push)
        s['pushback_m'] = round(push, 1)
        s['taxi'] = {}
        for rid, T in ends.items():
            other = [v for k, v in ends.items() if k != rid][0]
            ux, uy = other[0] - T[0], other[1] - T[1]; ul = math.hypot(ux, uy); ux, uy = ux / ul, uy / ul
            # zolaq başına ən yaxın, astanadan çox uzaq olmayan node
            near_t = sorted(nodes, key=lambda n: math.dist(n, T))[:25]
            starts = sorted(nodes, key=lambda n: math.dist(n, pb))
            best = None; found = 0
            for k, st in enumerate(starts[:400]):
                if found >= 25 or (best and k > 150): break
                seg = LineString([pb, st])
                if seg.intersects(obstacles) or (seg.length > 60 and not apron.buffer(40).contains(seg) and not (k > 40 and seg.length < 260 and not best)): continue
                if len(dijkstra(st)[0]) < 40 and len(nodes) > 400: continue   # əsas şəbəkəyə qoşulmayan parça
                found += 1
                dist, prev = dijkstra(st)
                tgt = min((n for n in near_t if n in dist), key=lambda n: dist[n] + 3 * math.dist(n, T), default=None)
                back = False
                if tgt is None or math.dist(tgt, T) > 400:
                    # Kiçik aeroport: taksi yolu zolağa ortadan qoşulur → zolaqla geri astanaya (backtrack), orada dönüş
                    cl = LineString([T, other])
                    on = [n for n in dist if cl.distance(Point(n)) < 70]
                    if not on: continue
                    tgt = min(on, key=lambda n: dist[n] + cl.project(Point(n)))
                    back = True
                al = cl_proj = (tgt[0] - T[0]) * ux + (tgt[1] - T[1]) * uy if back else 0
                cost = math.dist(pb, st) * 1.5 + dist[tgt] + al
                if best is None or cost < best[0]:
                    path = [tgt]
                    while path[-1] != st: path.append(prev[path[-1]])
                    best = (cost, path[::-1], back, al)
            if not best: continue
            if best[2]:
                al = max(best[3], 130)
                pts = [pb] + best[1] + [(T[0] + ux * al, T[1] + uy * al), (T[0] + ux * 80, T[1] + uy * 80), (T[0] + ux * 30, T[1] + uy * 30)]
            else:
                pts = [pb] + best[1] + [(T[0] + ux * 30, T[1] + uy * 30), (T[0] + ux * 80, T[1] + uy * 80)]
            # çox sıx nöqtələri seyrəlt
            simp = [pts[0]]
            for p in pts[1:]:
                if math.dist(p, simp[-1]) > 12 or p is pts[-1]: simp.append(p)
            s['taxi'][rid] = [list(U(*p)) for p in simp]
            routes_ok += 1

    # ---- Adlandırma və JSON ----
    if cfg.get('auto_gates'):   # taksi yoluna çıxışı olmayan stand-lar atılır
        keep = [i for i, x in enumerate(stands) if len(x['taxi']) == 2]; stands = [stands[i] for i in keep]; taken = [taken[i] for i in keep]
    remote_i = 0
    out_stands = []
    for s in stands:
        if s['kind'] == 'contact':
            sid = s['ref'].replace('Gate ', 'G')
            name = s['ref']
        else:
            remote_i += 1
            sid = 'S%d' % remote_i
            near = buildings.distance(Point(s['nose'])) < 25 and math.dist(s['nose'], (fx, fy)) < 250
            name = ('Terminal stand %d' if near else 'Stand %d') % remote_i
            if near: s['kind'] = 'contact'
        lat, lon = U(*s['nose'])
        out_stands.append(dict(id=sid, name=name, type=s['kind'], icao_code=s['code'],
                               aircraft=ALLOWED[s['code']],
                               position=dict(lat=lat, lon=lon), nose_heading=round(s['hdg'], 1),
                               pushback_m=s['pushback_m'], taxi_out=s['taxi']))
    # ---- 3D aeroport üçün həndəsə ----
    R6 = lambda p: [round(p[0], 6), round(p[1], 6)]
    aero = [proj(f['geometry']) for f in feats if f['class'] in ('international_airport', 'airport', 'aerodrome')]
    aero_area = unary_union(aero).buffer(60) if aero else apron.buffer(800)
    apron_out = []
    for g in ([apron] if apron.geom_type == 'Polygon' else list(apron.geoms)):
        g = g.simplify(1.0)
        apron_out.append([R6(U(*c)) for c in g.exterior.coords])
    taxi_out = []
    for g, t in taxi:
        if t.get('ref') == 'Out Of Operation': continue
        g = g.simplify(0.8)
        taxi_out.append(dict(ref=t.get('ref', ''), w=float(t.get('width', 0) or 0) or 23.0, pts=[R6(U(*c)) for c in g.coords]))
    near = unary_union([apron.buffer(350), unary_union(rw_lines).buffer(400)]).intersection(aero_area.buffer(150))
    bl_out = []
    for b in blds[icao]:
        try: g = proj(b['geometry'])
        except ValueError: continue
        if g.geom_type != 'Polygon' or g.area < 40 or not g.intersects(near) or finger(g): continue
        g = clean(g)
        nm = (b.get('names') or {}).get('primary') or ''
        cls = b.get('class') or ''
        low = nm.lower()
        if 'terminal' in low or 'termianl' in low or 'терминал' in low or 'terminál' in low or 'terminali' in low or 'boarding area' in low or (cfg.get('auto_gates') and g.area > 3000 and any(g.distance(q) < 5 for q in gate_pts)): h, kind = (24 if g.area > 20000 else 16), 'terminal'
        elif cls == 'hangar' or 'hangar' in low or g.area > 6000: h, kind = 18, 'hangar'
        else: h, kind = (10 if g.area > 1500 else 6), 'building'
        g = g.simplify(0.6)
        bl_out.append(dict(name=nm, kind=kind, h=h, poly=[R6(U(*c)) for c in g.exterior.coords]))
    extra_rw = []
    main_ids = set(cfg['runway']['ends'])
    by_ref = {}
    for f in feats:
        if f['class'] == 'runway':
            by_ref.setdefault(f['source_tags'].get('ref', ''), []).append((proj(f['geometry']), f['source_tags']))
    for ref, parts in by_ref.items():
        ids = ref.split('/')
        if len(ids) != 2 or set(ids) & main_ids: continue
        cs = [c for g, _ in parts for c in g.coords]
        a0, b0 = max(((p, q) for p in cs for q in cs), key=lambda pq: math.dist(*pq))
        brg = (math.degrees(math.atan2(b0[0] - a0[0], b0[1] - a0[1])) + 360) % 360   # a0 → b0 istiqaməti
        first = ids[0] if abs(((int(ids[0].rstrip('LRC')) * 10 - brg) + 540) % 360 - 180) < 90 else ids[1]
        other = ids[1] if first == ids[0] else ids[0]
        extra_rw.append(dict(id=ref, width_m=float(parts[0][1].get('width', 45)),
                             ends={first: dict(zip(('lat', 'lon'), U(*a0))), other: dict(zip(('lat', 'lon'), U(*b0)))}))
    rw = cfg['runway']
    doc = {
        'icao': icao, 'name': cfg['name'], 'city': cfg['city'], 'elevation_m': cfg['elev'],
        'attribution': 'Airport data © OpenStreetMap contributors (via Overture Maps)',
        'notes': 'position = burun dayanma nöqtəsi (stop line); nose_heading = burnun baxdığı istiqamət, dərəcə, həqiqi şimaldan saat əqrəbi ilə. '
                 'taxi_out = stand-dan zolağa taksi marşrutu (lat, lon), açar = qalxış zolağının ucu. Yaradan: flight-simulator/tools/build_layouts.py',
        'runways': [dict(id=rw['id'], width_m=rw['width'], ends={k: dict(lat=v[0], lon=v[1]) for k, v in rw['ends'].items()})],
        'extra_runways': extra_rw,
        'aprons': apron_out,
        'taxiways': taxi_out,
        'buildings': bl_out,
        'default_departure': cfg['default_departure'],
        'stands': out_stands,
    }
    json.dump(doc, open(os.path.join(out_dir, icao + '.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    from collections import Counter
    print(icao, 'aprons', len(apron_out), 'taxiways', len(taxi_out), 'buildings', len(bl_out), 'extra runways', [r['id'] for r in extra_rw])
    print(icao, 'marşrutsuz:', [(x['id'], x['icao_code']) for x in out_stands if len(x['taxi_out']) < 2])
    print(icao, len(out_stands), 'stand', Counter(s['icao_code'] for s in out_stands), 'taxi routes', routes_ok)
    return doc, (P, apron, buildings, taxi, taken, stands)


if __name__ == '__main__':
    dbg = {}
    for icao, cfg in AIRPORTS.items():
        dbg[icao] = run(icao, cfg)
    if os.environ.get('PLOT'):
        import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
        for icao, (doc, (P, apron, buildings, taxi, taken, stands)) in dbg.items():
            fig, ax = plt.subplots(figsize=(14, 14))
            for g in ([apron] if apron.geom_type == 'Polygon' else apron.geoms): ax.fill(*g.exterior.xy, color='#ccc')
            for g in getattr(buildings, 'geoms', [buildings]):
                if g.geom_type == 'Polygon': ax.plot(*g.exterior.xy, 'b-', lw=.5)
            for g, t in taxi: ax.plot(*g.xy, 'y-', lw=.8)
            for fp, s in zip(taken, doc['stands']):
                ax.plot(*fp.exterior.xy, {'C': 'g-', 'E': 'm-', 'F': 'r-'}[s['icao_code']])
                n = P(s['position']['lon'], s['position']['lat']); ax.text(n[0], n[1], s['id'], fontsize=8)
                r = s['taxi_out'].get(doc['default_departure'])
                if r: ax.plot(*zip(*[P(lo, la) for la, lo in r]), 'k--', lw=.6)
            xs = [P(s['position']['lon'], s['position']['lat']) for s in doc['stands']]
            if xs:
                mx = sum(x for x, _ in xs) / len(xs); my = sum(y for _, y in xs) / len(xs)
                ax.set_xlim(mx - 900, mx + 900); ax.set_ylim(my - 900, my + 900)
            ax.set_aspect(1); plt.savefig(os.path.join(os.environ['PLOT'], icao + '_stands.png'), dpi=80)
