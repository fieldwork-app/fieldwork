/** A CANVAS REDRAW AFTER ITS MAP IS GONE (0.217). Leaflet's canvas renderer deletes its drawing context when its map is
 *  removed, and cancels the redraw it had asked for; a redraw that still arrives then throws "Cannot read properties of
 *  undefined (reading 'clearRect')". Found in the 0.217 gate on the study area dialog, applied twice in quick
 *  succession, and passing alone eight times out of eight: a teardown race. Configure…'s preview had met it before and
 *  moved to SVG (catchment-map.ts). A renderer with nothing to draw on now draws nothing. Applied once, to Leaflet's
 *  own prototype, so every canvas in the application has it. */
type CanvasProto={_redraw:(this:{_ctx?:unknown;_redrawRequest?:unknown})=>void;_fieldworkGuarded?:true};
export function guardCanvasRedraw(leaflet:{Canvas:{prototype:unknown}}):void{
  const proto=leaflet.Canvas.prototype as CanvasProto;
  if(proto._fieldworkGuarded)return;
  const redraw=proto._redraw;
  proto._redraw=function(){if(!this._ctx){this._redrawRequest=null;return;}redraw.call(this);};
  proto._fieldworkGuarded=true;
}
