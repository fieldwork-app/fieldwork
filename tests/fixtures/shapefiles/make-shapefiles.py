"""Made-up Shapefiles written by GDAL (pyogrio), for Fieldwork's Shapefile reader tests (gis-1, 2026-12-25)."""
import sys, os, zipfile, io, shutil, datetime
import numpy as np, geopandas as gpd
from shapely.geometry import Polygon, MultiPolygon, LineString, MultiLineString, Point
from pyproj import Transformer
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
sq = lambda x, y, d: [(x, y), (x+d, y), (x+d, y+d), (x, y+d), (x, y)]
def write(name, gdf, layer, drop=(), extra=None, **kw):
    tmp = os.path.join(out, '_'+name); shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
    gdf.to_file(os.path.join(tmp, layer+'.shp'), engine='pyogrio', **kw)
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
        for f in sorted(os.listdir(tmp)):
            if any(f.lower().endswith(e) for e in drop): continue
            z.write(os.path.join(tmp, f), f)
        for k, v in (extra or {}).items(): z.writestr(k, v)
    open(os.path.join(out, name+'.zip'), 'wb').write(buf.getvalue()); shutil.rmtree(tmp)
# 1. Health zones in UTM 36S, one with a hole, one of two islands, names with accents, UTF-8.
to = Transformer.from_crs(4326, 32736, always_xy=True)
utm = lambda ring: [to.transform(x, y) for x, y in ring]
zones = gpd.GeoDataFrame({'zone': ['Kigoma Sud', 'Île Nord', 'Butembo'], 'code': [101, 102, 103], 'pop': [12000.5, 800.0, 45000.25]},
  geometry=[Polygon(utm(sq(30, -1, .1)), [utm(sq(30.02, -.98, .02))[::-1]]),
            MultiPolygon([Polygon(utm(sq(30.2, -1, .05))), Polygon(utm(sq(30.3, -1, .05)))]),
            Polygon(utm(sq(30.4, -1, .1)))], crs=32736)
write('zones-utm36s', zones, 'zones', encoding='UTF-8')
# 2. Roads in WGS 84, a line and a two-part line.
roads = gpd.GeoDataFrame({'name': ['Main road', 'Track'], 'surface': ['paved', 'dirt']},
  geometry=[LineString([(30, -1), (30.1, -.95), (30.2, -.9)]), MultiLineString([[(30.3, -1), (30.35, -1)], [(30.4, -1), (30.4, -.9)]])], crs=4326)
write('roads-wgs84', roads, 'roads')
# 3. Facilities, points in WGS 84, with a date and a logical column.
fac = gpd.GeoDataFrame({'name': ['Clinic A', 'Hospital B'], 'opened': [datetime.date(2019, 3, 4), datetime.date(2021, 11, 30)], 'beds': [12, 140]},
  geometry=[Point(30.05, -0.95), Point(30.25, -0.97)], crs=4326)
write('facilities-wgs84', fac, 'facilities')
# 4. The zones again with no .prj: refused, never read as WGS 84.
write('zones-no-prj', zones.to_crs(4326), 'zones', drop=('.prj',))
# 5. A projection this reader does not convert (Web Mercator): refused by name.
write('zones-mercator', zones.to_crs(3857), 'zones')
# 6. Two layers in one zip: the zones and the roads.
buf = io.BytesIO()
with zipfile.ZipFile(buf, 'w') as z:
    for n in ('zones-utm36s', 'roads-wgs84'):
        with zipfile.ZipFile(os.path.join(out, n+'.zip')) as s:
            for i in s.infolist(): z.writestr('data/'+i.filename, s.read(i))
open(os.path.join(out, 'two-layers.zip'), 'wb').write(buf.getvalue())
for f in sorted(os.listdir(out)): print(f, os.path.getsize(os.path.join(out, f)))
