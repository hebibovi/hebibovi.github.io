"""Kiçik şəhərlər (binalar, yaşıllıq, yollar) və bütün region üçün daxili sular (göl, su anbarı, çay) — Overture Maps.
Məlumat OpenStreetMap-dən gəlir (© OpenStreetMap contributors, ODbL).
İstifadə: python3 fetch_world.py OUT_DIR  →  city_buildings.json, city_green.json, city_roads.json, water.json
"""
import json, sys, os
import pyarrow.dataset as ds, pyarrow.fs as pfs, pyarrow.compute as pc
from shapely import wkb

RELEASE = '2026-11-18.0'
BOXES = {'SGT': (49.56, 40.55, 49.72, 40.64), 'NAJ': (45.36, 39.17, 45.48, 39.25), 'LLK': (48.80, 38.71, 48.89, 38.79),
         'GBB': (47.82, 40.96, 47.88, 41.01), 'ZTU': (46.61, 41.60, 46.67, 41.66), 'MNG': (46.99, 40.73, 47.10, 40.80), 'SHK': (47.15, 41.17, 47.21, 41.22)}
REGION = (44.8, 38.4, 51.4, 42.3)
KEEP = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'pedestrian'}
out = sys.argv[1] if len(sys.argv) > 1 else '.'
fs = pfs.S3FileSystem(anonymous=True, region='us-west-2')
def dset(theme, typ): return ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/theme={theme}/type={typ}/', filesystem=fs, format='parquet')
def inbox(b):
    x0, y0, x1, y1 = b
    return (pc.field('bbox', 'xmin') > x0) & (pc.field('bbox', 'xmax') < x1) & (pc.field('bbox', 'ymin') > y0) & (pc.field('bbox', 'ymax') < y1)
def grab(theme, typ, cols, keep=lambda r: True, extra=None):
    d = dset(theme, typ); res = {}
    for k, b in BOXES.items():
        f = inbox(b) if extra is None else inbox(b) & extra
        rows = []
        for r in d.to_table(filter=f, columns=cols).to_pylist():
            if not keep(r): continue
            rows.append({c: r[c] for c in cols if c != 'geometry'} | {'g': wkb.loads(r['geometry']).__geo_interface__})
        res[k] = rows; print(theme, typ, k, len(rows), flush=True)
    return res
what = sys.argv[2] if len(sys.argv) > 2 else 'all'
if what in ('all', 'water'):
    d = dset('base', 'water'); x0, y0, x1, y1 = REGION
    f = (pc.field('bbox', 'xmax') > x0) & (pc.field('bbox', 'xmin') < x1) & (pc.field('bbox', 'ymax') > y0) & (pc.field('bbox', 'ymin') < y1)
    rows = []
    for r in d.to_table(filter=f, columns=['subtype', 'class', 'geometry']).to_pylist():
        rows.append({'s': r['subtype'], 'c': r['class'], 'g': wkb.loads(r['geometry']).__geo_interface__})
    print('water', len(rows), flush=True)
    json.dump(rows, open(os.path.join(out, 'water.json'), 'w'))
if what in ('all', 'city'):
    b = grab('buildings', 'building', ['height', 'num_floors', 'class', 'geometry'])
    json.dump(b, open(os.path.join(out, 'city_buildings.json'), 'w'), default=str)
    g = grab('base', 'land_use', ['subtype', 'class', 'geometry'], lambda r: r['subtype'] in ('park', 'recreation', 'horticulture') or r['class'] in ('park', 'garden', 'forest', 'grass', 'cemetery', 'orchard', 'vineyard'))
    c = grab('base', 'land_cover', ['subtype', 'geometry'], lambda r: r['subtype'] in ('forest', 'shrub', 'grass'))
    for k in g: g[k] += c[k]
    json.dump(g, open(os.path.join(out, 'city_green.json'), 'w'), default=str)
    d = dset('transportation', 'segment'); res = {}
    for k, b in BOXES.items():
        rows = []
        for r in d.to_table(filter=inbox(b) & (pc.field('subtype') == 'road'), columns=['class', 'geometry']).to_pylist():
            if r['class'] not in KEEP: continue
            rows.append({'c': r['class'], 'p': [[round(x, 6), round(y, 6)] for x, y in wkb.loads(r['geometry']).coords]})
        res[k] = rows; print('roads', k, len(rows), flush=True)
    json.dump(res, open(os.path.join(out, 'city_roads.json'), 'w'))
