"""Bakı və Gəncə üçün yolları (Overture transportation/segment) endirir.
Məlumat OpenStreetMap-dən gəlir (© OpenStreetMap contributors, ODbL).
İstifadə: python3 fetch_roads.py OUT_DIR  →  OUT_DIR/city_roads.json
"""
import json, sys, os
import pyarrow.dataset as ds, pyarrow.fs as pfs, pyarrow.compute as pc
from shapely import wkb

RELEASE = '2026-11-18.0'
BOXES = {'BAK': (49.70, 40.30, 50.12, 40.52), 'GNJ': (46.28, 40.63, 46.42, 40.77)}
KEEP = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'pedestrian'}
out = sys.argv[1] if len(sys.argv) > 1 else '.'
fs = pfs.S3FileSystem(anonymous=True, region='us-west-2')
d = ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/theme=transportation/type=segment/', filesystem=fs, format='parquet')
res = {}
for k, (x0, y0, x1, y1) in BOXES.items():
    f = (pc.field('bbox', 'xmin') > x0) & (pc.field('bbox', 'xmax') < x1) & (pc.field('bbox', 'ymin') > y0) & (pc.field('bbox', 'ymax') < y1) & (pc.field('subtype') == 'road')
    rows = []
    for r in d.to_table(filter=f, columns=['class', 'geometry']).to_pylist():
        if r['class'] not in KEEP: continue
        rows.append({'c': r['class'], 'p': [[round(x, 6), round(y, 6)] for x, y in wkb.loads(r['geometry']).coords]})
    res[k] = rows
    print(k, len(rows), flush=True)
json.dump(res, open(os.path.join(out, 'city_roads.json'), 'w'))
