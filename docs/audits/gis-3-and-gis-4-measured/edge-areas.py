"""Area of each unit with its edges read as geodesics (Fieldwork's polygonAreaM2) against the edges read as straight in
lon/lat (RFC 7946), the latter by densifying each edge along lon/lat to 1 km and taking the geodesic area of that."""
import json,sys,glob,math
from pathlib import Path
import numpy as np, shapely
from shapely.geometry import shape, box
from pyproj import Geod
G=Geod(ellps='WGS84');root=Path(sys.argv[1])
def area(g):return abs(G.geometry_area_perimeter(g)[0])
def straight(g):return area(shapely.segmentize(g,0.009))  # about 1 km of latitude
out={}
for level in ('RWA/ADM2','COD/ADM2','USA/ADM2','BRA/ADM2'):
  rel=[]
  for p in sorted(glob.glob(str(root/level/'parts'/'*.geojson'))):
    for f in json.load(open(p))['features']:
      g=shape(f['geometry']);a=area(g);rel.append(abs(straight(g)-a)/a)
  rel=np.array(rel);out[level]={'units':len(rel),'median':float(np.median(rel)),'p95':float(np.quantile(rel,.95)),'max':float(rel.max()),'over1pc':int((rel>.01).sum()),'over0.1pc':int((rel>.001).sum())}
  print(level,out[level],flush=True)
bx=[]
for lat in (0,30,45,60):
  for w in (1,5,10,20):
    g=box(0,lat,w,lat+1);a=area(g);s=straight(g);bx.append({'south':lat,'widthDeg':w,'geodesicKm2':round(a/1e6),'straightKm2':round(s/1e6),'rel':round((a-s)/s,5)})
print(json.dumps(bx));out['boxes']=bx
json.dump(out,open(sys.argv[2],'w'),indent=1)
