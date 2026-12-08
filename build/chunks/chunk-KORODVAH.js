function a(t,i,d){if(t.length!==i.length)return!1;let h=new Set(i.map(e=>e.id));return t.every(e=>{if(!h.has(e.id)||!e.measured?.width||!e.measured?.height)return!1;let r=d(e.id);return!!r&&Math.abs(r.width-e.measured.width)<=1&&Math.abs(r.height-e.measured.height)<=1})}export{a};
//# sourceMappingURL=chunk-KORODVAH.js.map
