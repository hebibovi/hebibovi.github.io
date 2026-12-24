"""Bakı və Gəncə şəhərləri üçün binaları (hündürlük/mərtəbə ilə) və park/meşə sahələrini Overture Maps-dən endirir.
Overture məlumatı OpenStreetMap-dən gəlir (© OpenStreetMap contributors, ODbL).
İstifadə: python3 fetch_city.py OUT_DIR   →  OUT_DIR/city_buildings.json, OUT_DIR/city_green.json
"""
import json, sys, os
import pyarrow.dataset as ds, pyarrow.fs as pfs, pyarrow.compute as pc
from shapely import wkb

RELEASE = '2026-11-18.0'
BOXES = {'BAK': (49.70, 40.30, 50.12, 40.52), 'GNJ': (46.28, 40.63, 46.42, 40.77)}
out = sys.argv[1] if len(sys.argv) > 1 else '.'
fs = pfs.S3FileSystem(anonymous=True, region='us-west-2')

def grab(theme, typ, cols, keep=lambda r: True):
    d = ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/theme={theme}/type={typ}/', filesystem=fs, format='parquet')
    res = {}
    for k, (x0, y0, x1, y1) in BOXES.items():
        f = (pc.field('bbox', 'xmin') > x0) & (pc.field('bbox', 'xmax') < x1) & (pc.field('bbox', 'ymin') > y0) & (pc.field('bbox', 'ymax') < y1)
        rows = []
        for r in d.to_table(filter=f, columns=cols).to_pylist():
            if not keep(r): continue
            g = wkb.loads(r['geometry'])
            rows.append({c: r[c] for c in cols if c != 'geometry'} | {'g': g.__geo_interface__})
        res[k] = rows
        print(theme, typ, k, len(rows), flush=True)
    return res

b = grab('buildings', 'building', ['height', 'num_floors', 'class', 'geometry'])
json.dump(b, open(os.path.join(out, 'city_buildings.json'), 'w'), default=str)
g = grab('base', 'land_use', ['subtype', 'class', 'geometry'], lambda r: r['subtype'] in ('park', 'recreation', 'horticulture') or r['class'] in ('park', 'garden', 'forest', 'grass', 'cemetery', 'orchard', 'vineyard'))
c = grab('base', 'land_cover', ['subtype', 'geometry'], lambda r: r['subtype'] in ('forest', 'shrub', 'grass'))
for k in g: g[k] += c[k]
json.dump(g, open(os.path.join(out, 'city_green.json'), 'w'), default=str)
