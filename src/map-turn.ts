import L from 'leaflet';
import {geometryExtent} from './study-area.js';
import type {Boundary} from './types.js';

/** A LEAFLET MAP ACROSS 180° (gis-8's interactive half, 0.237; the antimeridian audit: "The two sides of an area across
 *  180° are drawn at the two edges of the world, and a fit shows the whole world"). The static map carries every
 *  longitude west of a study area's extent a whole turn on (`staticMapFrame`, 0.236). A Leaflet map does the same by
 *  its coordinate system, not layer by layer: every layer it draws is placed through `latLngToPoint`, so turning there
 *  turns the boundary, the parts, the points, the lines and the images alike, and a layer added later cannot be missed.
 *  The basemap's tiles are asked for by column, which Leaflet wraps into the world's, so they need nothing.
 *
 *  Judged on the study area alone, as the static map judges it: a world map or a spread of points is drawn as before. */

/** The longitude a map turns at: the study area's west where its extent crosses 180° (west greater than east, as
 *  RFC 7946 writes it); undefined otherwise. */
export function turnOf(boundary:Boundary|undefined|null):number|undefined{
  if(!boundary)return undefined;
  const [west,,east]=geometryExtent(boundary);
  return west>east?west:undefined;
}

/** THE TILE COLUMNS, WRAPPED INTO THE WORLD'S (found 2026-12-25 by the test that fetches a basemap across 180°: every
 *  tile was asked for at column NaN). A tile layer works out the columns it wraps into by placing longitudes −180° and
 *  180°, and on a turned map −180° is carried a turn on to 180°: the range is empty and every column divides by its
 *  width, zero. On a turned map the range is taken instead from the world's pixel bounds, which no longitude moves.
 *  `_resetGrid` and `_wrapX` are Leaflet 1.9's own; the test above fails if a later Leaflet renames them. */
/** A plain property, not a symbol: `L.Util.extend` copies with `for…in`, which skips symbols, and lost it once. */
const TURNED='fieldworkTurned';
function wrapTilesOnTurnedMaps():void{
  const proto=L.GridLayer.prototype as unknown as {[TURNED]?:true;_resetGrid:()=>void};
  if(proto[TURNED])return;
  proto[TURNED]=true;
  const reset=proto._resetGrid;
  proto._resetGrid=function(this:L.GridLayer&{_map:L.Map;_tileZoom:number;_wrapX?:[number,number]}){
    reset.call(this);
    if(!this._wrapX||!(this._map.options.crs as {[TURNED]?:true})[TURNED])return;
    const world=this._map.getPixelWorldBounds(this._tileZoom),size=this.getTileSize();
    this._wrapX=[Math.floor(world.min!.x/size.x),Math.ceil(world.max!.x/size.x)];
  };
}

/** Web Mercator, with every longitude west of `turn` carried a whole turn on before it is placed. */
export function turnedCrs(turn:number):L.CRS{
  wrapTilesOnTurnedMaps();
  const base=L.CRS.EPSG3857;
  const on=(latlng:L.LatLngExpression):L.LatLng=>{const p=L.latLng(latlng);return p.lng<turn?L.latLng(p.lat,p.lng+360,p.alt):p;};
  return L.Util.extend({},base,{
    latLngToPoint:(latlng:L.LatLngExpression,zoom:number)=>base.latLngToPoint(on(latlng),zoom),
    project:(latlng:L.LatLngExpression)=>base.project(on(latlng)),
    [TURNED]:true,
  }) as L.CRS;
}

/** THE BOUNDS A FIT ASKS FOR, turned. Leaflet's own bounds are the least and greatest longitude as stored, which for
 *  parts either side of 180° is the whole world; these take each vertex as the map places it. */
export function turnedBounds(layer:L.Layer,turn:number):L.LatLngBounds{
  const bounds=L.latLngBounds([]);
  const add=(p:L.LatLng)=>bounds.extend(L.latLng(p.lat,p.lng<turn?p.lng+360:p.lng));
  const each=(value:unknown):void=>{
    if(Array.isArray(value)){for(const v of value)each(v);return;}
    if(value instanceof L.LatLng)add(value);
  };
  const visit=(l:L.Layer):void=>{
    if(l instanceof L.LayerGroup){l.eachLayer(visit);return;}
    const shape=l as unknown as {getLatLng?:()=>L.LatLng;getLatLngs?:()=>unknown;getBounds?:()=>L.LatLngBounds};
    if(shape.getLatLng)add(shape.getLatLng());
    else if(shape.getLatLngs)each(shape.getLatLngs());
    else if(shape.getBounds){const b=shape.getBounds();if(b.isValid()){add(b.getSouthWest());add(b.getNorthEast());}}
  };
  visit(layer);
  return bounds;
}
