"""Bakı (UBBB) və Gəncə (UBBG) üçün aeroport həndəsəsini Overture Maps-dən endirir.
Overture-in "base/infrastructure" və "buildings" temaları OpenStreetMap-dən gəlir
(© OpenStreetMap contributors, ODbL).

İstifadə:  pip install pyarrow shapely && python3 fetch_overture.py OUT_DIR
Nəticə: OUT_DIR/infra.json və OUT_DIR/buildings.json (build_layouts.py bunları oxuyur).
"""
import json, sys, os
import pyarrow.dataset as ds, pyarrow.fs as pfs, pyarrow.compute as pc
from shapely import wkb

RELEASE = '2026-11-18.0'
BOXES = {'UBBB': (49.98, 40.44, 50.10, 40.51), 'UBBG': (46.28, 40.72, 46.36, 40.76)}
out_dir = sys.argv[1] if len(sys.argv) > 1 else '.'
fs = pfs.S3FileSystem(anonymous=True, region='us-west-2')

def grab(theme, typ, cols, keep):
    d = ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/theme={theme}/type={typ}/', filesystem=fs, format='parquet')
    res = {}
    for icao, (x0, y0, x1, y1) in BOXES.items():
        f = (pc.field('bbox', 'xmin') > x0) & (pc.field('bbox', 'xmax') < x1) & (pc.field('bbox', 'ymin') > y0) & (pc.field('bbox', 'ymax') < y1)
        rows = [r for r in d.to_table(filter=f, columns=cols).to_pylist() if keep(r)]
        for r in rows:
            r['geometry'] = wkb.loads(r['geometry']).__geo_interface__
            if 'source_tags' in r: r['source_tags'] = dict(r['source_tags'] or [])
        res[icao] = rows
        print(theme, icao, len(rows))
    return res

infra = grab('base', 'infrastructure', ['id', 'class', 'subtype', 'source_tags', 'geometry'], lambda r: r['subtype'] == 'airport')
blds = grab('buildings', 'building', ['id', 'class', 'names', 'geometry'], lambda r: True)
json.dump(infra, open(os.path.join(out_dir, 'infra.json'), 'w'), default=str)
json.dump(blds, open(os.path.join(out_dir, 'buildings.json'), 'w'), default=str)
