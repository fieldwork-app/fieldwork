import type {Workflow,WorkflowNode} from './types.js';
import {basemapOf,BASEMAP_LABELS} from './basemaps.js';
import {keptIsReduced} from './raster-workflow.js';
import {deviceCopyOf} from './remote-table.js';

/** WHAT IN A WORKFLOW NEEDS A CONNECTION, step by step, or nothing (the practitioner, 2026-12-20: "if the workflow needs
 *  an online fetch can we add a small indicator about network required", then "If the data for the workflow are fetched
 *  already then no need for network. If workflow needs online basemap then network required").
 *
 *  It asks what running and showing this workflow, now, on this device, would reach outside it -- not whether a step
 *  ever reached a service. Most do so only from Configure…, and keep what they found in the step: a literature search,
 *  facilities retrieved, a catalog searched, terms mapped. Those run offline afterwards and are not listed. What is
 *  listed is what a run or its map still fetches (an inventory of every step type, 2026-12-20):
 *    - a table fetched from a URL whose rows are not here and of which this device holds no copy;
 *    - a street network not yet downloaded;
 *    - an offered map image not yet placed;
 *    - satellite files, which Planetary Computer serves and signs for each read;
 *    - a raster streamed from a URL, whose full cells Sample a raster reads from there;
 *    - an online basemap. An interactive map fetches its tiles as it is drawn; a static figure keeps the tiles it has
 *      drawn on this device, so only tiles never drawn here are fetched, and those are left out offline. No basemap,
 *      Natural Earth (bundled) and tiles imported onto the device need nothing.
 *  The service worker keeps the application itself, so its own files are not listed. Offline is planned, never
 *  promised: this says what to fetch while connected. */
export interface NetworkNeed {nodeId:string;step:string;why:string}

const hostOf=(url:string)=>{try{return new URL(url).host;}catch{return url;}};
const named=(n:WorkflowNode,fallback:string)=>((n.params as {label?:string}).label||'').trim()||fallback;

export function networkNeeds(w:Workflow,{held=(url:string)=>!!deviceCopyOf(url)}:{held?:(url:string)=>boolean}={}):NetworkNeed[]{
  const needs:NetworkNeed[]=[];
  const add=(n:WorkflowNode,fallback:string,why:string)=>needs.push({nodeId:n.id,step:named(n,fallback),why});
  const into=(id:string)=>w.edges.filter(e=>e.to===id).map(e=>w.nodes.find(n=>n.id===e.from)).filter((n):n is WorkflowNode=>!!n);
  for(const n of w.nodes){
    if(n.type==='table_input'){
      const p=n.params;
      if(p.remote&&!p.data.rows.length&&!(p.convertOnRun&&p.sourceTable)&&!held(p.remote.url))
        add(n,'Table',`its table is fetched from ${hostOf(p.remote.url)}`);
    }else if(n.type==='network_input'){
      // ONLY THE METHODS THAT FETCH (Gemini's review of PR #65, note 4): a GraphML or JSON file, a published .osm.pbf
      // extract and Microsoft's road detections are all files chosen on this device, and a network built from a line
      // layer is built at run. Every method but those two was reported as "not downloaded yet", naming a download that
      // never happens. Unset is the file method (`methodOf`, network-input-ui.ts), so it needs nothing either.
      const fetches=n.params.inputMethod==='osm'||n.params.inputMethod==='overture';
      if(fetches&&!n.params.data.nodes.length)
        add(n,'Street network',n.params.inputMethod==='overture'
          ?'its street network is read from Overture Maps transportation'
          :'its street network is downloaded from OpenStreetMap');
    }else if(n.type==='map_image_input'){
      const o=n.params.offered;
      if(o&&!n.params.image?.width)add(n,'Map image',`its map image is fetched from ${o.url?hostOf(o.url):'the example\u2019s repository'}`);
    }else if(n.type==='raster_input'){
      if(n.params.source==='satellite-files')add(n,'Raster','it reads satellite files from Planetary Computer');
    }else if(n.type==='sample_raster'){
      if(n.params.source==='satellite-files')add(n,'Sample a raster','it reads satellite files from Planetary Computer, unless every file was read on this device before');
      else for(const r of into(n.id))
        if(r.type==='raster_input'&&keptIsReduced(r.params.asset)&&r.params.asset?.source?.url)
          add(n,'Sample a raster',`it reads the full cells of ${named(r,'its raster')} from ${hostOf(r.params.asset.source.url)}`);
    }else if(n.type==='map_output'){
      const choice=basemapOf(n.params.basemap);
      if(choice==='none'||choice==='natural-earth-110m'||choice==='tile-extract')continue;
      add(n,'Map',n.params.presentation==='interactive'
        ?`its basemap, ${BASEMAP_LABELS[choice]}, is fetched as the map is drawn`
        :`its basemap, ${BASEMAP_LABELS[choice]}, is fetched where its tiles were not drawn on this device before`);
    }
  }
  return needs;
}
