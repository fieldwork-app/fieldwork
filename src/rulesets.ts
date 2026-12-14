/** The rulesets this build carries, as declared data rather than template literals.
 *
 *  Four widgets existed whose only difference was which rules they ran — `policy`,
 *  `access_policy`, `xpert` and `facility_audit` — and all four carried their rules as template
 *  literals inside the execution path. `policy`'s own description read "Apply N3 rules with
 *  EYE-JS", as though rules were an input. They were not.
 *
 *  This is the first half of that merge, and it is deliberately behaviour-preserving: the rules
 *  move out, the widgets stay, and `tests/rulesets.test.mjs` asserts the assembled text is
 *  **byte-identical** to what the literals produced. A merge that changed a conclusion while
 *  claiming to relocate rules would be impossible to argue about afterwards.
 *
 *  Bundled rather than fetched, for the same reason compositions are: Fieldwork runs offline, so
 *  a ruleset reaching a practitioner is a build decision.
 *
 *  What declaring them exposed, which is the point of declaring them: of the three, **one has a
 *  cited basis**. `nb06-evidence` carries NB06 and three papers. The other two carry disclaimers
 *  in place of a source — "Threshold is illustrative", "not a clinical recommendation or routed
 *  travel time". Those are honest and they are not citations, and a template literal in an
 *  execution path kept the difference invisible.
 */
import {sha256OfText} from './sha256-stream.js';
import type {EvidenceReference} from './evidence.js';
import {normaliseDoi,UNSTATED,type InputProvenance} from './input-provenance.js';
import type {PortType} from './types.js';
import extractContract from '../rulesets/extract-contract/1.0.0.json' with {type:'json'};
import extractContract11 from '../rulesets/extract-contract/1.1.0.json' with {type:'json'};
import compareLevel from '../rulesets/compare-level-to-elevation/1.0.0.json' with {type:'json'};
import sevenOneSeven from '../rulesets/seven-one-seven/1.0.0.json' with {type:'json'};
import sevenOneSeven2 from '../rulesets/seven-one-seven/2.0.0.json' with {type:'json'};

export interface RulesetParameter {
  name:string; role:string; type:string; unit?:string; min?:number; max?:number;
  default?:number; decimals?:number; placeholder:string; meaning:string;
  /** Text parameters only: the shape a stated value must have. A pattern checks FORM, never
   *  truth -- it catches "TODO" and not a plausible wrong answer. */
  pattern?:string;
  /** How the unit reads on screen. The IRI is the identity; this is the label beside the input,
   *  declared rather than derived because deriving 'km' from a QUDT IRI is a guess. */
  unitLabel?:string;
}
/** What a version changed, declared by the version that changed it.
 *
 *  Two rulesets have carried these notes since 2026-10-12 and nothing read them: typed, validated
 *  and shown from 2026-10-15, because a practitioner told that a newer version exists has been
 *  told the least useful half of it. `incompatibility` is what a workflow pinned to the previous
 *  version must change in order to move, and it is required whenever the ports changed -- a port
 *  change breaks what is wired, whatever the version number says about it. */
export interface RulesetChange {
  kind:'major'|'minor'|'patch';
  description:string;
  /** Absent when a workflow can move versions and change nothing else. */
  incompatibility?:string;
  /** What this version stops supporting, for a reader who relied on it. */
  deprecates?:string;
}
/** Something the practitioner must STATE about the data, which the rules never read.
 *
 *  Not a parameter. A parameter tunes the rules and its placeholder must appear in them --
 *  `validate-rulesets.mjs` refuses one that does not -- whereas a citation documents where the
 *  numbers came from and changes no computed value. `sea-level.ts` draws exactly this line on one
 *  question: *does the field say where the data came from, or how to interpret the numbers?*
 *  Parameters are the second kind. These are the first.
 *
 *  Missing ones become `DeclarationGap`s, reported on the widget and never fatal. That is the
 *  practitioner's decision of 2026-10-15 -- *"Provenance is something we can check if uploaded or
 *  not and can be flagged as an alert, not a blocker"* -- and no provenance field changes a single
 *  computed number, so refusing to compute would be a punishment for an unfilled form.
 *
 *  `obligation` records WHY it is asked for, because "the licence requires it" and "a reader will
 *  want it" are different claims and a practitioner deciding what to fill in first needs to tell
 *  them apart. `expectType` is the CSL type a resolved DOI should return: the three AR6 citations
 *  resolve as `book-chapter`, `journal-article` and `dataset`, which a pattern could not have
 *  distinguished (see docs/research/doi-resolution-probe-2026-10-17.md). */
export interface RequiredDeclaration {
  name:string;
  label:string;
  /** `doi` and `licence` are read from what the table's source says (`sourceDeclarationGaps`); `text` and `version`
   *  have no place on a source yet, and are read only from what is stated beside the ruleset. */
  kind:'doi'|'licence'|'text'|'version';
  /** WHAT IT MUST SAY, where the ruleset is for one dataset: its DOI, its SPDX licence. Absent, any statement does. */
  expect?:string;
  meaning:string;
  obligation:'licence'|'interpretation';
  expectType?:string;
}

export interface Ruleset {
  schema:string; id:string; version:string; title:string; released:string;
  /** What the practitioner must state about the data. The rules never read these. */
  requiredDeclarations?:RequiredDeclaration[];
  /** Declared by this version about itself. Absent on a first version, which changed nothing. */
  changes?:RulesetChange[];
  description:string; mustNotBeReadAs:string; rules:string;
  /** The structured form `rules` was compiled from, so a practitioner can READ the rules of a
   *  published ruleset laid out as rules rather than as N3 -- and open them in the same editor
   *  they write their own in.
   *
   *  `scripts/validate-ruleset-sources.mjs` fails the build unless compiling this gives exactly
   *  the N3 above, under consistent variable renaming. Without that gate the editor could show
   *  one rule while the reasoner ran another, which is worse than showing nothing. */
  authored?:{subject:string; comment?:string;
    rules:{any:{all:{field:string;comparator:string;value:string|number|boolean|{setting:string}}[]}[];
      then:{predicate:string;value:string}[]}[]};
  parameters:RulesetParameter[];
  inputContract:{
    factGenerator:string; subjectKind:string; expects:unknown[]; note?:string; knownDefect?:string;
    /** The ruleset's own ports, pinned into a node that hosts it. Declared here because the three
     *  rulesets have three different input sets and two different output port types, which is what
     *  made one widget hosting all three look like a base-contract change. */
    ports:{inputs:[string,PortType][]; output:PortType};
    /** Which port type the classification is assembled into. Each ruleset's consumer expects a
     *  different shape, so the merge collapses the palette and not these. */
    projection:string;
    /** Which parameter of the node this ruleset was extracted from supplies which declared
     *  parameter. `thresholdKm` and `thresholdMin` were one kind of thing in two units with the
     *  unit buried in the name; the ruleset declares one parameter with its unit attached. */
    parameterFrom:Record<string,string>;
    /** Which column of the input supplies which declared predicate, and how to read it.
     *
     *  `parameterFrom` one field over, and the piece that lets a bundled ruleset use the
     *  projection an authored one already uses. Without it the interpreter needs a branch per
     *  program -- four of them in `src/core.ts` on 2026-10-25 -- which is what makes adding a
     *  ruleset a code change rather than a data change. Experiment 65.
     *
     *  Absent on a ruleset whose facts come from a bespoke generator; those are the four. */
    fieldFrom?:{attribute:string; predicate:string; kind:'number'|'boolean'|'term'|'date'|'datetime';
      label?:string; unitLabel?:string}[];
    /** What the TABLE must be, as opposed to what each row must carry.
     *
     *  P1 of experiment 115: "the ruleset widget establishes the contract", and "a table that
     *  cannot satisfy the declaration does not reach the rules". These are the checks about the
     *  dataset rather than a subject -- which columns key it, what unit its values are in, which
     *  values a column may hold -- and they are fatal, because they say HOW TO READ THE NUMBERS:
     *  a change of +0.5 means nothing without the baseline it is measured from.
     *
     *  Distinct from the provenance declarations, which say WHERE THE DATA CAME FROM and are
     *  reported as gaps rather than refused. No provenance field changes a computed number, so
     *  refusing to compute is a punishment for an unfilled form. */
    tableContract?:{
      requiredKeys?:string[];
      allowedUnits?:string[];
      closedVocabulary?:{column:string; values:string[]; meaning:string}[];
      /** Constants about the PUBLISHED DATASET that a reader needs to interpret its numbers,
       *  carried by the ruleset rather than typed into a widget.
       *
       *  The practitioner, 2026-10-26: the provenance "become citation entries for the ruleset".
       *  The dataset's identity and its obligatory citations go to `basis`, which every receipt
       *  already emits; these are the declarations that are not citations but without which the
       *  values mean nothing -- the baseline a change is measured from, above all.
       *
       *  This pins them to the ruleset VERSION, which is the point. Values are not comparable
       *  across dataset versions, so a different dataset version is a different ruleset version
       *  by construction, rather than by a practitioner remembering to retype a field. */
      declares?:{name:string; value:string; meaning:string}[];
    };
    portsNote?:string};
  outputVocabulary:Record<string,unknown>;
  basis:RulesetBasis;
}

/** A ruleset's authority, and whether a reader can get to it.
 *
 *  `evidence` reuses `EvidenceReference` unchanged — the same url-or-pdf-with-digest union that
 *  node references use, so a cited PDF is verified by hash rather than trusted by filename, and
 *  the provenance emitter already knows how to write it.
 *
 *  `unresolvedCitations` exists because restructuring this field found the gap it names. The one
 *  ruleset recorded as having a cited basis cites three papers as author-year strings, which
 *  resolve to nothing a reader can open. No locator was invented to close that; the gap is
 *  recorded, and the ratchet counts resolvable evidence rather than citation strings. */
export interface RulesetBasis {
  status:'published'|'practitioner-agreed'|'illustrative'|'proxy';
  statedBy:string;
  evidence:EvidenceReference[];
  unresolvedCitations:{citation:string; supports?:string; whatWouldResolveIt:string}[];
  note?:string;
  /** THE CITATION CONDITIONS, AS A NOTE TO THE PERSON APPLYING IT (experiment 254, 2026-12-13). The practitioner,
   *  2026-12-12: "There could be a field, special note, that informs the user of the citation conditions"; and, of
   *  experiment 140's provenance port, the note sits "beside it", not in its place. Shown in the Inspector beside the
   *  references, and carried on every receipt with the basis. It requires nothing and checks nothing. */
  citationNote?:string;
}

/** What a run records about the ruleset it applied. Carried on the receipt and emitted into
 *  provenance — never into the facts or the rules. A citation in a rule premise would let the
 *  reasoner draw conclusions from a bibliography, which `tests/evidence.test.mjs` has asserted
 *  against for node references since before rulesets existed. */
export interface RulesetCitation {id:string; version:string; title:string; basis:RulesetBasis;
  /** The sha256 of the ruleset's canonical JSON (0.229, experiment 255's D3): which text was applied. */
  sha256:string}
export const rulesetCitation=(ruleset:Ruleset):RulesetCitation=>
  ({id:ruleset.id,version:ruleset.version,title:ruleset.title,basis:structuredClone(ruleset.basis),sha256:rulesetDigest(ruleset)});

/** WHICH TEXT A PIN NAMES (0.229, experiment 255's D3; lifts the blocker ruleset-pin-has-no-digest, 2026-10-14): the
 *  sha256 of the ruleset's canonical JSON, keys sorted and no whitespace, as a worked example is checked by its file's
 *  digest. The same text gives the same digest in any build. */
const canonicalJson=(v:unknown):string=>Array.isArray(v)?`[${v.map(canonicalJson).join(',')}]`
  :v&&typeof v==='object'?`{${Object.keys(v).sort().filter(k=>(v as Record<string,unknown>)[k]!==undefined)
    .map(k=>`${JSON.stringify(k)}:${canonicalJson((v as Record<string,unknown>)[k])}`).join(',')}}`:JSON.stringify(v);
/** Each object's digest, held while the object is: the digest is of the text given, never of the bundled copy with the
 *  same id and version (review of PR #50), so a changed text has its own. */
const DIGESTS=new WeakMap<object,string>();
export function rulesetDigest(ruleset:Ruleset):string{
  let digest=DIGESTS.get(ruleset);
  if(digest===undefined){digest=sha256OfText(canonicalJson(ruleset));DIGESTS.set(ruleset,digest);}
  return digest;
}

// Both versions of each changed ruleset are carried: a saved workflow pins the version that
// produced its results, and a port type change does not entitle this build to forget the old one.
const BUNDLED=[extractContract,extractContract11,compareLevel,sevenOneSeven,sevenOneSeven2] as unknown as Ruleset[];
/** RETIRED 2026-11-11 with the examples they existed for (docs/audits/old-naledi-audit.md): each ran through code
 *  written for it alone, and Apply ruleset carries no bespoke ruleset code now. A saved pin to one is refused by name. */
export const RETIRED_RULESETS:Readonly<Record<string,string>>={
  'urn:fieldwork:ruleset:outreach-criteria':'Outreach criteria, with the synthetic heat example',
  'urn:fieldwork:ruleset:nb06-evidence':'NB06 diagnostic evidence, with Old Naledi',
  'urn:fieldwork:ruleset:access-review':'Access review, with Old Naledi',
  'urn:fieldwork:ruleset:extent-review':'Extent review, with the rule step of Snow\u2019s outbreak extent',
};
/** RULES WRITTEN IN A WORKFLOW are not a published ruleset: the pin only gives the step its ports. They borrowed a
 *  published ruleset's identity until 2026-11-11, which tied every step that wrote its own rules to that ruleset. */
export const WRITTEN_IN_WORKFLOW='urn:fieldwork:ruleset:written-in-this-workflow';
/** The published ruleset a pin names, or nothing when the pin is rules written in the workflow. */
export const publishedRuleset=(pin:{id:string;version:string;sha256?:string}|undefined):Ruleset|undefined=>
  !pin||pin.id===WRITTEN_IN_WORKFLOW?undefined:resolveRuleset(pin.id,pin.version,pin.sha256);
/** THE TEXT THIS BUILD CARRIES FOR A PIN, to show and to choose again (review of PR #50). A pin whose digest is not
 *  this build's text is refused by a run, and the refusal says to choose the ruleset again in Configure…; resolving it
 *  there threw, so Configure… never opened. Nothing for rules written in the workflow, or an id or version this build
 *  does not carry. */
export function rulesetToShow(pin:{id:string;version:string}|undefined):Ruleset|undefined{
  const found=pin&&pin.id!==WRITTEN_IN_WORKFLOW?INDEX.get(rulesetKey(pin.id,pin.version)):undefined;
  return found?structuredClone(found):undefined;
}
/** Whether a pin names this build's text: it carries the digest of the ruleset this build has at its id and version.
 *  A pin with no digest (saved before 0.229) or another one does not, and choosing it again pins this build's. */
export function pinIsCurrent(pin:{id:string;version:string;sha256?:string}|undefined):boolean{
  const found=pin?INDEX.get(rulesetKey(pin.id,pin.version)):undefined;
  return !!found&&pin!.sha256===rulesetDigest(found);
}
/** The version of this ruleset a practitioner would be offered today, if it is not the one
 *  pinned. Returns nothing when the pin is current.
 *
 *  A pinned version keeps running, deliberately: a rule change changes results, so a saved
 *  workflow replays the rules it was built on. What was missing is that nobody was told a newer
 *  one exists. The practitioner's instruction of 2026-10-14: "when new versions appear, and a
 *  workflow is run that requires an old version, we have to alert the user that there is a newer
 *  version." */
export function supersededBy(id:string,version:string):string|undefined{
  const newer=BUNDLED.filter(r=>r.id===id&&r.version.localeCompare(version,undefined,{numeric:true})>0)
    .map(r=>r.version).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  return newer.at(-1);
}
/** The newer version and what it changed, for a node pinned to an older one.
 *
 *  `changes` is read from every version BETWEEN the pin and the newest, not from the newest
 *  alone, so a pin two versions behind is told about both. `incompatible` is true when any of
 *  them declares an incompatibility, which is what decides whether moving is a click or a
 *  rewiring job. */
export function supersession(id:string,version:string):
  {version:string; changes:RulesetChange[]; incompatible:boolean}|undefined{
  const newest=supersededBy(id,version);
  if(!newest)return undefined;
  const between=BUNDLED.filter(r=>r.id===id
    &&r.version.localeCompare(version,undefined,{numeric:true})>0
    &&r.version.localeCompare(newest,undefined,{numeric:true})<=0)
    .sort((a,b)=>a.version.localeCompare(b.version,undefined,{numeric:true}));
  const changes=between.flatMap(r=>r.changes||[]);
  return {version:newest,changes,incompatible:changes.some(c=>!!c.incompatibility)};
}
// The authored form and its compiler, re-exported here because this module is what the
// application and the tests reach for when they mean "a ruleset". Experiment 106.
export type {AuthoredRuleset,AuthoredRule,AuthoredGroup,AuthoredCondition,AuthoredConclusion,Comparator} from './authored-rules.js';
export {compileAuthoredRuleset,compiledRuleCount,AuthoredRulesetError,RULE_CEILING,authoredUnitProblems} from './authored-rules.js';
export type {FieldBinding} from './authored-application.js';
export {authoredFacts,authoredProjection,authoredConclusions,knownPredicate,termFor,AUTHORED_SUBJECT} from './authored-application.js';
export const rulesetKey=(id:string,version:string)=>`${id}@${version}`;
const INDEX=new Map(BUNDLED.map(r=>[rulesetKey(r.id,r.version),r]));

export const bundledRulesets=():Ruleset[]=>BUNDLED.map(r=>structuredClone(r));

export function resolveRuleset(id:string,version:string,sha256?:string):Ruleset{
  const found=INDEX.get(rulesetKey(id,version));
  // A CHANGED RULESET AT AN UNCHANGED VERSION IS REFUSED (experiment 255's D3): a pin made with a digest runs only the
  // text it was made against. A pin saved before 0.229 has none, and resolves by id and version as it did.
  if(found&&sha256&&rulesetDigest(found)!==sha256)
    throw new Error(`${found.title} ${version} has changed since this workflow pinned it: its rules are not the text the `
      +`pin names (digest ${sha256.slice(0,12)}, this build ${rulesetDigest(found).slice(0,12)}). Choose the ruleset again in Configure… to apply this build's text.`);
  if(found)return structuredClone(found);
  if(RETIRED_RULESETS[id])throw new Error(`This workflow applies ${RETIRED_RULESETS[id]}, a ruleset retired on 2026-11-11. `
    +'Write its rules in Apply ruleset, or rebuild the step, and save the workflow again.');
  const others=BUNDLED.filter(r=>r.id===id).map(r=>r.version);
  throw new Error(others.length
    ?`This build carries ${id} at ${others.join(', ')} and not ${version}. A saved workflow pins a ruleset version because a rule change changes results.`
    :`This build carries no ruleset ${id}.`);
}

/** Bind declared parameters into the rule text.
 *
 *  Every declared parameter must be supplied and every placeholder must be consumed, because the
 *  two failure modes are silent in opposite directions: an unbound placeholder reaches the
 *  reasoner as literal text and matches nothing, so the ruleset concludes nothing and looks like a
 *  dataset full of unknowns; and a value with no placeholder is a knob the practitioner can turn
 *  that changes nothing at all. Refused rather than tolerated.
 *
 *  Decimals are fixed per parameter rather than chosen here, because the shipped rules were
 *  assembled with `toFixed(9)` and the byte-identity test depends on reproducing exactly that. */
/** WHAT A TABLE FAILS OF ITS RULESET'S CONTRACT, as findings a practitioner can act on (experiment 254).
 *
 *  Every failure at once: a file missing three columns and stating no unit says so once, not across four runs. Until
 *  2026-12-13 these stopped the run; the practitioner: "diagnose never refuse if the table is valid (esp SQL
 *  expression) outside of provenance requirements". A table that reaches here was read, so the rules run and each
 *  failure is a data issue on the step. Empty means the table satisfies the contract. */
export function tableContractFindings(
  contract:NonNullable<Ruleset['inputContract']['tableContract']>|undefined,
  table:{keys?:string[]; unit?:string; rows?:{key:Record<string,unknown>}[]}|undefined,
):import('./authored-application.js').DataIssue[]{
  if(!contract||!table)return [];
  const found:import('./authored-application.js').DataIssue[]=[];
  const keys=table.keys??[],rows=table.rows??[];
  for(const key of (contract.requiredKeys??[]).filter((k:string)=>!keys.includes(k)))
    found.push({field:key,why:'contract',kind:'FieldMissing',count:rows.length,of:rows.length,
      says:`The table has no key column ${key}, which this ruleset reads as part of each value's key. Its key columns `
        +`are: ${keys.join(', ')||'none'}. A value without its full key may be read as another's.`});
  if(contract.allowedUnits?.length&&!contract.allowedUnits.includes(String(table.unit??'')))
    found.push({field:'unit',why:'contract',kind:'UnitNotRead',count:rows.length,of:rows.length,
      says:`The table states its values are in "${table.unit??'an unstated unit'}". This ruleset reads `
        +`${contract.allowedUnits.join(' or ')}; the values are kept as stated and not converted.`});
  for(const closed of contract.closedVocabulary??[]){
    if(!keys.includes(closed.column))continue;
    const allowed=new Set(closed.values);
    const at=rows.flatMap((row,i)=>{const v=String(row.key[closed.column]??'');return v&&!allowed.has(v)?[i]:[];});
    const outside=[...new Set(at.map(i=>String(rows[i]!.key[closed.column])))];
    if(outside.length)
      found.push({field:closed.column,why:'contract',kind:'ValueNotCoded',count:at.length,of:rows.length,records:at,
        says:`"${closed.column}" holds ${outside.slice(0,3).map(v=>JSON.stringify(v)).join(', ')}`
          +`${outside.length>3?` and ${outside.length-3} more`:''}, outside the declared set `
          +`${closed.values.map((v:string)=>JSON.stringify(v)).join(', ')}. ${closed.meaning}`});
  }
  return found;
}

export function bindParameters(ruleset:Ruleset,values:Record<string,number|string>):string{
  let rules=ruleset.rules;
  for(const parameter of ruleset.parameters){
    const value=values[parameter.name];
    if(value===undefined)
      throw new Error(`${ruleset.title} needs a value for ${parameter.name}: ${parameter.meaning}`);
    // TEXT parameters. A rule can compare a field against a word the practitioner states -- which
    // family value in this file means "includes vertical land motion" -- and not only against a
    // number. Added 2026-10-17; every parameter shipped before it was numeric, which is why a
    // ruleset could ask for a threshold and not for a name.
    //
    // Bound as an N3 string literal, with JSON.stringify doing the escaping, so a value carrying
    // a quote cannot close the literal early and change what the rule says.
    if(parameter.type==='text'){
      const stated=typeof value==='string'?value.trim():'';
      if(!stated)throw new Error(`${ruleset.title} needs a value for ${parameter.name}: ${parameter.meaning}`);
      if(parameter.pattern&&!new RegExp(parameter.pattern).test(stated))
        throw new Error(`${parameter.name} does not look like ${parameter.meaning} An entry of the wrong shape would reach the reasoner and match nothing.`);
      if(!rules.includes(parameter.placeholder))
        throw new Error(`${ruleset.title} declares the parameter ${parameter.name} and its rules never use it.`);
      rules=rules.replaceAll(parameter.placeholder,JSON.stringify(stated));
      continue;
    }
    if(typeof value!=='number')
      throw new Error(`${parameter.name} is a number and was given ${JSON.stringify(value)}.`);
    if(!Number.isFinite(value)||(parameter.min!==undefined&&value<parameter.min)||(parameter.max!==undefined&&value>parameter.max))
      throw new Error(`${parameter.name} must be between ${parameter.min} and ${parameter.max}.`);
    if(!rules.includes(parameter.placeholder))
      throw new Error(`${ruleset.title} declares the parameter ${parameter.name} and its rules never use it.`);
    rules=rules.replaceAll(parameter.placeholder,value.toFixed(parameter.decimals??9));
  }
  const unbound=rules.match(/\{\{[a-zA-Z]+\}\}/);
  if(unbound)throw new Error(`${ruleset.title} left ${unbound[0]} unbound, so its rules would match nothing.`);
  return rules;
}

/** Which required declarations are unstated, as gaps a reader can act on.
 *
 *  Reported, never fatal. The text names the obligation rather than scolding: a licence
 *  obligation is a fact about the data's terms, not a preference of this application. */
export function declarationGaps(
  ruleset:Pick<Ruleset,'requiredDeclarations'>,stated:Record<string,string>|undefined,
):{field:string; says:string}[]{
  const text=(v:unknown)=>typeof v==='string'?v.trim():'';
  return (ruleset.requiredDeclarations??[]).filter(d=>!text(stated?.[d.name])).map(d=>({
    field:d.label,
    says:d.obligation==='licence'
      ? `${d.meaning} The licence this data is published under makes it obligatory, so this is a term of use and not a preference.`
      : `${d.meaning} Without it a reader cannot tell what these numbers mean.`,
  }));
}

/** WHAT THE TABLE'S SOURCE MUST SAY, CHECKED AGAINST WHAT IT SAYS (experiment 115's P2, finished 2026-12-13).
 *
 *  The practitioner, 2026-10-17: *"The input table should carry those citations and those can be checked as required in
 *  the ruleset widget."* And 2026-12-13: *"the user is responsible for identifying the required columns and provenance
 *  as required by the AR6 projection."* So the ruleset says what is required and the steps upstream say what their data
 *  is: `sources` is what each of them states of its source (`provenanceOf`). A DOI is read from the citation or from a
 *  DOI address; a licence is any but `unstated`. Each declaration that none of them states, or states otherwise than
 *  `expect`, is a gap: an alert on the step, never a stop. A `text` or `version` declaration has no place on a source,
 *  and is said to be unchecked rather than passed. */
export function sourceDeclarationGaps(ruleset:Pick<Ruleset,'requiredDeclarations'>,sources:InputProvenance[]):DeclarationGapSaid[]{
  const dois=[...new Set(sources.flatMap(s=>[normaliseDoi(s.citation?.doi),normaliseDoi(s.url)])
    .filter((d):d is string=>!!d).map(d=>d.toLowerCase()))];
  const licences=[...new Set(sources.map(s=>s.licence?.trim()).filter((l):l is string=>!!l&&l!==UNSTATED))];
  const why=(d:RequiredDeclaration)=>d.obligation==='licence'
    ?' The licence this data is published under makes it obligatory, so this is a term of use and not a preference.'
    :' Without it a reader cannot tell what these numbers mean.';
  return (ruleset.requiredDeclarations??[]).flatMap(d=>{
    if(d.kind!=='doi'&&d.kind!=='licence')
      return [{field:d.label,says:`${d.meaning} This application cannot read it from a source, so it is not checked.`}];
    const stated=d.kind==='doi'?dois:licences;
    const named=d.kind==='doi'?(v:string)=>`doi:${v}`:(v:string)=>v;
    const wanted=d.expect?(d.kind==='doi'?d.expect.toLowerCase():d.expect):undefined;
    if(!stated.length)return [{field:d.label,says:`${d.meaning} The table's source does not say it${wanted?`: state ${named(d.expect!)}`:''}, `
      +'in Describe source on the step the table comes from.'+why(d)}];
    if(wanted&&!stated.some(v=>d.kind==='doi'?v===wanted:v.toLowerCase()===wanted.toLowerCase()))
      return [{field:d.label,says:`${d.meaning} The table's source says ${stated.map(named).join(', ')}; this ruleset is for ${named(d.expect!)}.`}];
    return [];
  });
}
export interface DeclarationGapSaid {field:string; says:string}

/** The roles a ruleset needs bound to columns, and the ones it derives for itself.
 *
 *  Experiment [65](../docs/experiments/65-ruleset-as-data.md), written before the code: *"Stages
 *  1 and 4 are where the specificity currently hides, and both become general the moment the
 *  ruleset declares a contract"*, and *"the ruleset declares ROLES, not field names"*. Every
 *  bundled ruleset already carries both halves — `authored` holds the structured rules and
 *  `inputContract.expects` holds the roles — so what was missing was never the declaration. It
 *  was the binding, and the dispatch that would use it.
 *
 *  **A presence role is derived, not bound, and it says so.** `fw:distanceKnown` is not a column
 *  anybody has; it is whether the value was readable, and the authored projection already emits
 *  one for every bound field. Asking a practitioner to bind a column to it would be asking them
 *  to supply an answer the application computes.
 *
 *  **Declared, not inferred from the spelling.** The first draft read a `Known` suffix and looked
 *  for the stem among the other roles. That fails on the shipped rulesets and deserved to:
 *  `fw:distanceKnown` pairs with `fw:distanceKm`, because as outreach-criteria's own note says,
 *  "fw:distanceKm welds a unit into a predicate name", and `fw:alertKnown` pairs with
 *  `fw:heatAlert`, which shares no stem at all. Guessing a relationship from two predicate names
 *  is the same mistake as guessing a column's meaning from its heading, which this application
 *  refuses everywhere else. A role that is computed declares `derived: true`. */
export const isDerivedRole=(role:{predicate:string;derived?:boolean})=>role.derived===true;

export interface RoleBinding {predicate:string; attribute:string}

export function bindableRoles(ruleset:Pick<Ruleset,'inputContract'>):{predicate:string;type:string;unit?:string;derived?:boolean}[]{
  const expects=(ruleset.inputContract?.expects??[]) as {predicate:string;type:string;unit?:string;derived?:boolean}[];
  return expects.filter(e=>!isDerivedRole(e));
}

/** The authored-shaped field list a pinned ruleset runs on, once its roles are bound.
 *
 *  Refuses rather than guesses. A role left unbound, or bound to a column the records do not
 *  carry, would reach the reasoner as a predicate nothing asserts — the rules would simply match
 *  nothing and the run would look like a dataset full of unknowns, which is the failure
 *  `bindParameters` already refuses for an unbound placeholder. */
export function declaredFields(
  ruleset:Pick<Ruleset,'inputContract'>,bindings:readonly RoleBinding[],columns?:readonly string[],
):{attribute:string;predicate:string;kind:string;unit?:string}[]{
  const roles=bindableRoles(ruleset);
  const by=new Map(bindings.map(b=>[b.predicate,b.attribute.trim()]));
  const missing=roles.filter(r=>!by.get(r.predicate));
  if(missing.length)
    throw new Error(`This ruleset needs ${missing.length} role${missing.length===1?'':'s'} bound to a column before it can run: `
      +`${missing.map(r=>r.predicate).join(', ')}. A role the records do not supply reaches the reasoner as a predicate nothing asserts, and the run would report every record as unknown.`);
  if(columns)for(const role of roles){
    const attribute=by.get(role.predicate)!;
    if(!columns.includes(attribute))
      throw new Error(`${role.predicate} is bound to "${attribute}", which these records do not carry. Columns available: ${columns.join(', ')}.`);
  }
  return roles.map(role=>({attribute:by.get(role.predicate)!,predicate:role.predicate,
    kind:role.type==='number'?'number':role.type==='boolean'?'boolean':'term',
    ...(role.unit?{unit:role.unit}:{})}));
}

/** A pinned ruleset, re-expressed as the authored form the generic path already runs on.
 *
 *  This is the whole of "rules as a spec". A published ruleset carries `authored` — the
 *  structured rules it was compiled from, which `validate-ruleset-sources.mjs` already proves
 *  recompile to the shipped N3 — and `inputContract.expects`, the roles. Give it the
 *  practitioner's column bindings and it becomes indistinguishable from rules written at the
 *  node, which is exactly what makes it shareable: the same artifact runs against anybody's data
 *  because it names roles and not columns.
 *
 *  Returns null when the ruleset has no structured form. Those predate the compiler and cannot be
 *  re-expressed without recompiling, which would mean the editor showing one rule while the
 *  reasoner ran another.
 *
 *  The parameters carry their own `type` and `pattern` through. The authored path synthesised
 *  `type: 'number'` for every one, which was true of every parameter that existed before
 *  2026-10-17 and is not true of a spec that asks for a word. */
export function specFromPin(
  ruleset:Ruleset,bindings:readonly RoleBinding[],columns?:readonly string[],
):{title:string; fields:ReturnType<typeof declaredFields>;
   rules:NonNullable<Ruleset['authored']>['rules'];
   parameters:{name:string;meaning:string;type?:string;pattern?:string;min?:number;max?:number;decimals?:number;unit?:string;unitLabel?:string}[]}|null{
  if(!ruleset.authored)return null;
  return {
    title:ruleset.title,
    fields:declaredFields(ruleset,bindings,columns),
    rules:ruleset.authored.rules,
    parameters:(ruleset.parameters??[]).map(p=>({name:p.name,meaning:p.meaning,type:p.type,
      pattern:p.pattern,min:p.min,max:p.max,decimals:p.decimals,unit:p.unit,unitLabel:p.unitLabel})),
  };
}
