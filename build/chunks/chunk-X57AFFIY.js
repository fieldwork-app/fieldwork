import{a as s}from"./chunk-6PLPRTPI.js";import{b as f}from"./chunk-5YQI3WLW.js";function a(r){let t=r;if(typeof t.dataRef!="string"||!("data"in t))return r;let{data:o,...n}=t;return n}function w(r){let t=n=>`<urn:fieldwork:canvas:node:${encodeURIComponent(n)}>`,o=`@prefix fw: <urn:fieldwork:>.
@prefix prov: <http://www.w3.org/ns/prov#>.
@prefix dct: <http://purl.org/dc/terms/>.
`;for(let n of r.nodes){let e=s.widgets.find(i=>i.nodeType===n.type);if(!e)throw new Error(`No semantic widget registration for ${n.type}`);let d=e.releases.find(i=>i.version===e.currentVersion);o+=`${t(n.id)} a fw:CanvasNodePlan, prov:Plan; dct:identifier ${JSON.stringify(n.id)}; fw:nodeType ${JSON.stringify(n.type)}; fw:widget <${e.id}>; fw:catalogVersion ${JSON.stringify(e.currentVersion)}; fw:catalogDigest ${JSON.stringify(d.sha256)}; fw:widgetDefinitionSource ${JSON.stringify(f)}; fw:configuration ${JSON.stringify(JSON.stringify(a(n.params)))}.
<${e.id}> a fw:WidgetDefinition.
`}for(let n of r.edges)o+=`<urn:fieldwork:canvas:edge:${encodeURIComponent(n.id)}> a fw:CanvasConnection; fw:fromPlan ${t(n.from)}; fw:toPlan ${t(n.to)}; fw:inputPort ${JSON.stringify(n.port)}.
`;return o}export{w as a};
//# sourceMappingURL=chunk-X57AFFIY.js.map
