function u(g){let r=String(g),s=/^(-?)(\d)(?:\.(\d+))?e([+-]\d+)$/.exec(r);if(!s)return r;let[,i,c,d="",o]=s,n=c+(d??""),t=Number(o);if(t<0)return`${i}0.${"0".repeat(-t-1)}${n}`;let e=t+1;return i+(n.length<=e?n+"0".repeat(e-n.length):`${n.slice(0,e)}.${n.slice(e)}`)}export{u as a};
//# sourceMappingURL=chunk-KLZ6YIH5.js.map
