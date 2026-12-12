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

/** THE STEP RUN WORKFLOW WAITS ON, and what it waits for, or null (0.228, 2026-12-12). A fetched table not yet here was a
 *  failed run, with a failure's tone, where nothing had failed: the learner had not yet chosen Fetch the table, which is
 *  theirs to choose. A map image offered and not placed waits the same way (2026-11-28). A table built on run from a
 *  source file it keeps has its rows, and does not wait. */
export const waitingStep=(w:Workflow):{nodeId:string;message:string}|null=>{
  for(const n of w.nodes){
    if(n.type==='table_input'&&n.params.remote&&!n.params.data.rows.length&&!(n.params.convertOnRun&&n.params.sourceTable))
      return {nodeId:n.id,message:`${n.params.label||'The table'} is fetched from ${n.params.remote.url}, and it is not on this device yet. Select the step and choose Fetch the table, then run.`};
    if(n.type==='map_image_input'&&n.params.offered&&!n.params.image?.width)
      return {nodeId:n.id,message:`${n.params.label||'The map image'} is not placed yet. Choose the image and place it in Configure…, then run.`};
  }
  return null;
};
