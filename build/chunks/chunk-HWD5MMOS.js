var u="#8a9a8f",e={thin:1.2,medium:2,thick:3.5};function h(t={}){let o=e[t.width??"thin"]??e.thin,d=o/e.thin,i=/^#[0-9a-f]{6}$/i.test(t.colour??"")?t.colour.toLowerCase():u,n=t.line??"dashed";return{colour:i,width:o,dash:n==="solid"?null:n==="dotted"?[0,o*2.5]:[6*d,4*d],cap:n==="dotted"?"round":"butt",shade:t.shade?.12:0}}export{u as a,h as b};
//# sourceMappingURL=chunk-HWD5MMOS.js.map
