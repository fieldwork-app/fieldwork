/** THE EARTH'S SIZE, read from the kernel (kernel/src/earth.rs): the WGS84 ellipsoid, on which EPSG:4326 is defined
 *  (2026-12-02, gis-kernel-6; the practitioner: "Use WGS84 and MODIS keeps its sphere"). Until then about forty places
 *  carried their own figure: 111,320 or 111,195 m a degree, 110,540 or 110,570, a 6,371.0088 km sphere. A file on
 *  MODIS's sinusoidal grid keeps that grid's sphere (satellite-areas.ts), because the grid is defined on it.
 *
 *  Metres per degree here are local, at a latitude: right for converting a margin, a tolerance, a scale bar or a cell's
 *  size. A distance a result reports between two places is the geodesic one. */
import {kernelHere} from './kernel-handle.js';
import type {Position} from './types.js';

export const WGS84={a:6_378_137,f:1/298.257223563} as const;
/** Metres in a degree of longitude at latitude `lat`. */
export const metresEast=(lat:number):number=>kernelHere().earth_metres_per_degree(lat,0);
/** Metres in a degree of latitude at latitude `lat`. */
export const metresNorth=(lat:number):number=>kernelHere().earth_metres_per_degree(lat,1);
/** The area in m² of the latitude-longitude cell between `south` and `north`, `width` degrees wide, on the ellipsoid. */
export const cellAreaM2=(south:number,north:number,width:number):number=>kernelHere().earth_cell_area(south,north,width);
/** Metres between two nearby positions, by the metres per degree at the second's latitude: for tolerances and guides. */
export const nearbyMetres=(a:Readonly<Position>|readonly number[],b:Readonly<Position>|readonly number[]):number=>Math.hypot((a[0]!-b[0]!)*metresEast(b[1]!),(a[1]!-b[1]!)*metresNorth(b[1]!));
