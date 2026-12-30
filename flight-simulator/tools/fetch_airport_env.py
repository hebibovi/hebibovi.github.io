"""Aeroport ətrafı real obyektlər: giriş yolları, parkinqlər, hasarlar, ərazi sərhədi (© OpenStreetMap contributors ODbL, Overture Maps).
İstifadə: pip install pyarrow shapely && python3 fetch_airport_env.py OUT_DIR   →  OUT_DIR/env_raw.json  (build_airport_env.py oxuyur)
"""
import json, sys, os, glob
from concurrent.futures import ThreadPoolExecutor
import pyarrow.dataset as ds, pyarrow.fs as pfs, pyarrow.compute as pc
from shapely import wkb
RELEASE = '2026-11-18.0'
out = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__))
fs = pfs.S3FileSystem(anonymous=True, region='us-west-2')
BOX = {}
for f in glob.glob(os.path.join(here, '..', 'assets', 'airports', '????.json')):
    d = json.load(open(f)); P = [(e['lat'], e['lon']) for r in d['runways'] + d.get('extra_runways', []) for e in r['ends'].values()] + [q for b in d['buildings'] for q in b['poly']]
    la = [p[0] for p in P]; lo = [p[1] for p in P]
    BOX[os.path.basename(f)[:4]] = (min(lo) - .012, min(la) - .009, max(lo) + .012, max(la) + .009)

def grab(job):
    icao, theme, typ, cols, filt = job; x0, y0, x1, y1 = BOX[icao]
    d = ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/theme={theme}/type={typ}/', filesystem=fs, format='parquet')
    f = (pc.field('bbox', 'xmin') < x1) & (pc.field('bbox', 'xmax') > x0) & (pc.field('bbox', 'ymin') < y1) & (pc.field('bbox', 'ymax') > y0)
    R = []
    for r in d.to_table(filter=f, columns=cols).to_pylist():
        if not filt(r): continue
        r['geometry'] = wkb.loads(r['geometry']).__geo_interface__; R.append(r)
    print(icao, typ, len(R), flush=True); return icao, typ, R
jobs = []
for k in sorted(BOX):
    jobs.append((k, 'transportation', 'segment', ['id', 'class', 'subtype', 'geometry'], lambda r: r['subtype'] == 'road'))
    jobs.append((k, 'base', 'infrastructure', ['id', 'class', 'subtype', 'geometry'], lambda r: r['class'] in ('parking', 'fence', 'wall', 'international_airport', 'airport', 'aerodrome', 'regional_airport', 'municipal_airport', 'private_airport', 'military_airport', 'bridge') or r['subtype'] in ('barrier',)))
res = {}
with ThreadPoolExecutor(6) as ex:
    for icao, typ, R in ex.map(grab, jobs): res.setdefault(icao, {})[typ] = R
json.dump(res, open(os.path.join(out, 'env_raw.json'), 'w'), default=str)
