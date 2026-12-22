import type {Boundary,BoundaryProvenance} from './types.js';
import {readMembers} from './project-roles.js';
import {isRecord} from './guards.js';
import {readNotes} from './notes.js';
import {readAuthors,readRepository} from './identity.js';
import {readPlan} from './plan.js';
import {readStory} from './story-map.js';
import hagellochNotes from '../examples/hagelloch-1861/notes.json';

/** A project is one investigation. One subject, several questions, one workflow per question.
 *
 *  Until 2026-10-19 this application had no project. "Project" was a word in the title bar bound
 *  to `workflow.name`, and a `ProjectManifest` whose inventory spans exactly one workflow. The
 *  practitioner, 2026-10-19, on the John Snow material: *"the investigation is the project, and an
 *  investigation, like John Snow can have multiple workflows. That is the reality our current
 *  model will hit."*
 *
 *  It had already hit it twice, inside the worked examples:
 *    - `snow-voronoi`, `snow-isochrone`, `snow-geoprivacy` and `snow-extent` each embed their own
 *      `structuredClone` of `examples/john-snow/points.json` -- 42,566 bytes, 250 death locations and eight
 *      pumps, four times over, and a workflow is written twice on every save. 340,528 bytes, 6.5%
 *      of the 5,226,496 bytes `localStorage` was measured to hold, to store one outbreak.
 *    - `old-naledi` and `raster` both import `boundary` from `examples/old-naledi/data.js`.
 *  Four questions about one outbreak and two about one settlement, modelled as six unrelated
 *  workspaces, because a workspace was the largest thing the model had.
 *
 *  A project is deliberately a layer ABOVE the workflow and changes nothing below it. A workflow
 *  keeps its `exampleId`, its own name, its own singular `outputId` and its own canvas, and
 *  `exampleKey` still identifies a workflow at every one of its call sites. What the project adds
 *  is the one thing none of them could say: which workflows are asking about the same subject.
 *
 *  Two things it does NOT do, both deliberate and both recorded in experiment 122:
 *    - It does not share data between workflows. The four copies of Snow's points are still four
 *      copies. Moving data up to the project means `point_input` holding a content-addressed
 *      reference instead of a `FeatureCollection`, which every widget that reads `params.data`
 *      would have to resolve. That is phase two, and it is why 122 is `tried`, not `validated`.
 *    - It does not make one canvas hold several workflows. Nothing forbids drawing disconnected
 *      subgraphs on one canvas -- the rulesets example is described as "Four workflows on one
 *      canvas" -- but the practitioner's judgement, 2026-10-19, is that this is not good practice
 *      and the cost lands downstream: *"a very cluttered interface that makes it difficult to
 *      communicate the answer to questions."* A project gives four questions four canvases, which
 *      is the alternative that judgement implies.
 */
/** WHAT A PROJECT KNOWS ABOUT ITSELF, which until 2026-10-23 was nothing about time.
 *
 *  The practitioner went looking for the backup of a project with Chrome refusing to open the
 *  application, and the glossary's answer -- backed up, unbacked, never exported -- could not be
 *  computed, because a project recorded no moment of any kind. `exportedAt` existed only inside
 *  the document that leaves with the download.
 *
 *  Both are optional, and their absence is not a gap to be filled with a guess: a project carried
 *  over from before this knows neither when it changed nor whether it was ever exported, and the
 *  honest reading of that is NEVER EXPORTED. Saying "backed up" of a project whose export nobody
 *  recorded would be the interface making a promise the data cannot keep. */
/** A STEP A GALLERY TAKES: the step, what its figure is, and its name when the mark was made. */
export interface GalleryMark {node:string; figure:'chart'|'map'|'network'|'image'|'tree'|'moves'; label?:string}
const GALLERY_FIGURES=['chart','map','network','image','tree','moves'] as const;
/** Marks read as targets are: a workflow the project does not list, or a mark that cannot be read, is dropped. */
export function readGalleryMarks(raw:unknown,workflows:readonly string[]):Record<string,GalleryMark[]>{
  if(!isRecord(raw))return {};
  const out:Record<string,GalleryMark[]>={};
  for(const [key,list] of Object.entries(raw as Record<string,unknown>)){
    if(!workflows.includes(key)||!Array.isArray(list))continue;
    const marks=list.filter((m):m is GalleryMark=>isRecord(m)&&typeof m.node==='string'&&!!m.node
      &&(GALLERY_FIGURES as readonly unknown[]).includes(m.figure)&&(m.label===undefined||typeof m.label==='string'))
      .map(m=>({node:m.node,figure:m.figure,...(m.label?{label:m.label}:{})}));
    if(marks.length)out[key]=marks;
  }
  return out;
}
export interface Project {
  schema:'fieldwork/project/2'; id:string; name:string; subject:string; workflows:string[];
  /** When any workflow in it last changed. Absent on a project carried over. */
  changedAt?:string;
  /** THE NOTES THE WRITE-UP IS MADE OF, which belong to the project rather than to a workflow.
   *
   *  South London's six workflows are six analyses of one investigation, and a sentence of Snow's
   *  is not about any one of them. Machined notes are NOT here: a run produces them and the node
   *  that produced them owns them, so the notes surface reads these and the run's together. */
  notes?:import('./notes.js').Note[];
  /** What the project held when that export was performed, so what has been added since can be
   *  said in the units it cost to make: workflows, widgets, and megabytes of data. */
  exportedWork?:{workflows:number;nodes:number;bytes:number};
  /** When an export of it was last PERFORMED here. Absent means none ever was.
   *
   *  Not when a backup was last verified, which a browser cannot do: it hands a file to the
   *  download machinery and loses sight of it, unable to read the filesystem or tell whether the
   *  file was kept, moved or deleted. This ages the process, not the file. */
  exportedAt?:string;
  /** Whether that export was encrypted (the export encryption audit): said beside Backed up. */
  exportedSealed?:boolean;
  /** THE PEOPLE WHO AUTHORED THE INVESTIGATION, in the order a publication would list them.
   *
   *  On the project rather than on a workflow, for the reason the notes are: six workflows are six
   *  analyses of one investigation, and an author list is a claim about the investigation.
   *
   *  Absent means nobody is recorded, which is the state every project is in today -- including
   *  the published South London example, whose content names no human being while its git history
   *  names one across 34 commits. Carrying the identity the repository already has into the
   *  artifacts is the point. See `src/identity.ts` and experiment 150. */
  authors?:import('./identity.js').Author[];
  /** THE PARTS OF THE PUBLICATION THE PERSON WRITES (experiment 202): title, affiliations and keywords, the structured
   *  abstract, conclusions and data availability, by part. Introduction and Discussion are notes, as before. */
  publication?:Record<string,string>;
  /** WHAT THE PROJECT IS WRITING TOWARDS (experiment 202, Stage A): the publication or declared formats, by id, chosen
   *  with its question. Absent means not chosen yet, which is allowed: the outline appears once one is named. */
  targets?:string[];
  /** WHAT A GALLERY TAKES FROM EACH WORKFLOW, by workflow key (experiment 244; the practitioner, 2026-12-06): each step
   *  whose figure is a chart or a map in the write-up, and each placed image an input brings in. Worked out from each
   *  run and kept here, so a gallery within the project and one across projects find them without running anything. */
  gallery?:Record<string,GalleryMark[]>;
  /** A STORY MAP'S SECTIONS (experiment 251; the practitioner, 2026-12-10): the steps marked In the story map, in the
   *  order the story tells them, and the journey its legs play. See `src/story-map.ts`. */
  story?:import('./story-map.js').Story;
  /** THE PLAN (experiment 202, 2026-11-18): what each part of the outline will hold, kept beside the notes and never
   *  rendered. See `src/plan.ts`. */
  plan?:import('./plan.js').Plan;
  /** WHEN THIS PROJECT BEGAN, as distinct from when it last changed.
   *
   *  Added 2026-10-29 while answering whether a solo project can become collaborative, where the
   *  measured answer was that nothing recorded a project's own beginning: `changedAt` says when a
   *  workflow last moved and `exportedAt` whether a copy exists, and neither says when the work
   *  started. Absent on every project carried over, and not guessed from `changedAt` — a project
   *  edited today would otherwise claim to have begun today. */
  createdAt?:string;
  /** THE REPOSITORY IT IS CO-OWNED IN, and the presence of this field is what makes a project
   *  collaborative. Attaching one is the conversion. See `src/identity.ts` and experiment 150. */
  repository?:import('./identity.js').ProjectRepository;
  /** THE PROJECT'S DATA DICTIONARIES (experiment 211), one per file, by digest: which Table input imported it, with which
   *  table, and when. The file itself is kept by that node, under `dictionaryRef`, so it travels with the workflow. */
  dictionaries?:ProjectDictionary[];
  /** WHO IS IN IT, AND IN WHAT PROJECT ROLE (fw:ProjectMembership, 2026-11-16). Not the author list: being in the project
   *  is not authorship. Travels in project.json, so every author sees the same team. */
  members?:import('./project-roles.js').ProjectMember[];
}
export interface ProjectDictionary {sha256:string; name:string; workflow:string; node:string; table:string; importedAt:string}
/** A dictionary the project lists that cannot be read is dropped, never half kept. */
export function readProjectDictionaries(raw:unknown):ProjectDictionary[]{
  if(!Array.isArray(raw))return [];
  return raw.filter((d):d is ProjectDictionary=>!!d&&typeof d==='object'&&/^[0-9a-f]{64}$/.test(String(d.sha256))
    &&['name','workflow','node','table','importedAt'].every(k=>typeof (d as Record<string,unknown>)[k]==='string'));
}
/** Listed once per file and table: importing the same dictionary again replaces its entry. */
export const withDictionary=(project:Project,entry:ProjectDictionary):Project=>
  ({...project,dictionaries:[...(project.dictionaries??[]).filter(d=>!(d.sha256===entry.sha256&&d.workflow===entry.workflow&&d.node===entry.node)),entry]});

/** Whether this project is collaborative, which is one question and not a flag to keep in step. */
export const isCollaborative=(project:Project):boolean=>!!project.repository;

/** CONVERSION: a solo project becomes a collaborative one by being given a repository.
 *
 *  Returns a new project rather than mutating, and refuses a malformed owner or name rather than
 *  storing one — a repository that cannot be resolved is worse than none, because the interface
 *  would show the project as collaborative and every write to it would fail.
 *
 *  It deliberately does NOT add the converter to the author list. Under one laptop and one user an
 *  attested identity speaks for work done here, but attaching a repository is not doing work, and
 *  a conversion that quietly appended whoever performed it would be the import defect in a
 *  different coat. Authors are added as authors. */
export function attachRepository(project:Project,owner:string,repo:string,
  at:string=new Date().toISOString()):Project{
  const repository=readRepository({owner,repo,attachedAt:at});
  if(!repository)
    throw new Error('Name the repository as an owner and a repository name, '
      +'as GitHub writes them: digital-twin-ph and example-1855-cholera-south-london.');
  return {...project,repository};
}

/** The workflows a built-in project holds, in reading order, with the label each carries in the
 *  picker. The keys are `exampleKey` values: this registry groups them, it does not rename them.
 *
 *  `blank` is in no project, and that is the point rather than an omission. A new empty canvas
 *  belongs to whatever investigation the practitioner is starting, and the practitioner,
 *  2026-10-19: *"the first step is not even study area - it's create a project."* An "Unfiled"
 *  project would have been a way to avoid asking. */
/** A WORKED EXAMPLE'S OWN NOTES, as its author wrote them (the practitioner, 2026-11-18, of the research on how Hagelloch
 *  was answered in 1861: "We can incorporate those as authored notes in Hagelloch"). The file names the author's login,
 *  each note's section, text and the works it cites by key; `readNotes` reads them as any project's notes are read, so a
 *  note it cannot read is dropped here as it would be anywhere. */
function authoredNotesOf(file:{author:string;notes:Record<string,unknown>[];works:Record<string,unknown>}):Pick<Project,'notes'|'authors'>{
  const raw=file.notes.map(n=>({...n,kind:'authored',author:file.author,
    works:((n.works as string[]|undefined)??[]).map(key=>file.works[key]).filter(Boolean)}));
  return {notes:readNotes(raw).notes,authors:[{login:file.author,basis:'declared'}]};
}
/** WHO WROTE THE WORKED EXAMPLES, named as they asked to be named (2026-12-21, asked which name should appear on their
 *  own work: *"Use my login"*). Hagelloch has carried it since its notes arrived, through the file above; the 1854
 *  cholera project carried no author at all, because it has no notes file, and authorship of six workflows is not a
 *  fact about notes. Both are named from here now.
 *
 *  A LOGIN AND NOT A DISPLAY NAME, which is the whole of what was decided: `name` stays unset, so every surface prints
 *  the login -- `app.ts` renders `a.name||a.login` into the publication's author line, and `contributions.ts` proposes
 *  CRediT roles against it. `declared` is the honest basis and not a lesser one: nothing here has presented a credential
 *  to GitHub, so the strongest claim this application can make is that a name was entered (`identity.ts`). Attesting it
 *  would need a token presented and is a different piece of work. */
export const BUILT_IN_AUTHOR:import('./identity.js').Author={login:'hermantolentino',basis:'declared'};
export const BUILT_IN_PROJECTS:readonly Project[]=[
  {schema:'fieldwork/project/2',id:'cholera-london-1854',name:'1854 Cholera Outbreak in London',subject:'One cholera outbreak, one question to each workflow: where and when people died, which pump was nearest, who lived within a walk of it, how far it spread, and what the source coordinates disclose',workflows:['snow-deaths','snow-curve','snow-voronoi','snow-isochrone','snow-extent','snow-geoprivacy'],authors:[BUILT_IN_AUTHOR]},
  {schema:'fieldwork/project/2',id:'hagelloch-1861',name:'Measles in Hagelloch, 1861',subject:'A closed outbreak with a complete line list',workflows:['hagelloch','hagelloch-chains','hagelloch-cluster','hagelloch-sheet','hagelloch-people'],
    ...authoredNotesOf(hagellochNotes)},
];
/** Labels for the picker, kept beside the grouping so a workflow is named in one place. */
/** NUMBERED WITHIN THEIR PROJECT, 1 to N (the practitioner, 2026-11-10: *"if we are numbering workflows it should be 1 to
 *  x within a project, not continuous across projects"*). Until then they ran on across projects, with gaps where
 *  workflows had been retired (01, 02, 04–09, 11–14). tests/project.test.mjs holds each number to its position. */
export const WORKFLOW_LABELS:Readonly<Record<string,string>>={
  blank:'Blank canvas','snow-deaths':'1 · John Snow: where were the deaths?','snow-curve':'2 · John Snow: when did people die?',
  'snow-voronoi':'3 · John Snow: which pump was nearest?','snow-isochrone':'4 · John Snow: who lived within a walk of the pump?',
  'snow-extent':'5 · John Snow: how far did it spread?','snow-geoprivacy':'6 · John Snow: can the locations be shared safely?',hagelloch:'1 · Measles in Hagelloch, 1861','hagelloch-chains':'2 · Hagelloch: who infected whom','hagelloch-cluster':'3 · Hagelloch: was there a cluster?','hagelloch-sheet':'4 · Hagelloch: the 1824 sheet, placed by hand','hagelloch-people':'5 · Hagelloch: who fell ill',
};
/** Which investigation a workflow belongs to, or `undefined` for one that belongs to none. */
export const projectOfWorkflow=(key:string,projects:readonly Project[]=BUILT_IN_PROJECTS):Project|undefined=>projects.find(p=>p.workflows.includes(key));
export const projectById=(id:string,projects:readonly Project[]=BUILT_IN_PROJECTS):Project|undefined=>projects.find(p=>p.id===id);
/** Projects holding more than one workflow -- the cases the single-workflow model got wrong. */
export const multiWorkflowProjects=(projects:readonly Project[]=BUILT_IN_PROJECTS):readonly Project[]=>projects.filter(p=>p.workflows.length>1);
/** A practitioner-created project. The id is derived from the name so it reads in a URL, and
 *  suffixed rather than rejected on collision: refusing a name because another project took it is
 *  a worse answer than numbering it. */
/** `author` is whoever is making it, and they become its FIRST author.
 *
 *  The practitioner, 2026-10-29: *"a project starts from scratch so the owner of the repo is first
 *  author by default."* First is the byline position, which is why it is the head of the list and
 *  why `contributions()` keeps the order it is given rather than re-sorting by volume.
 *
 *  AUTHORSHIP FOLLOWS CREATING, NOT OPENING, which is the rule that makes this and
 *  `importProjectDocument` consistent rather than contradictory: making a project makes you its
 *  author, and importing somebody else's does not add you to theirs.
 *
 *  Absent when nobody is recorded on this device, and then the project has no author rather than a
 *  guessed one. */
export function newProject(name:string,subject:string,existing:readonly Project[]=BUILT_IN_PROJECTS,
  author?:import('./identity.js').Author|null):Project{
  const base=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'project';
  let id=base;for(let n=2;existing.some(p=>p.id===id);n++)id=`${base}-${n}`;
  // A project made now knows when it began and that nothing has been exported of it yet.
  const now=new Date().toISOString();
  return {schema:'fieldwork/project/2',id,name:name.trim()||'Untitled project',
    subject:subject.trim(),workflows:[],changedAt:now,createdAt:now,
    ...(author?{authors:[author]}:{})};
}
/** WHETHER A COPY OF THIS WORK EXISTS ANYWHERE ELSE, in the glossary's three words.
 *
 *  A project that records no export has never been exported, and that is what is said of it --
 *  including every project carried over from before projects recorded anything, because "we do
 *  not know" and "no copy exists" are the same thing to someone about to lose it. */
export type ProjectSafety='backed up'|'not backed up';
/** The practitioner, 2026-10-23: *"projects are either backed up (exported) or not -- the
 *  significance being, if the browser crashes or loses data, a project not backed up is lost."*
 *  Two states, because that is the question being asked. Whether the export predates the last
 *  change is said by showing WHEN it was taken, not by a third word. */
export const projectSafety=(project:Project):ProjectSafety=>
  project.exportedAt?'backed up':'not backed up';
/** HOW MUCH WORK IS AT RISK, measured in what it cost to make.
 *
 *  The practitioner, 2026-10-23: *"I think alert should depend on the amount of work. Like data
 *  added, widgets added, those have cost in terms of time and size, which are in the receipts."*
 *  Elapsed time is the wrong measure: a week away from a laptop risks nothing, and an afternoon
 *  that downloaded a province risks a 200 MB request against a donated service and the hours
 *  around it.
 *
 *  So the amount is reported and no threshold is applied here. What counts as worth interrupting
 *  someone is a question for the interface and the person using it, not for this function, and a
 *  number invented here would be exactly the kind this project spent two days removing.
 *
 *  Compute time is NOT included, though it belongs: a run's duration lives in `lastRunMs` in
 *  memory and is lost on reload, so there is nothing to compare against. Persisting it is its own
 *  change, and claiming it here before then would be a measure nobody took. */
export interface ProjectWork {workflows:number; nodes:number; bytes:number}
export type UnexportedWork=
  {kind:'never'; at:ProjectWork}|{kind:'since'; added:ProjectWork}|null;
export function unexportedWork(project:Project,current:ProjectWork):UnexportedWork{
  if(!project.workflows.length)return null;                    // nothing made, nothing to lose
  if(!project.exportedAt||!project.exportedWork)return {kind:'never',at:current};
  const was=project.exportedWork;
  const added={
    workflows:Math.max(0,current.workflows-was.workflows),
    nodes:Math.max(0,current.nodes-was.nodes),
    bytes:Math.max(0,current.bytes-was.bytes),
  };
  return added.workflows||added.nodes||added.bytes?{kind:'since',added}:null;
}

/** True when a copy exists but was taken before the work it would have to restore. */
export const exportPredatesWork=(project:Project):boolean=>
  !!project.exportedAt&&!!project.changedAt
  &&Date.parse(project.changedAt)>Date.parse(project.exportedAt);

// NO CAP ON A PROJECT'S WORKFLOWS (TODO item 13, 2026-12-19). It was 50 from ca3e4b73, chosen and never measured, and
// the charts example's 51 were refused on every read, silently: the import reported success and the project vanished.
/** Checked at the storage boundary, like `validateWorkflow`: a stored project is practitioner
 *  data that a previous version of this application wrote, so it is read defensively. */
/** The publication's written parts, by key (src/publication.ts), and the longest any may be. */
export const PUBLICATION_PARTS=['title','affiliations','background','methods','results','conclusions','closing','data'];
/** THE OTHER KINDS' PARTS, AND A FIGURE'S PLACE (experiment 202, 2026-11-15), kept beside the publication's: the kind
 *  chosen; a surveillance report's or a sit rep's own parts under their kind's name; a figure's width and place per
 *  product and note. Until these were listed here, reading a project dropped them, so a figure set beside another lost
 *  its setting the moment a second one was set. */
/** THE KINDS A PROJECT KEEPS: the publication, the gallery (experiment 244) and each declared format. The same kinds as
 *  Draft as offers (`PRODUCT_KINDS` in src/publication.ts), which tests/project-conversion.test.mjs holds them to. */
const keptKinds=()=>['publication','gallery','story-map',...REPORT_FORMATS.formats.map(f=>f.id)];
export function isPublicationEntry(key:string,value:string):boolean{
  if(PUBLICATION_PARTS.includes(key))return true;
  const formats=keptKinds();
  if(key==='kind')return formats.includes(value);
  const layout=/^layout:([a-z-]+):(.{1,200})$/.exec(key);
  if(layout)return formats.includes(layout[1]!)&&/^(full|half|third)\|(line|beside|left|right|out)$/.test(value);
  const role=/^role:([a-zA-Z]+)$/.exec(key)?.[1];
  return !!role&&(role==='title'||role in REPORT_FORMATS.roles);
}
import REPORT_FORMATS from '../widgets/report-formats.json';
export function validateProject(raw:unknown):Project{
  // A project written before 2026-10-23 says schema 1 and carries no timestamps. It is read, not
  // refused: the work is the same work, and what it does not know about itself is stated as not
  // known rather than invented.
  if(!isRecord(raw)||(raw.schema!=='fieldwork/project/2'&&raw.schema!=='fieldwork/project/1')||typeof raw.id!=='string'||!raw.id
    ||typeof raw.name!=='string'||typeof raw.subject!=='string'||!Array.isArray(raw.workflows)
    ||raw.workflows.some(w=>typeof w!=='string'||!w))
    throw new Error('Project could not be read. It names an investigation and the workflows in it.');
  const moment=(value:unknown):string|undefined=>
    typeof value==='string'&&!Number.isNaN(Date.parse(value))?value:undefined;
  const changedAt=moment(raw.changedAt),exportedAt=moment(raw.exportedAt);
  const count=(value:unknown):number=>Number.isSafeInteger(value)&&(value as number)>=0?value as number:0;
  const work=isRecord(raw.exportedWork)
    ?{workflows:count(raw.exportedWork.workflows),nodes:count(raw.exportedWork.nodes),bytes:count(raw.exportedWork.bytes)}
    :undefined;
  // Notes are read tolerantly and a note that cannot be read is DROPPED, never coerced: putting
  // somebody's sentence under a heading they did not choose is worse than leaving it out. A project
  // that carries none is the ordinary case and says so by having no field.
  const {notes}=readNotes(raw.notes);
  // Authors likewise: an identity that cannot be read is dropped rather than half kept, because an
  // author list is the one place a malformed name would be published as though it had been checked.
  const authors=readAuthors(raw.authors);
  const createdAt=moment(raw.createdAt);
  // A repository that cannot be read is dropped, which leaves the project SOLO rather than
  // collaborative-but-unaddressable. Failing closed is the right direction here: a project wrongly
  // shown as solo is an inconvenience, and one shown as collaborative with nowhere to write is a
  // sequence of failures a practitioner cannot diagnose.
  const repository=readRepository(raw.repository);
  const dictionaries=readProjectDictionaries(raw.dictionaries);
  const members=readMembers(raw.members);
  // Each part a string of its own, kept as written and whole (0.213: a part past 20,000 characters was left out on
  // reading); anything else is dropped, never coerced.
  // Targets named, kept only where they are the publication or a declared format, each once, in the order given.
  const known=keptKinds();
  // The plan, read as notes are: a part that cannot be read is dropped, never coerced.
  const plan=readPlan(raw.plan);
  const gallery=readGalleryMarks(raw.gallery,Array.isArray(raw.workflows)?(raw.workflows as unknown[]).filter((k):k is string=>typeof k==='string'):[]);
  const story=readStory(raw.story,Array.isArray(raw.workflows)?(raw.workflows as unknown[]).filter((k):k is string=>typeof k==='string'):[]);
  const targets=Array.isArray(raw.targets)?[...new Set((raw.targets as unknown[]).filter((t):t is string=>typeof t==='string'&&known.includes(t)))]:[];
  const publication:Record<string,string>=isRecord(raw.publication)?Object.fromEntries(Object.entries(raw.publication as Record<string,unknown>)
    .filter(([key,value])=>typeof value==='string'&&isPublicationEntry(key,value)&&value.trim()) as [string,string][]):{};
  return {schema:'fieldwork/project/2',id:raw.id,name:raw.name,subject:raw.subject,
    workflows:[...new Set(raw.workflows as string[])],
    ...(changedAt?{changedAt}:{}),...(exportedAt?{exportedAt}:{}),...(exportedAt&&raw.exportedSealed===true?{exportedSealed:true}:{}),...(work?{exportedWork:work}:{}),
    ...(notes.length?{notes}:{}),...(authors.length?{authors}:{}),
    ...(createdAt?{createdAt}:{}),...(repository?{repository}:{}),...(dictionaries.length?{dictionaries}:{}),
    ...(Object.keys(publication).length?{publication}:{}),
    ...(targets.length?{targets}:{}),...(Object.keys(gallery).length?{gallery}:{}),...(story?{story}:{}),...(members.length?{members}:{}),...(plan?{plan}:{})};
}

/** The input widgets whose payload two workflows can genuinely share.
 *
 *  Not every member of the palette's `INPUT_STAGE`. The measurement that produced this set, across
 *  the four John Snow workflows on 2026-10-19:
 *
 *  | copies | bytes each | widget | |
 *  |---|---|---|---|
 *  | 4x | 41,408 | `point_input` | the 250 death locations, identical in all four |
 *  | 4x | 1,218 | `point_input` | the eight pumps, identical in all four |
 *  | 3x | 1,837 | `table_input` | Snow 1855 Table 1 |
 *  | 1x | 225,022 | `network_input` | the Soho street network |
 *  | 1x | 116 | `study_area` | "Soho reporting rectangle" |
 *  | 1x | 116 | `study_area` | "Soho isochrone reporting extent" |
 *  | 1x | 116 | `study_area` | "Soho display extent" |
 *
 *  131,552 bytes of that are redundant copies, 263,104 against the double write. And the three
 *  study areas are three DIFFERENT geometries with three different labels, while `snow-extent` has
 *  none at all -- so `study_area` is in the input stage and is deliberately not here. The
 *  distinction is acquired against authored: a `point_input` records where it came from, and two
 *  workflows holding one are holding one thing twice; a drawn boundary is a decision made per
 *  question, which is why `study_area` alone carries `AreaRevision` and a node-scoped IRI.
 *
 *  `polygon_input` JOINED ON 2026-10-31, and by that same test rather than by exception. A read
 *  layer is acquired in the plainest sense -- it carries `retrieval`, the box it was read within
 *  and what the read dropped -- and the practitioner's eighth South London workflow needs the
 *  32 sub-districts that the second one already read. Measured in that project: 114,662 bytes
 *  for the sub-districts and 182,581 for the Thames, against a 5,226,496-byte store written
 *  twice per save.
 *
 *  AND IT IS THE ONE TYPE WHERE SHARING COSTS NOTHING AT ALL. The three above only acquire a
 *  digest by being shared FROM -- `point_input` and `table_input` have no digesting path of
 *  their own, so their source stays inline and the project holds two copies, one of them
 *  deduplicated. `polygon_input` writes a `dataRef` on both of its read paths already, so both
 *  ends dehydrate and the project holds ONE copy. The comment at the sharing handler claims the
 *  first behaviour for all of them; it is true of `network_input` and of this, and not of the
 *  other two. That is a defect in those two widgets' acquisition, recorded here and not fixed
 *  here.
 *
 *  `map_image_input` is the remaining candidate and is deliberately not added: it digests its
 *  plate like this one, but what the palette offers is a NODE to add, and a plate is wired to a
 *  map's `ground` port rather than standing on its own. South London shares one between two
 *  workflows by digest without the palette, which is the evidence that the two mechanisms are
 *  separable. */
export const SHAREABLE_INPUT_TYPES:readonly string[]=
  ['point_input','table_input','network_input','polygon_input','sequence_input','tree_input'];

export interface SiblingInput {workflowKey:string; workflowName:string; nodeId:string; type:string; label:string; records:number|null; dataRef?:string}

/** The input widgets a workflow can reuse: the ones in OTHER workflows of the SAME project.
 *
 *  The practitioner, 2026-10-19, stating the sequence and then sharpening the qualifier:
 *
 *  > *"I create an empty project. Then I create my first workflow, it has input widgets. I create
 *  > a second workflow and I should then be able to see input widget from other workflows IN the
 *  > same project."*
 *
 *  > *"there is qualifier -- other workflows FROM THE SAME PROJECT. So if there are no other
 *  > workflows there will be nothing on that list of input widgets."*
 *
 *  So this returns nothing in three states, and all three are ordinary rather than edge cases:
 *  a workflow in no project, which membership being optional makes reachable; the first workflow
 *  of a new project, which is every project's first step; and a project whose other workflows
 *  hold no shareable input. The caller shows no section at all rather than an empty one, because a
 *  control that is empty until a second workflow exists advertises sharing before there is
 *  anything to share. */
export function siblingInputs(currentKey:string,projects:readonly Project[],saved:Record<string,unknown>):SiblingInput[] {
  const project=projectOfWorkflow(currentKey,projects);
  if(!project)return [];
  const found:SiblingInput[]=[];
  for(const key of project.workflows){
    if(key===currentKey)continue;
    const workflow=saved[key];
    if(!isRecord(workflow)||!Array.isArray(workflow.nodes))continue;
    const workflowName=typeof workflow.name==='string'&&workflow.name?workflow.name:key;
    for(const node of workflow.nodes){
      if(!isRecord(node)||typeof node.type!=='string'||!SHAREABLE_INPUT_TYPES.includes(node.type))continue;
      const params=isRecord(node.params)?node.params:{};
      const data=params.data;
      const records=isRecord(data)&&Array.isArray(data.features)?data.features.length
        :isRecord(data)&&Array.isArray(data.rows)?data.rows.length
        :isRecord(data)&&Array.isArray(data.sequences)?data.sequences.length
        :isRecord(data)&&isRecord(data.summary)&&typeof data.summary.tipCount==='number'?data.summary.tipCount
        :isRecord(data)&&Array.isArray(data.nodes)?data.nodes.length:null;
      found.push({workflowKey:key,workflowName,nodeId:String(node.id??''),type:node.type,
        label:typeof params.label==='string'&&params.label?params.label:node.type,
        records,...(typeof params.dataRef==='string'?{dataRef:params.dataRef}:{})});
    }
  }
  return found;
}

/** The STUDY AREAS of the other workflows of this project, for reuse in the one being edited.
 *
 *  The practitioner, 2026-10-31: *"if the widget is used in a new workflow within a project, there
 *  should be a dropdown ... of existing study areas in the project to import to this workflow."*
 *
 *  A SIBLING OF `siblingInputs`, NOT A CASE OF IT, and the separation is the point. `siblingInputs`
 *  exists to move an acquired PAYLOAD between workflows without storing it twice, which is why its
 *  entries carry a record count and a `dataRef` and why its door is the palette: what it offers is
 *  a node to add. A study area is 116 bytes of geometry on the node itself -- no `data`, no
 *  `dataRef`, nothing for `keepDataset` to deduplicate -- and the thing a practitioner wants is not
 *  a second node but THIS one, filled. So it is collected separately and offered where the shape is
 *  chosen, and `study_area` stays out of SHAREABLE_INPUT_TYPES: putting it there would lengthen the
 *  palette group the request is trying to shorten.
 *
 *  READ FROM STORAGE AS IT SITS. `dehydrateWorkflow` drops only `params.data` behind a `dataRef`,
 *  so a study area's geometry is inline in the saved workflow and needs no hydration to read.
 *
 *  Refusals are silent and per-node: a workflow that cannot be read, a node that is not a drawn
 *  area, an area nobody has drawn yet, a selection mode this application does not name. Each is a
 *  thing there is nothing to offer FROM, not an error to report at the far end of a dropdown. */
export interface SiblingArea {
  workflowKey:string; workflowName:string; nodeId:string; label:string;
  selectionMode:'bbox'|'polygon'|'circle';
  geometry:Boundary;
  /** THE PUBLISHED OUTLINE IT WAS ACQUIRED FROM, carried WHOLE so the copy does not claim to
   *  have been drawn here. Kept as the declared type rather than the three fields a dropdown
   *  shows: `BoundaryProvenance` also carries the licence, the licence's source, the year
   *  represented and the published hash, and an area reused without them is an area whose terms
   *  of use stopped travelling with it at the workflow boundary. */
  boundary?:BoundaryProvenance;
  vertices:number;
}

export const areaVertices=(g:Boundary):number=>
  (g.type==='MultiPolygon'?g.coordinates.flat():g.coordinates)
    .reduce((n,ring)=>n+ring.length,0);

export function siblingAreas(currentKey:string,projects:readonly Project[],
  saved:Record<string,unknown>):SiblingArea[]{
  const project=projectOfWorkflow(currentKey,projects);
  if(!project)return [];
  const found:SiblingArea[]=[];
  for(const key of project.workflows){
    if(key===currentKey)continue;
    const workflow=saved[key];
    if(!isRecord(workflow)||!Array.isArray(workflow.nodes))continue;
    const workflowName=typeof workflow.name==='string'&&workflow.name?workflow.name:key;
    for(const node of workflow.nodes){
      if(!isRecord(node)||node.type!=='study_area')continue;
      const params=isRecord(node.params)?node.params:{};
      if(params.source!=='drawn')continue;
      const mode=params.selectionMode;
      if(mode!=='bbox'&&mode!=='polygon'&&mode!=='circle')continue;
      const g=params.geometry;
      if(!isRecord(g)||!Array.isArray(g.coordinates)||!g.coordinates.length)continue;
      if(g.type!=='Polygon'&&g.type!=='MultiPolygon')continue;
      const geometry=g as unknown as Boundary;
      const from=params.boundary;
      found.push({workflowKey:key,workflowName,nodeId:String(node.id??''),
        label:typeof params.label==='string'&&params.label.trim()?params.label:'Study area',
        selectionMode:mode,geometry,vertices:areaVertices(geometry),
        // TAKEN AS IT SITS, on one structural check. Validating the whole of
        // `BoundaryProvenance` here would mean a second copy of a contract that
        // `validateAreaParams` already enforces on the way in and on the way out; what this
        // guards against is a node whose `boundary` is absent or is not an object at all.
        ...(isRecord(from)&&typeof from.boundaryID==='string'
          ?{boundary:from as unknown as BoundaryProvenance}:{})});
    }
  }
  return found;
}

/** The digest a shared payload is stored under.
 *
 *  SHA-256 over the payload as JSON. Not a security boundary and not a canonical serialisation:
 *  key order comes from whatever produced the object, so two payloads that are equal as values but
 *  were built differently would get different digests. That costs a missed deduplication, which is
 *  the harmless direction. The case this has to get right is the common one -- several workflows
 *  holding `structuredClone`s of one imported file, which preserve key order exactly -- and there
 *  the digests agree. */
/** A TABLE'S ROWS, KEPT BY CONTENT in the dataset store rather than inside the saved workflow (experiment 175).
 *  The practitioner, 2026-11-04: *"We need to move tables to IndexedDB"*. Synchronous, because a save is: a 64-bit
 *  content hash (cyrb53, two independent 32-bit lanes) of the table as JSON, computed on every save -- not cached by
 *  object, because a table edited in place would keep a key that no longer describes it; its cost is measured. A
 *  collision would need two different tables with the same 64 bits, and costs a wrong table where it happens --
 *  which is why the key names the table's row count too, a second, cheap disagreement. */
export function tableDataKey(table:{rows:unknown[]}):string{return contentKey('table',table.rows.length,table);}

/** A STUDY AREA'S OUTLINE AND ITS EARLIER EXTENTS, KEPT BY CONTENT, as a table's rows are. Uganda at ADM0 is 43,116
 *  vertices, about 1.4 MB, past what localStorage could hold beside anything else (found 2026-11-05). Recomputed on
 *  every save, so an edited outline gets a new key and a stale one can never stand in for it. */
/** A SATELLITE CATALOG SEARCH, kept in the payload store like a table (experiment 182): sixteen years of MODIS over Rio
 *  de Janeiro is 2,891 items and 5.9 MB, more than the whole of local storage. */
/** A KEY MADE ONCE PER OBJECT (an outside review of 0.203 to 0.210, 2026-12-02): every save stringified and hashed every
 *  kept search, 85 MB for one literature search, on each edit. A search and an appraisal are replaced, never changed in
 *  place, by every editor that writes them, so the same object always has the same key. */
const keyOfObject=new WeakMap<object,string>();
const keyedOnce=(value:object,make:()=>string)=>{let k=keyOfObject.get(value);if(k===undefined){k=make();keyOfObject.set(value,k);}return k;};
export function searchPayloadKey(search:{items?:unknown[]}):string{
  return keyedOnce(search,()=>contentKey('search',search.items?.length??0,search));
}
/** APPRAISE WORKS' DECISIONS, kept by content (0.210): screening 25,634 works is 25,634 decisions at the first stage. */
export function appraisalPayloadKey(appraisal:{decisions?:unknown[]}):string{
  return keyedOnce(appraisal,()=>contentKey('appraisal',appraisal.decisions?.length??0,appraisal));
}
/** ANY STEP'S LARGE DATA, keyed by its content (2026-11-10): the worked examples' points and networks are built into
 *  the application and were nonetheless saved inline in every workflow, twice, 1.6 MB of a 5 MB store for the
 *  examples alone. Keys made here start `data-`, so a save can tell its own key from a reference a download gave. */
export const INLINE_DATA_LIMIT=32_768;
export function dataPayloadKey(data:unknown,text?:string):string{
  const features=(data as {features?:unknown[];nodes?:unknown[]})?.features??(data as {nodes?:unknown[]})?.nodes;
  return keyOfText('data',Array.isArray(features)?features.length:0,text??JSON.stringify(data));
}
export function areaPayloadKey(area:{geometry:unknown;revisions?:unknown;boundary?:unknown}):string{
  const g=area.geometry as {type?:string;coordinates?:unknown}|null;
  const vertices=(()=>{let n=0;const walk=(v:unknown):void=>{if(Array.isArray(v)&&typeof v[0]==='number')n++;else if(Array.isArray(v))v.forEach(walk);};walk(g?.coordinates);return n;})();
  // THE UNITS GO WITH THE OUTLINE THEY NAME (2026-12-01): the world's countries name 31,309 polygons, 2.2 MB.
  const units=(area.boundary as {units?:unknown[]}|undefined)?.units;
  return contentKey('area',vertices,{geometry:area.geometry,revisions:area.revisions??[],...(units?.length?{units}:{})});
}

function contentKey(prefix:string,count:number,value:unknown):string{return keyOfText(prefix,count,JSON.stringify(value));}
function keyOfText(prefix:string,count:number,text:string):string{
  let h1=0xdeadbeef,h2=0x41c6ce57;
  for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677);}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
  h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
  return `${prefix}-${count}-${(h2>>>0).toString(16).padStart(8,'0')}${(h1>>>0).toString(16).padStart(8,'0')}`;
}

export async function payloadDigest(payload:unknown):Promise<string>{
  const bytes=new TextEncoder().encode(JSON.stringify(payload));
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return [...new Uint8Array(hash)].map(byte=>byte.toString(16).padStart(2,'0')).join('');
}

/** Replace each referenced payload with its digest, for writing to storage.
 *
 *  The inverse of `hydrateWorkflow`. A node keeps `dataRef` and loses `data`, so one payload is
 *  written once to the dataset store instead of once per workflow that uses it. Returns a shallow
 *  rebuild rather than mutating: the workflow in memory must keep its payload, because everything
 *  except the storage layer expects it to be there. */
/** EVERY PAYLOAD A NODE HOLDS, with the key it is kept under: its data, a wide table's source, a study area's
 *  outline. One list, so the places that write payloads cannot each forget a different one. */
export function payloadsOf(params:Record<string,unknown>):[string,unknown][]{
  const out:[string,unknown][]=[];
  if(typeof params.dataRef==='string'&&params.data!==undefined)out.push([params.dataRef,params.data]);
  if(typeof params.sourceRef==='string'&&params.sourceTable!==undefined)out.push([params.sourceRef,params.sourceTable]);
  if(typeof params.areaRef==='string'&&params.geometry!==undefined&&params.geometry!==null)
    out.push([params.areaRef,{geometry:params.geometry,revisions:params.revisions??[],
      ...((params.boundary as {units?:unknown[]}|undefined)?.units?.length?{units:(params.boundary as {units:unknown[]}).units}:{})}]);
  if(typeof params.searchRef==='string'&&params.search!==undefined&&params.search!==null)out.push([params.searchRef,params.search]);
  if(typeof params.dictionaryRef==='string'&&params.dictionary!==undefined)out.push([params.dictionaryRef,params.dictionary]);
  if(typeof params.appraisalRef==='string'&&params.appraisal!==undefined&&params.appraisal!==null)out.push([params.appraisalRef,params.appraisal]);
  return out;
}

/** `held` answers whether a digest is actually in the payload store.
 *
 *  Stripping a payload the store does not hold writes a workflow that cannot be read back. That
 *  is not hypothetical: an encrypted project arrives from another device carrying BOTH the data
 *  and the reference, and its payload has never been seen here. Dehydrating it on the first save
 *  left a reference pointing at nothing, and the next reload refused the workflow -- correctly,
 *  since a missing payload is a refusal rather than an empty input, which made an imported
 *  project look like it had vanished. Found 2026-10-20 while testing the round trip the
 *  practitioner asked for. Called without `held`, nothing is stripped, which is the safe default
 *  for every caller that does not know what the store contains. */
/** A REFERENCE DESCRIBES THE PAYLOAD IT WAS COMPUTED FROM, AND NOTHING ELSE.
 *
 *  Reproduced in the running application on 2026-10-31, on a point layer imported from a sibling
 *  workflow: delete a record, press Save edits, and the dialog closes reporting success. What is
 *  written is the node holding its INHERITED `dataRef` and the new data; `save()` skips its
 *  repair write because that digest is already in the store, `dehydrateWorkflow` strips the new
 *  data behind the old reference, and the reload hydrates the payload the digest names. The
 *  deleted record comes back. Nothing refuses, because no digest is ever checked against the
 *  payload it claims to describe.
 *
 *  Seven places write a `dataRef` and NOT ONE clears it, while four editors overwrite
 *  `params.data` without touching it -- so this is a property of the pair, not a bug in any one
 *  of them, and fixing it at four call sites would leave the fifth to find it again. It is
 *  reconciled here because `change` is the one gate every edit passes through.
 *
 *  THE RULE: data rewritten and the digest left alone means the digest is now a claim about
 *  bytes that are gone. The reference is dropped and the payload becomes the node's own, inline.
 *  Compared by REFERENCE rather than by value: every editor hands back a `structuredClone`, so a
 *  new object is exactly the signal, and hashing on every edit would charge a megabyte payload
 *  for a label change. A path that sets both -- every acquisition does -- changes the digest too
 *  and is left alone.
 *
 *  WHAT THIS DOES NOT DO. It does not recompute the digest, which would keep the deduplication
 *  across the edit; `payloadDigest` is asynchronous and this gate is not. The edited node goes
 *  inline and is shared again the next time somebody imports it. Nor does it drop the payload it
 *  stopped referencing: there is no reference counting, and deleting a payload another workflow
 *  may hold is the one failure worse than keeping an orphan. Both are recorded rather than
 *  half-done. */
export interface HeldPayload {data:unknown; ref:unknown;
  /** Which other kept payloads the node held before the edit: one gone after it is a clear, and its reference goes too. */
  held?:Record<string,boolean>}
/** Each kind of kept payload beside the reference that names it in the store. */
const KEPT_PAIRS=[['geometry','areaRef'],['search','searchRef'],['appraisal','appraisalRef'],['sourceTable','sourceRef'],
  ['dictionary','dictionaryRef']] as const;
/** What each node holds RIGHT NOW, captured before an edit runs. Reference identity is the whole
 *  point, so this must be taken from the live workflow and never from a clone. */
export const heldPayloadsOf=(w:{nodes:readonly {id:string;params:unknown}[]}):Map<string,HeldPayload>=>
  new Map(w.nodes.map(n=>{const p=(n.params as Record<string,unknown>)??{};
    return [n.id,{data:p.data,ref:p.dataRef,held:Object.fromEntries(KEPT_PAIRS.map(([field])=>[field,p[field]!==undefined&&p[field]!==null]))}];}));

export function reconcilePayloadRefs(before:Map<string,HeldPayload>,
  w:{nodes:readonly {id:string;params:unknown}[]}):void{
  for(const node of w.nodes){
    const was=before.get(node.id);
    if(!was)continue;                                    // a node added by this edit, not rewritten
    const params=node.params as Record<string,unknown>;
    // DATA CLEARED IN THIS EDIT TAKES ITS REFERENCE WITH IT, or the next load would put the cleared data back.
    for(const [field,ref] of KEPT_PAIRS)if(was.held?.[field]&&(params[field]===undefined||params[field]===null))delete params[ref];
    if(was.data!==undefined&&params.data===undefined)delete params.dataRef;
    if(typeof params.dataRef!=='string'||params.dataRef!==was.ref)continue;
    if(params.data===was.data)continue;
    delete params.dataRef;
  }
}

export function dehydrateWorkflow<T extends {nodes:unknown[]}>(workflow:T,held:(digest:string)=>boolean=()=>false):T{
  return {...workflow,nodes:workflow.nodes.map(node=>{
    if(!isRecord(node)||!isRecord(node.params))return node;
    let params=node.params;
    // A wide table's source file goes the same way as data, under its own reference.
    if(typeof params.sourceRef==='string'&&params.sourceTable!==undefined&&held(params.sourceRef)){
      const {sourceTable:_source,...rest}=params;params=rest;}
    // A study area's outline and history go the same way, under `areaRef`.
    if(typeof params.areaRef==='string'&&params.geometry!==undefined&&held(params.areaRef)){
      const {geometry:_geometry,revisions:_revisions,...rest}=params;params=rest;
      const b=rest.boundary as {units?:unknown[]}|undefined;
      if(b?.units){const {units:_units,...kept}=b;params={...rest,boundary:kept};}}
    // A catalog search's items go the same way, under `searchRef`.
    if(typeof params.searchRef==='string'&&params.search!==undefined&&held(params.searchRef)){
      const {search:_search,...rest}=params;params=rest;}
    // Appraise works' decisions, under `appraisalRef`.
    if(typeof params.appraisalRef==='string'&&params.appraisal!==undefined&&held(params.appraisalRef)){
      const {appraisal:_appraisal,...rest}=params;params=rest;}
    // A table's data dictionary, under `dictionaryRef`.
    if(typeof params.dictionaryRef==='string'&&params.dictionary!==undefined&&held(params.dictionaryRef)){
      const {dictionary:_dictionary,...rest}=params;params=rest;}
    if(typeof params.dataRef!=='string'||params.data===undefined||!held(params.dataRef))
      return params===node.params?node:{...node,params};
    const {data:_omitted,...rest}=params;
    return {...node,params:rest};
  })};
}

/** Put each referenced payload back, before anything else reads the workflow.
 *
 *  `validateWorkflow` runs `validateGeoJSON(node.params.data)` on every point input, so a node
 *  holding a reference and no payload is REFUSED. That is why hydration happens here, between
 *  parsing storage and validating it, rather than inside the widgets: the reference exists on disk
 *  and nowhere else.
 *
 *  A reference whose payload is missing is a refusal, not an empty collection. An input that
 *  silently became zero records would run and produce a clean, wrong answer, which is the one
 *  outcome worse than failing to open. */
export function hydrateWorkflow(raw:unknown,datasets:Record<string,unknown>,clone=false):unknown{
  if(!isRecord(raw)||!Array.isArray(raw.nodes))return raw;
  const missing:string[]=[];
  const nodes=raw.nodes.map(node=>{
    if(!isRecord(node)||!isRecord(node.params))return node;
    let params=node.params;
    if(typeof params.sourceRef==='string'&&params.sourceTable===undefined){
      const source=datasets[params.sourceRef];
      if(source===undefined){missing.push(`${String(node.id??node.type??'a step')} (${params.sourceRef.slice(0,19)})`);return node;}
      params={...params,sourceTable:clone?structuredClone(source):source};
    }
    if(typeof params.areaRef==='string'&&params.geometry===undefined){
      const area=datasets[params.areaRef] as {geometry?:unknown;revisions?:unknown[]}|undefined;
      if(area===undefined){missing.push(`${String(node.id??node.type??'a step')} (${params.areaRef.slice(0,19)})`);return node;}
      const kept=clone?structuredClone(area):area;
      params={...params,geometry:kept.geometry??null,...(kept.revisions?.length?{revisions:kept.revisions}:{})};
      const units=(kept as {units?:unknown[]}).units,b=params.boundary as Record<string,unknown>|undefined;
      if(units?.length&&b&&!b.units)params={...params,boundary:{...b,units}};
    }
    if(typeof params.searchRef==='string'&&params.search===undefined){
      const search=datasets[params.searchRef];
      if(search===undefined){missing.push(`${String(node.id??node.type??'a step')} (${params.searchRef.slice(0,19)})`);return node;}
      params={...params,search:clone?structuredClone(search):search};
    }
    if(typeof params.appraisalRef==='string'&&params.appraisal===undefined){
      const appraisal=datasets[params.appraisalRef];
      if(appraisal===undefined){missing.push(`${String(node.id??node.type??'a step')} (${params.appraisalRef.slice(0,19)})`);return node;}
      params={...params,appraisal:clone?structuredClone(appraisal):appraisal};
    }
    if(typeof params.dictionaryRef==='string'&&params.dictionary===undefined){
      const dictionary=datasets[params.dictionaryRef];
      if(dictionary===undefined){missing.push(`${String(node.id??node.type??'a step')} (${params.dictionaryRef.slice(0,19)})`);return node;}
      params={...params,dictionary:clone?structuredClone(dictionary):dictionary};
    }
    if(typeof params.dataRef!=='string'||params.data!==undefined)return params===node.params?node:{...node,params};
    const payload=datasets[params.dataRef];
    if(payload===undefined){missing.push(`${String(node.id??node.type??'a step')} (${params.dataRef.slice(0,12)})`);return node;}
    return {...node,params:{...params,data:clone?structuredClone(payload):payload}};
  });
  if(missing.length)throw new Error(`Shared input data is missing for ${missing.join(', ')}. `
    +'The project holds a reference to data this device no longer has. Import the project again, or the workflow it came from.');
  return {...raw,nodes};
}

/** WHERE EACH STEP'S LARGE DATA GOES: a reference by content, so the data is kept in the payload store and the workflow
 *  in the workspace store holds the reference. One function for save and for import (2026-12-01): an imported project
 *  was written whole into local storage, so the open-access example, 115.7 MB, could not be imported at all. */
/** `sized` is told each data payload's size as it is keyed, its length as text, so the storage line need not measure it
 *  again (0.228: 770 ms on opening the DRC street networks). */
export function assignPayloadRefs(workflow:{nodes:{type:string;params:unknown}[]},sized?:(key:string,length:number)=>void):void{
  // TABLES ARE KEPT IN THE DATASET STORE, by content, like every other input's data: inline, a wide file of 92 columns
  // already failed to save, and no larger table could (experiment 175). A table with no rows here -- one fetched and
  // not yet read on this device -- has nothing to keep.
  for(const node of workflow.nodes){
    if(node.type!=='table_input')continue;
    const params=node.params as {data?:{rows?:unknown[]};dataRef?:string};
    if(params.data?.rows?.length){const key=tableDataKey(params.data as {rows:unknown[]});if(params.dataRef!==key)params.dataRef=key;}
    // A REFERENCE WITHOUT ITS DATA IS KEPT (an outside review of 0.203 to 0.210, 2026-12-02): a project exported without
    // some payloads carries their references, and deleting them here left the step no way back to its data. A table
    // present with no rows still has nothing to keep; data cleared in an edit is seen by reconcilePayloadRefs.
    else if(params.data!==undefined)delete params.dataRef;
  }
  // AN ACQUIRED STUDY AREA'S OUTLINE goes the same way, keyed by its content on every save: a published jurisdiction is
  // what runs large (Uganda at ADM0, 1.4 MB), as an acquired polygon layer is. A shape drawn by hand stays inline, where
  // it is small and is read as it sits.
  for(const node of workflow.nodes){
    if(node.type!=='study_area')continue;
    const params=node.params as {source?:string;geometry?:unknown;revisions?:unknown;areaRef?:string;boundary?:unknown};
    if(params.source==='drawn'&&params.geometry&&params.boundary){const key=areaPayloadKey(params as {geometry:unknown});if(params.areaRef!==key)params.areaRef=key;}
    else if(params.geometry!==undefined)delete params.areaRef;
  }
  // EVERY OTHER STEP'S LARGE DATA goes the same way, whatever brought it: a worked example's points or street network as
  // much as a download (2026-11-10, a practitioner's store at 4.5 MB of 5.2 MB). A reference a download gave is kept; a
  // key made here is remade when the data changes.
  for(const node of workflow.nodes){
    if(node.type==='table_input')continue;
    const params=node.params as {data?:unknown;dataRef?:string};
    if(params.data===undefined||params.data===null||typeof params.data!=='object')continue;
    if(params.dataRef&&!params.dataRef.startsWith('data-'))continue;
    // ONE TEXT FOR THE SIZE AND THE KEY (0.228): written out twice, the DRC example's 119 MB network cost 0.7 s a save.
    const text=JSON.stringify(params.data);
    if(text.length<INLINE_DATA_LIMIT){if(params.dataRef?.startsWith('data-'))delete params.dataRef;continue;}
    const key=dataPayloadKey(params.data,text);if(params.dataRef!==key)params.dataRef=key;sized?.(key,text.length);
  }
  // A CATALOG SEARCH'S ITEMS go the same way (experiment 182): sixteen years of MODIS is 5.9 MB, more than local
  // storage holds, and a node that could not be saved was added on screen and lost.
  for(const node of workflow.nodes){
    // A LITERATURE SEARCH TOO (0.210): every page read, three terms gave 85 MB, and a search kept inline could not be saved.
    if(node.type!=='search_satellite_catalog'&&node.type!=='find_literature_for_terms')continue;
    const params=node.params as {search?:{items?:unknown[]};searchRef?:string};
    if(params.search){const key=searchPayloadKey(params.search);if(params.searchRef!==key)params.searchRef=key;}
    else if(params.search===null)delete params.searchRef;
  }
  // APPRAISE WORKS' DECISIONS go the same way (0.210).
  for(const node of workflow.nodes){
    if(node.type!=='appraise_works')continue;
    const params=node.params as {appraisal?:{decisions?:unknown[]};appraisalRef?:string};
    if(params.appraisal){const key=appraisalPayloadKey(params.appraisal);if(params.appraisalRef!==key)params.appraisalRef=key;}
    else if(params.appraisal===null)delete params.appraisalRef;
  }
}
