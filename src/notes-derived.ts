import type {WorkflowNode} from './types.js';
import type {InputProvenance} from './input-provenance.js';
import {attributionFor,renderCitation,citationGaps} from './input-provenance.js';
import {METHOD_CITATION_STYLE} from './equations.js';
import type {DerivedNote,QuotedNote,AuthoredNote,CitedWork} from './notes.js';
import type {Appraisal} from './appraise-works.js';
import {noteInForce} from './appraise-works.js';
import type {Work} from './literature-search.js';

/** THE SOURCES A WORKFLOW CAN CITE WITHOUT BEING ASKED TWICE.
 *
 *  Experiment 141, trying the design on a real write-up: *"References are the one section a
 *  workflow can write by itself."* This is that, built. A practitioner who told an input widget
 *  what its data is and where it came from has already written the Methods sentence that cites
 *  it; reading it back is not authorship and should not be charged as if it were.
 *
 *  Nine of the Notes Board prototype's fourteen cards are this kind.
 *
 *  WHAT IS NOT HERE. A node with no provenance yields no note -- an absent declaration is a fact
 *  about the workflow and inventing a citation for it would be the worst thing this module could
 *  do. `citationGaps` already reports what a declaration is missing, and is the right place for
 *  that complaint; silence here is not a gap being hidden, it is a gap living where it is
 *  reported.
 */

/** Every input that declares its provenance, as one `source` note apiece in Methods.
 *
 *  `Methods` because a source is part of how the study was made, which is where IMRaD puts it and
 *  where 141 found the example's own README had already put it. The same note is not repeated for
 *  a source two workflows share: the id is the node's, and a reader meets the citation once. */
export function derivedNotes(nodes:readonly WorkflowNode[],
  /** Which workflow these inputs belong to. Part of the note's id, because a node id is unique
   *  only inside its own canvas: the South London example has a node called `table-viii` in three
   *  of its six workflows and `table-xii` in two, so a project-wide graph keyed on the node alone
   *  would join three different citations into one. Measured, not supposed. */
  workflowKey?:string):DerivedNote[]{
  const made:DerivedNote[]=[];
  const seen=new Set<string>();
  for(const node of nodes){
    // A RASTER'S SOURCE, as Raster input records it with its window (2026-11-14: WorldPop's and GRID3's citations, with
    // their DOIs, reached no write-up). Its citation is the reference; its licence, the attribution.
    const raster=node.type==='raster_input'?(node.params as {asset?:{provenance?:{title?:string;provider?:string;downloadURL?:string;
      citation?:string;license?:string;temporalCoverage?:string}}}).asset?.provenance:undefined;
    if(raster?.title?.trim()){
      const key=`raster\u0000${raster.title.trim()}`;
      if(seen.has(key))continue;seen.add(key);
      const reference=raster.citation?.trim()||[raster.provider?.trim(),raster.downloadURL?.trim()].filter(Boolean).join('. ');
      const owned=(node.params as {noteId?:string}).noteId?.trim();
      made.push({kind:'derived',id:owned||`derived:${workflowKey||'workflow'}/${node.id}`,section:'Methods',fn:'source',
        text:raster.title.trim(),...(raster.license?.trim()?{detail:raster.license.trim()}:{}),...(reference?{reference}:{}),nodeId:node.id});
      continue;
    }
    const provenance=(node.params as {provenance?:InputProvenance}).provenance;
    if(!provenance)continue;
    // What the data IS, in the practitioner's own words. Without that there is nothing to say
    // about it that a reader could use, and the attribution alone is a licence line rather than
    // a sentence in a write-up.
    const what=provenance.what?.trim();
    if(!what)continue;
    const detail=attributionFor(provenance).trim();
    const rendered=provenance.citation&&!citationGaps(provenance).length?renderCitation(provenance,METHOD_CITATION_STYLE)?.trim():undefined;
    const reference=rendered||[provenance.source?.trim(),provenance.url?.trim()&&`${provenance.url.trim()}${provenance.retrieved?` (accessed ${provenance.retrieved})`:''}`]
      .filter(Boolean).join('. ');
    // One citation, however many widgets rest on it. Two workflows reading the same table is one
    // source in a reference list, and a write-up that says it twice reads as two.
    const key=`${what}\u0000${detail}`;
    if(seen.has(key))continue;
    seen.add(key);
    // STABLE ACROSS RUNS, which is what a link needs. A UUID minted while the run is happening
    // would be a new id every run, so every edge pointing at this note would break on the next
    // one -- the opposite of what connecting notes is for. The identity is therefore derived from
    // the thing that owns the note, and a widget that has been given an id of its own uses that.
    const owned=(node.params as {noteId?:string}).noteId?.trim();
    made.push({kind:'derived',
      id:owned||`derived:${workflowKey||'workflow'}/${node.id}`,
      section:'Methods',fn:'source',
      text:what,...(detail?{detail}:{}),...(reference?{reference}:{}),nodeId:node.id});
  }
  return made;
}

/** A WORK AS A CITATION, from what the search said of it: its authors as written, split at the last space, its title, its
 *  journal and its DOI. Read back, not looked up. */
function citedWork(work:Work,pmcid:string,read:string):CitedWork{
  const names=work.authorships?.length?work.authorships.map(a=>a.name):work.authors?[work.authors]:[];
  const authors=names.map(name=>{const t=name.trim(),at=t.lastIndexOf(' ');return at<0?{family:t}:{family:t.slice(at+1),given:t.slice(0,at)};});
  return {citation:{type:'article',authors,title:work.title,...(work.journal??work.venue?{container:work.journal??work.venue}:{}),
    ...(work.doi?{doi:work.doi}:{})},published:work.year?String(work.year):'',
    url:`https://europepmc.org/article/PMC/${pmcid}`,retrieved:read.slice(0,10)};
}

/** THE PASSAGES KEPT IN APPRAISE WORKS, AS NOTES (experiment 240, step 4). Each passage is the source's words, a quoted
 *  note citing its work; the note its reader wrote from it, the one in force, is theirs, an authored note about the quote
 *  citing the same work. Placed in the Introduction, where the literature a study rests on is read; moved like any note. A
 *  passage whose work the table no longer carries is left out, as it has nothing to cite. */
export function keptPassageNotes(nodeId:string,appraisal:Appraisal|undefined,works:ReadonlyMap<string,Work>,
  workflowKey?:string):(QuotedNote|AuthoredNote)[]{
  const made:(QuotedNote|AuthoredNote)[]=[];
  for(const mark of appraisal?.marks??[]){
    const work=works.get(mark.work);if(!work)continue;
    const cited=citedWork(work,mark.pmcid,mark.read),id=`kept:${workflowKey||'workflow'}/${nodeId}/${mark.id}`;
    made.push({kind:'quoted',id,section:'Introduction',quote:mark.selector.exact,works:[cited],nodeId});
    const note=noteInForce(appraisal,mark.id);
    if(note)made.push({kind:'authored',id:`${id}/note`,section:'Introduction',text:note.words,author:note.by.id??note.by.name,
      about:id,works:[cited],nodeId});
  }
  return made;
}
