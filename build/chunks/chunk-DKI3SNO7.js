var d="6.9%",h=.16,s=r=>r/(2+2*r);function o(r,i,n){if(r.length!==i.length)return!1;let a=new Set(i.map(e=>e.id));return r.every(e=>{if(!a.has(e.id)||!e.measured?.width||!e.measured?.height)return!1;let t=n(e.id);return!!t&&Math.abs(t.width-e.measured.width)<=1&&Math.abs(t.height-e.measured.height)<=1})}export{d as a,h as b,s as c,o as d};
//# sourceMappingURL=chunk-DKI3SNO7.js.map
