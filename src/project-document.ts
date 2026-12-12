import type {Workflow} from './types.js';
import type {Project} from './project.js';
import {payloadsOf,dehydrateWorkflow,hydrateWorkflow,readGalleryMarks,type GalleryMark} from './project.js';
import {readStory,type Story} from './story-map.js';

/** A PROJECT AS ONE DOCUMENT: the investigation and every workflow in it.
 *
 *  The practitioner, 2026-10-21: *"Where is the export project button?"* There was none. Export
 *  and Encrypted ZIP are both workflow-scoped, so a project -- which is the thing an investigation
 *  actually is, and the thing a practitioner names, describes and adds questions to -- could not
 *  travel. Four workflows about one province moved as four unrelated files with nothing recording
 *  that they belonged together, which is the problem experiment 122 opened and the one half of it
 *  that was never closed.
 *
 *  The document carries the project record and each workflow's own export, so a workflow inside it
 *  is exactly what Export produces for that workflow -- including a bundle with its attachments.
 *  Nothing is re-encoded here, which means nothing can be re-encoded WRONGLY here.
 *
 *  What it does NOT carry is a payload kept by digest in the large store: a street network is a
 *  reference, and a reference whose bytes are not in the document is a workflow that opens without
 *  its data. That is stated on export rather than discovered on import. */
export interface ProjectDocument {
  schema:'fieldwork/project-document/1';
  exportedAt:string;
  project:Project;
  workflows:{key:string;document:unknown}[];
  /** THE PICTURES THE PROJECT'S NOTES CARRY, by digest (experiment 196). A note holds a picture's description and
   *  digest; its bytes live in the payload store, so they travel here or the note opens without its picture. */
  images?:Record<string,import('./note-image.js').NoteImagePayload>;
  /** THE DATA MORE THAN ONE STEP READS, ONCE, by the digest each step names it by (TODO, found 2026-11-30: three
   *  workflows reading one 60 MB literature search carried it three times). A payload one step holds stays in its
   *  workflow, where the workflow's own export puts it. */
  payloads?:Record<string,unknown>;
}
export const PROJECT_DOCUMENT_SCHEMA='fieldwork/project-document/1';

export function projectDocument(project:Project,workflows:{key:string;document:unknown}[],
  images:Record<string,import('./note-image.js').NoteImagePayload>={}):ProjectDocument{
  if(!workflows.length)throw new Error('A project with no saved workflow has nothing to export.');
  const {workflows:carried,payloads}=sharedPayloads(workflows);
  return {schema:PROJECT_DOCUMENT_SCHEMA,exportedAt:new Date().toISOString(),
    project:structuredClone(project),workflows:carried,
    ...(Object.keys(payloads).length?{payloads}:{}),
    ...(Object.keys(images).length?{images:structuredClone(images)}:{})};
}

const isBundle=(document:unknown):document is {schema:'fieldwork/bundle/1';workflow:unknown}=>
  !!document&&typeof document==='object'&&(document as {schema?:unknown}).schema==='fieldwork/bundle/1';
const flowOf=(document:unknown)=>isBundle(document)?document.workflow:document;
const withFlow=(document:unknown,flow:unknown)=>isBundle(document)?{...document,workflow:flow}:flow;

/** Each payload named by a digest in more than one step, taken out of the steps and kept once. Cloned, so the document
 *  shares nothing with the workflows it was made from. */
function sharedPayloads(workflows:{key:string;document:unknown}[]):{workflows:{key:string;document:unknown}[];payloads:Record<string,unknown>}{
  const seen=new Map<string,{data:unknown;count:number}>();
  for(const {document} of workflows){
    const nodes=(flowOf(document) as {nodes?:unknown})?.nodes;
    if(Array.isArray(nodes))for(const node of nodes){
      const params=(node as {params?:unknown})?.params;
      if(!params||typeof params!=='object')continue;
      for(const [digest,data] of payloadsOf(params as Record<string,unknown>)){
        const was=seen.get(digest);if(was)was.count++;else seen.set(digest,{data,count:1});
      }
    }
  }
  const shared=new Map([...seen].filter(([,{count}])=>count>1));
  if(!shared.size)return {workflows:structuredClone(workflows),payloads:{}};
  const carried=workflows.map(({key,document})=>{
    const flow=flowOf(document) as {nodes?:unknown};
    if(!Array.isArray(flow?.nodes))return {key,document:structuredClone(document)};
    return {key,document:structuredClone(withFlow(document,dehydrateWorkflow(flow as {nodes:unknown[]},digest=>shared.has(digest))))};
  });
  return {workflows:carried,payloads:Object.fromEntries([...shared].map(([digest,{data}])=>[digest,structuredClone(data)]))};
}

/** One workflow of a project document, its shared payloads put back: what a single workflow's export would have been.
 *  The payloads are shared by reference between the workflows read, as on the device, so a project's search is held once. */
export function workflowOfProject(document:ProjectDocument,index:number):unknown{
  const entry=document.workflows[index];
  if(!entry)return undefined;
  if(!document.payloads)return entry.document;
  const flow=flowOf(entry.document);
  return withFlow(entry.document,hydrateWorkflow(flow,document.payloads));
}

/** Read one back, structurally. The workflows inside are NOT validated here: each is handed to the
 *  importer the application already uses for a single workflow, so one document cannot acquire a
 *  second, more forgiving reader. */
export function readProjectDocument(raw:unknown):ProjectDocument{
  const record=raw as Partial<ProjectDocument>;
  if(!record||typeof record!=='object'||record.schema!==PROJECT_DOCUMENT_SCHEMA)
    throw new Error('That file is not a Fieldwork project document.');
  const project=record.project as Project|undefined;
  if(!project||typeof project.id!=='string'||typeof project.name!=='string'||!Array.isArray(project.workflows))
    throw new Error('The project document carries no project record.');
  if(!Array.isArray(record.workflows)||!record.workflows.length)
    throw new Error('The project document carries no workflows.');
  for(const entry of record.workflows)
    if(!entry||typeof entry.key!=='string'||entry.document===undefined)
      throw new Error('Every workflow in a project document needs its key and its document.');
  if(record.payloads!==undefined&&(!record.payloads||typeof record.payloads!=='object'||Array.isArray(record.payloads)))
    throw new Error('The project document\'s shared data is not a set of payloads by digest.');
  return record as ProjectDocument;
}

/** THE GALLERY'S MARKS UNDER THE KEYS GIVEN ON IMPORT (review of PR #24, 2026-12-07). A backup keeps them under each
 *  workflow's key; an import gives every workflow a new one, `keys[i]` for the document's `workflows[i]`, and the marks
 *  were left behind until each workflow ran again. Read as `validateProject` reads them. */
export function galleryMarksUnder(document:ProjectDocument,keys:readonly string[]):Record<string,GalleryMark[]>{
  const was=readGalleryMarks((document.project as {gallery?:unknown}).gallery,document.workflows.map(w=>w.key));
  const out:Record<string,GalleryMark[]>={};
  document.workflows.forEach((w,i)=>{const marks=was[w.key];if(marks&&keys[i])out[keys[i]!]=marks;});
  return out;
}

/** A STORY MAP'S MARKS UNDER THE KEYS GIVEN ON IMPORT (experiment 251), as the gallery's are: each mark follows its
 *  workflow to its new key, and one naming a workflow the document does not hold is dropped. Explore's notes travel with it. */
export function storyUnder(document:Pick<ProjectDocument,'project'|'workflows'>,keys:readonly string[]):Story|undefined{
  const was=readStory((document.project as {story?:unknown}).story,document.workflows.map(w=>w.key));
  if(!was)return undefined;
  const to=new Map(document.workflows.map((w,i)=>[w.key,keys[i]]));
  const marks=was.marks.flatMap(m=>{const key=to.get(m.workflow);return key?[{...m,workflow:key}]:[];});
  // EXPLORE TRAVELS TOO (2026-12-12): its notes, and the workflow it plays back under its new key.
  const playback=was.explore?.workflow?to.get(was.explore.workflow):undefined;
  const explore=was.explore&&(was.explore.notes.length||playback)?{notes:was.explore.notes,...(playback?{workflow:playback}:{})}:undefined;
  return marks.length||was.journey||explore?{marks,...(was.journey?{journey:was.journey}:{}),...(explore?{explore}:{})}:undefined;
}

/** The payload references a document leaves behind, so the export can say what will not travel. */
export function unbundledReferences(workflows:Workflow[]):number{
  let count=0;
  for(const workflow of workflows)
    for(const node of workflow.nodes??[]){
      const params=node.params as unknown as Record<string,unknown>;
      if(typeof params?.dataRef==='string'&&params.data===undefined)count++;
      if(typeof params?.areaRef==='string'&&params.geometry===undefined)count++;
      if(typeof params?.searchRef==='string'&&params.search===undefined)count++;
      if(typeof params?.dictionaryRef==='string'&&params.dictionary===undefined)count++;
      if(typeof params?.appraisalRef==='string'&&params.appraisal===undefined)count++;
    }
  return count;
}
