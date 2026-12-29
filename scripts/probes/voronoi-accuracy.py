# Usage: python -I scripts/probes/voronoi-accuracy.py (pyproj and numpy; the lab's .venv has both)
# Voronoi catchments' 50 km, measured for what it could protect: Euclidean nearest site in one UTM zone against the
# geodesic nearest site on WGS84 (pyproj's Geod, Karney). 100 sites, 20,000 places, extents centred on the zone's
# central meridian and against its edge. Deterministic.
import numpy as np, pyproj
geod=pyproj.Geod(ellps='WGS84')
def run(lon0,lat0,km,zone,south,seed=1):
    utm=pyproj.Transformer.from_crs('EPSG:4326',f'+proj=utm +zone={zone} {"+south " if south else ""}+datum=WGS84 +units=m +no_defs',always_xy=True)
    rng=np.random.default_rng(seed)
    dlat=km/111.0; dlon=km/(111.32*np.cos(np.radians(lat0)))
    def pts(n):return np.column_stack([lon0+(rng.random(n)-.5)*dlon, lat0+(rng.random(n)-.5)*dlat])
    S=pts(100); P=pts(20000)
    sx,sy=utm.transform(S[:,0],S[:,1]); px,py=utm.transform(P[:,0],P[:,1])
    e=((px[:,None]-sx[None,:])**2+(py[:,None]-sy[None,:])**2)
    eu=e.argmin(1)
    g=np.empty((len(P),len(S)))
    for j in range(len(S)):
        _,_,d=geod.inv(P[:,0],P[:,1],np.full(len(P),S[j,0]),np.full(len(P),S[j,1])); g[:,j]=d
    ge=g.argmin(1)
    diff=eu!=ge
    extra=g[np.arange(len(P)),eu]-g[np.arange(len(P)),ge]
    return diff.sum(), extra.max(), (extra/g[np.arange(len(P)),ge]).max()
print('extent_km placement places_assigned_differently_of_20000 worst_extra_m worst_extra_pct')
for km in (50,100,200,400,800,1200):
    for label,lon0 in (('centred',27.0),('at the zone edge',27.0+6-(km/2)/(111.32*np.cos(np.radians(3.5))))):
        if lon0<27.0: continue
        n,m,p=run(lon0,3.5,km,35,False)
        print(km,label,n,round(m,2),round(100*p,4))
