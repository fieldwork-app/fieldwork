"""Measure gis-4 (centre-of-cell zonal attribution) and gis-3 (planar CRS84 edges against geodesics) on the
boundaries sibling repo. Run with the validation lab's environment: python -I cells-and-edges.py ../boundaries cells-and-edges.json"""
import json, math, sys, glob, csv
from pathlib import Path
import numpy as np
import shapely
from shapely.geometry import shape, box
from pyproj import Geod

root = Path(sys.argv[1]); out = Path(sys.argv[2])
G = Geod(ellps='WGS84')
R2 = 6371007.181 ** 2  # authalic radius, for cell areas

def units(level):
    feats = []
    for p in sorted(glob.glob(str(root / level / 'parts' / '*.geojson'))):
        for f in json.load(open(p))['features']:
            feats.append((f['properties'].get('shapeID') or f['properties'].get('shapeName'), shape(f['geometry'])))
    return feats

def cell_area(lat_s, lat_n, dlon):
    return R2 * math.radians(dlon) * (math.sin(math.radians(lat_n)) - math.sin(math.radians(lat_s)))

def geod_area(g):
    return abs(G.geometry_area_perimeter(g)[0])

SIZES = {'1 km (0.008333°)': 1 / 120, 'CHIRPS 0.05°': 0.05, '0.1°': 0.1, 'ERA5 0.25°': 0.25}

def gis4(feats):
    res = {}
    for name, d in SIZES.items():
        zero = []; rel = []
        for uid, g in feats:
            w, s, e, n = g.bounds
            c0 = math.floor((w + 180) / d); c1 = math.ceil((e + 180) / d)
            r0 = math.floor((90 - n) / d); r1 = math.ceil((90 - s) / d)
            xs = -180 + (np.arange(c0, c1) + 0.5) * d; ys = 90 - (np.arange(r0, r1) + 0.5) * d
            X, Y = np.meshgrid(xs, ys)
            shapely.prepare(g); inside = shapely.intersects_xy(g, X.ravel(), Y.ravel()) if X.size else np.zeros(0, bool)
            true = geod_area(g)
            if not inside.any():
                zero.append(true / 1e6); continue
            lat = Y.ravel()[inside]
            got = sum(cell_area(y - d / 2, y + d / 2, d) for y in lat)
            rel.append(abs(got - true) / true)
        rel = np.array(rel) if rel else np.array([0.0])
        res[name] = {'units': len(feats), 'unitsWithNoCell': len(zero),
                     'shareWithNoCell': round(len(zero) / len(feats), 4),
                     'largestUnitWithNoCellKm2': round(max(zero), 2) if zero else None,
                     'areaErrorMedian': round(float(np.median(rel)), 4),
                     'areaErrorP95': round(float(np.quantile(rel, 0.95)), 4),
                     'unitsOver10pc': int((rel > 0.10).sum())}
    return res

def rings(g):
    for poly in getattr(g, 'geoms', [g]):
        yield poly.exterior.coords
        for i in poly.interiors: yield i.coords

def gis3(feats):
    dev = []; lengths = []
    for _, g in feats:
        for ring in rings(g):
            a = np.asarray(ring)
            lon1, lat1, lon2, lat2 = a[:-1, 0], a[1:, 0] * 0 + a[:-1, 1], a[1:, 0], a[1:, 1]
            lat1 = a[:-1, 1]
            az, _, L = G.inv(lon1, lat1, lon2, lat2)
            glon, glat, _ = G.fwd(lon1, lat1, az, L / 2)
            plon, plat = (lon1 + lon2) / 2, (lat1 + lat2) / 2
            _, _, d = G.inv(plon, plat, glon, glat)
            dev.append(d); lengths.append(L)
    dev = np.concatenate(dev); lengths = np.concatenate(lengths)
    return {'edges': int(dev.size), 'edgesOver1km': int((lengths > 1000).sum()), 'edgesOver10km': int((lengths > 10000).sum()),
            'longestEdgeKm': round(float(lengths.max()) / 1000, 1), 'maxDeviationM': round(float(dev.max()), 2),
            'edgesDeviatingOver1m': int((dev > 1).sum()), 'edgesDeviatingOver10m': int((dev > 10).sum()),
            'edgesDeviatingOver100m': int((dev > 100).sum())}

def boxes():
    rows = []
    for lat in (0, 30, 45, 60):
        for width in (1, 5, 10, 20):
            # the north edge of a drawn box, a parallel in CRS84, against the geodesic between its corners
            n = lat + 0.5
            lon1, lon2 = 0, width
            az, _, L = G.inv(lon1, n, lon2, n)
            glon, glat, _ = G.fwd(lon1, n, az, L / 2)
            _, _, d = G.inv(width / 2, n, glon, glat)
            rows.append({'latitude': n, 'widthDeg': width, 'edgeKm': round(L / 1000, 1), 'deviationM': round(float(d), 1)})
    return rows

result = {'boundaries': {}, 'drawnBoxes': boxes()}
for level in ('RWA/ADM2', 'COD/ADM2', 'USA/ADM2', 'BRA/ADM2'):
    f = units(level)
    result['boundaries'][level] = {'gis4': gis4(f), 'gis3': gis3(f)}
    print(level, len(f), flush=True)
out.write_text(json.dumps(result, indent=1, ensure_ascii=False))
