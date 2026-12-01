import{b as l,d as w}from"./chunk-3XXI7CMF.js";import{j as d,p as m}from"./chunk-DBRQFDHS.js";var h=()=>({type:"measure_area",params:{unit:"km2"}});function A(r,e,t){let o=e.boundary;if(o?.type==="MultiPolygon"&&d(o.coordinates))throw new Error("One part of this outline lies inside another, as it was published, so its area would count that ground twice. Nothing was measured. Measure the units that make it up, or draw an outline whose parts are separate.");let a=w(e.boundary,r.params.unit),n=`<${e.geometryId}>`,i=`<${e.areaId}>`,p=`<urn:fieldwork:run:${t}:computation:${r.id}>`,s=`<urn:fieldwork:run:${t}:measurement:${r.id}>`,u=`@prefix geo: <http://www.opengis.net/ont/geosparql#>.
@prefix xsd: <http://www.w3.org/2001/XMLSchema#>.
@prefix fw: <urn:fieldwork:>.
@prefix prov: <http://www.w3.org/ns/prov#>.
@prefix qudt: <http://qudt.org/schema/qudt/>.

# Computed in JavaScript; not an EYE inference.
${i} a geo:Feature, fw:StudyArea; geo:hasGeometry ${n}.
${n} a geo:Geometry;
  ${m(e.boundary)};
  geo:hasMetricArea "${a.squareMetres}"^^xsd:double.
${p} a fw:AreaComputation, prov:Activity;
  fw:studyArea ${i}; fw:inputGeometry ${n};
  prov:used ${i}, ${n}; prov:generated ${s};
  fw:method ${JSON.stringify(a.method)}.
${s} a fw:AreaMeasurement, prov:Entity, qudt:QuantityValue;
  fw:measuredGeometry ${n}; prov:wasGeneratedBy ${p};
  qudt:numericValue "${a.squareMetres}"^^xsd:double;
  qudt:unit <http://qudt.org/vocab/unit/M2>.
`,c=(e.areaFacts||"")+u;return{value:{...structuredClone(e),kind:"study-area",measurement:a,areaFacts:c},receipt:{nodeId:r.id,kind:"computation",input:u,facts:u,rules:"",conclusions:[],measurement:a,areaId:e.areaId,geometryId:e.geometryId}}}function v(r){return["Metric","Imperial"].map(e=>`<optgroup label="${e}">${Object.entries(l).filter(([,t])=>t.system===e).map(([t,o])=>`<option value="${t}" ${t===r?"selected":""}>${o.label}</option>`).join("")}</optgroup>`).join("")}export{h as a,A as b,v as c};
//# sourceMappingURL=chunk-GQTMB543.js.map
