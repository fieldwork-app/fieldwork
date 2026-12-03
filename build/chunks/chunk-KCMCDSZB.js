import{b as f,d as l}from"./chunk-KVTC42GV.js";import{a as m}from"./chunk-V3POH6IZ.js";import{p as d}from"./chunk-PX3HBJWH.js";var w="Nothing was measured. Measure the units that make it up, or draw an outline whose parts are separate.",v=()=>({type:"measure_area",params:{unit:"km2"}});function x(r,e,t){let o=m(e.boundary);if(o)throw new Error(`${o} ${w}`);let a=l(e.boundary,r.params.unit),n=`<${e.geometryId}>`,i=`<${e.areaId}>`,p=`<urn:fieldwork:run:${t}:computation:${r.id}>`,s=`<urn:fieldwork:run:${t}:measurement:${r.id}>`,u=`@prefix geo: <http://www.opengis.net/ont/geosparql#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix fw: <urn:fieldwork:>.
@prefix prov: <http://www.w3.org/ns/prov#>.
@prefix qudt: <http://qudt.org/schema/qudt/>.

# Computed in JavaScript; not an EYE inference.
${i} a geo:Feature, fw:StudyArea; geo:hasGeometry ${n}.
${n} a geo:Geometry;
  ${d(e.boundary)};
  geo:hasMetricArea "${a.squareMetres}"^^xsd:double.
${p} a fw:AreaComputation, prov:Activity;
  fw:studyArea ${i}; fw:inputGeometry ${n};
  prov:used ${i}, ${n}; prov:generated ${s};
  fw:method ${JSON.stringify(a.method)}.
${s} a fw:AreaMeasurement, prov:Entity, qudt:QuantityValue;
  fw:measuredGeometry ${n}; prov:wasGeneratedBy ${p};
  qudt:numericValue "${a.squareMetres}"^^xsd:double;
  qudt:unit <http://qudt.org/vocab/unit/M2>.
`,c=(e.areaFacts||"")+u;return{value:{...structuredClone(e),kind:"study-area",measurement:a,areaFacts:c},receipt:{nodeId:r.id,kind:"computation",input:u,facts:u,rules:"",conclusions:[],measurement:a,areaId:e.areaId,geometryId:e.geometryId}}}function q(r){return["Metric","Imperial"].map(e=>`<optgroup label="${e}">${Object.entries(f).filter(([,t])=>t.system===e).map(([t,o])=>`<option value="${t}" ${t===r?"selected":""}>${o.label}</option>`).join("")}</optgroup>`).join("")}export{w as a,v as b,x as c,q as d};
//# sourceMappingURL=chunk-KCMCDSZB.js.map
