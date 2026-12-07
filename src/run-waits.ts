import type {Workflow} from './types.js';

/** WHAT A WORKFLOW WAITS FOR before it can run, in words, or null when nothing. A worked example's offered image waits for
 *  the learner to choose it (Snow's Map 2 placed by hand, 2026-11-13: "Run workflows" had counted it as never run). */
export const waitsFor=(w:Workflow):string|null=>{
  for(const n of w.nodes){
    if(n.type==='raster_input'&&!n.params.asset)return 'its raster is read first';
    // A network built from a line layer holds no nodes until the workflow runs, and waits for nothing (2026-12-07).
    if(n.type==='network_input'&&n.params.inputMethod!=='lines'&&!n.params.data.nodes.length)return 'its street network is downloaded first';
    if(n.type==='table_input'&&!n.params.data.rows.length)return 'its table is fetched first (select the table and choose Fetch the table)';
    if(n.type==='map_image_input'&&n.params.offered&&!n.params.image?.width)return 'its map image is chosen and placed in Configure…';
  }
  return null;
};
