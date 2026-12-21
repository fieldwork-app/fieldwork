import source from '../examples/john-snow/points.json';
import type {Workflow,WorkflowNode,PointFeature} from './types.js';
import type {EvidenceReference} from './evidence.js';

const ref=(id:string,title:string,url:string,role:EvidenceReference['role'],notes:string):EvidenceReference=>({id,kind:'url',title,url,role,notes,authors:'PHI Case Studies',published:'',locator:'Pinned source checkout',addedAt:'2026-10-07T00:00:00.000Z',modifiedAt:'2026-10-07T00:00:00.000Z'});
const sourceUrl='https://github.com/PHI-Case-Studies/1854-Cholera-Outbreak-London-Advanced-2/blob/d1b56c135b0fab2f470b837a51e6777dfc20b286/data/cholera_deaths.csv';
const notebookUrl='https://git.cdc.gov/jupyterlite/2026-Map-Encryption-Library';
export function geoprivacyExample():Workflow{
  const nodes:WorkflowNode[]=[
    {id:'study',type:'study_area',x:20,y:20,params:{source:'drawn',label:'Soho display extent (illustrative)',selectionMode:'bbox',geometry:{type:'Polygon',coordinates:[[[-.147,51.508],[-.126,51.508],[-.126,51.518],[-.147,51.518],[-.147,51.508]]]}}},
    {id:'locations',type:'point_input',x:20,y:210,params:{label:'Private source: 250 death locations',data:{type:'FeatureCollection',features:structuredClone(source.deaths) as PointFeature[]},sourceInfo:{format:'CSV',url:sourceUrl,description:'250 locations; DEATHS counts sum to 489. Classroom historical data; private input in this exercise.'}},references:[ref('cholera-source','Cholera deaths CSV',sourceUrl,'data','Historical source locations and counts.')]},
    {id:'pumps',type:'point_input',x:20,y:540,params:{label:'Eight historical pump locations',data:{type:'FeatureCollection',features:structuredClone(source.pumps) as PointFeature[]},sourceInfo:{format:'CSV',url:sourceUrl.replace('cholera_deaths.csv','pumps.csv'),description:'Eight pump points used as geographic context, not evidence of historical pump use.'}},references:[ref('pumps-source','Pump locations CSV',sourceUrl.replace('cholera_deaths.csv','pumps.csv'),'data','Historical pump positions for map context.')]},
    {id:'before-map',type:'map_output',x:330,y:15,params:{label:'BEFORE · private source map',inputMode:'spatial'}},
    {id:'before-table',type:'table_output',x:330,y:245,params:{label:'BEFORE · private source table',inputMode:'spatial'}},
    {id:'move',type:'donut_geomask',x:330,y:450,params:{label:'Donut geomasking',innerM:50,outerM:125,seed:42,drawMoves:true},references:[ref('donut-notebook','Donut geomasking notebook',notebookUrl+'/-/blob/948eeda/00a-donut-geomasking.ipynb','method','Educational adaptation. Seeded browser PRNG is not cryptographic; no anonymity guarantee.')]},
    {id:'after-move-map',type:'map_output',x:640,y:290,params:{label:'AFTER · moved points map',inputMode:'spatial'}},
    {id:'after-move-table',type:'table_output',x:640,y:500,params:{label:'AFTER · moved points table',inputMode:'spatial'}},
    {id:'original-center',type:'mean_center',x:940,y:35,params:{label:'Original mean center',zone:30,hemisphere:'north'}},
    {id:'moved-center',type:'mean_center',x:940,y:505,params:{label:'Moved mean center',zone:30,hemisphere:'north'}},
    // THE COMPARISON FROM ITS PARTS (2026-11-30, Compare point sets retired; docs/audits/compare-point-sets-retirement.md):
    // how far the mean centre moved and each centre's nearest pump, one Measure distance each, stacked into one table.
    // How far each point moved is stated by the donut step, the only one that knows which moved point is whose.
    {id:'centre-shift',type:'measure_distance',x:1240,y:40,params:{label:'How far the mean centre moved',unit:'metres'},references:[ref('donut-evaluation','Donut geomasking evaluation notebook',notebookUrl+'/-/blob/948eeda/00b-donut-geomasking-evaluation.ipynb','method','Adapted mean-center comparison; unweighted projected location means and pump context, not a privacy test.')]},
    {id:'original-pump',type:'measure_distance',x:1240,y:300,params:{label:'Original mean center to the nearest pump',unit:'metres'}},
    {id:'moved-pump',type:'measure_distance',x:1240,y:560,params:{label:'Moved mean center to the nearest pump',unit:'metres'}},
    {id:'distances',type:'append_rows',x:1540,y:560,params:{label:'The three distances',tableCount:3}},
    // THE COMPARISON SHOWN AS A MAP AND A TABLE (2026-11-20, Comparison map retired into Map): the original and moved
    // points, their mean centres and the pumps as point layers, and the distances measured.
    {id:'comparison-map',type:'map_output',x:1540,y:200,params:{label:'PRIVATE · original vs moved centers',pointInputCount:5}},
    {id:'comparison-distances',type:'table_output',x:1840,y:560,params:{label:'PRIVATE · how far the centres moved'}},
    // THE DISPLACEMENT MATRIX (2026-12-20; the practitioner: the gallery compiles the worked examples' figures, so the
    // matrix is built here on the example's own points, not on made-up homes): each address's distance from every moved
    // point, one row a pair, drawn as a heat map in the layers' order. Its own on the diagonal: where a column's lightest
    // cell is on the diagonal, that moved point's nearest address is its own. 250 by 250 is 62,500 pairs, inside the
    // table limit.
    //
    // A POINT HERE IS AN ADDRESS, NOT A DEATH (the practitioner, 2026-12-21: *"It's not 250 deaths but 250 houses with
    // deaths"*). Snow recorded 489 deaths at 250 addresses, 1 to 15 at each, which is what `john-snow.ts` says of the
    // same points; what the donut moves is a house, and calling a moved point a death states a count the data does not
    // carry.
    {id:'matrix',type:'measure_distance',x:1540,y:820,params:{label:'Each address to every moved point',unit:'metres',every:true}},
    {id:'matrix-chart',type:'chart_output',x:1840,y:820,params:{label:'PRIVATE · displacement matrix',figure:'heatmap',
      points:{rows:'point',along:'candidate',listed:true},chartTitle:'How far each address is from every point the donut moved, in metres'}},
    {id:'group',type:'aggregate_points_to_h3_cell',x:330,y:665,params:{label:'H3 cell aggregation',resolution:9,minOccupancy:2},references:[ref('hex-notebook','Hex grid binning notebook',notebookUrl+'/-/blob/948eeda/00c-hex-grid-binning.ipynb','method','H3 cells and minimum occupancy; occupancy does not ensure anonymity.')]},
    {id:'after-group-map',type:'map_output',x:640,y:680,params:{label:'AFTER · H3 cells map',inputMode:'polygons',presentation:'plot'}},
    {id:'after-group-table',type:'table_output',x:640,y:915,params:{label:'AFTER · H3 cells table',inputMode:'polygons'}}
  ];
  const edge=(from:string,to:string,port:string)=>({id:`${from}-${to}-${port}`,from,to,port});
  return {schema:'fieldwork/workflow/1',exampleId:'snow-geoprivacy',name:'John Snow · geoprivacy transformations',nodes,edges:[edge('study','before-map','area'),edge('locations','before-map','points'),edge('locations','before-table','points'),edge('locations','move','points'),edge('study','after-move-map','area'),edge('move','after-move-map','points'),edge('move','after-move-table','points'),edge('locations','original-center','points'),edge('move','moved-center','points'),edge('original-center','centre-shift','points'),edge('moved-center','centre-shift','candidates'),edge('original-center','original-pump','points'),edge('pumps','original-pump','candidates'),edge('moved-center','moved-pump','points'),edge('pumps','moved-pump','candidates'),edge('centre-shift','distances','records'),edge('original-pump','distances','records_2'),edge('moved-pump','distances','records_3'),edge('study','comparison-map','area'),edge('locations','comparison-map','points'),edge('move','comparison-map','points_2'),edge('original-center','comparison-map','points_3'),edge('moved-center','comparison-map','points_4'),edge('pumps','comparison-map','points_5'),edge('distances','comparison-distances','table'),edge('locations','matrix','points'),edge('move','matrix','candidates'),edge('matrix','matrix-chart','records'),edge('locations','group','points'),edge('group','after-group-map','polygons'),edge('group','after-group-table','polygons')]};
}
