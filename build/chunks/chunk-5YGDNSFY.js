function a(e){let r=e.Canvas.prototype;if(r._fieldworkGuarded)return;let t=r._redraw;r._redraw=function(){if(!this._ctx){this._redrawRequest=null;return}t.call(this)},r._fieldworkGuarded=!0}export{a};
//# sourceMappingURL=chunk-5YGDNSFY.js.map
