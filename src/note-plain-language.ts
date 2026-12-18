/** PLAIN LANGUAGE, MEASURED WHILE A NOTE IS WRITTEN, AND NEVER ENFORCED.
 *
 *  Decided in experiment 202 on 2026-11-15, on the practitioner's *"Yes record in 202"*: *"Checks
 *  that flag and never rewrite: long sentences, passive voice, repeated words, jargon, each with
 *  its reason"*, in, deterministic, offline, kilobytes, no model. Built on 2026-12-17 on the
 *  practitioner's *"Build it (note metrics) as a subtle cue under text field"*.
 *
 *  WHICH CHECKS, AND WHY NOT THE OBVIOUS ONES. `docs/audits/notes-audience-2026-12-17.md`
 *  measured both corpora the application already writes -- 52 note-bearing method strings and 221
 *  study-design caveats -- against every length test plain-language guidance usually asks for, and
 *  both pass all of them: mean 8.9 and 7.4 words a sentence, medians 7 and 6, two sentences over
 *  25 words between them. **Shortness is the defect, not the remedy.** A sentence-length meter
 *  here would have scored all 221 caveats excellent and rewarded the thing that makes them
 *  unreadable, so no length is measured and no number is scored. Two things are counted instead,
 *  both findings of that audit:
 *
 *  - A SENTENCE THAT NAMES NO SUBJECT. *"Recall bias"*, *"Left truncation"*, *"As above"*,
 *    *"State it"* -- the caveats omit their subject because the question and the option were on
 *    screen when they were read, and a note's reader has neither. This is the test that separated
 *    the 13 readable method strings from the other 39 (finding notes-2).
 *  - HOUSE SHORTHAND: a term that exists only in this codebase and cannot be looked up anywhere
 *    (finding notes-5). An author meets these in the Inspector before writing their own note, and
 *    a machined note is the draft a person inherits (finding notes-4), so they travel.
 *
 *  WHAT IS NOT HERE. Specialist terms -- `Karney`, `Moran`, `empirical Bayes`, `H3` -- are not
 *  counted. notes-5 found that they are right in a publication's Methods, read by a peer, and
 *  wrong in the Inspector, read by a trainee, and who the Inspector's reader is has not been
 *  settled. Counting them would take one of those answers as given.
 *
 *  A MEASURE, NOT A VERDICT. There is no threshold, no pass mark and no score: a cap would be a
 *  limit, and limits are the practitioner's to decide, not this module's. Nothing here can refuse
 *  a save or change a word the author wrote. `plainLanguageCue` is empty when there is nothing to
 *  report, so a note with nothing to say about it is not congratulated either. */

/** A SENTENCE'S SUBJECT, FOUND WITHOUT A PART-OF-SPEECH TAGGER.
 *
 *  A finite verb is what tells a fragment from a sentence, and finding one in English needs either
 *  a lexicon or morphology. Both are here, deliberately small: the closed list of auxiliaries,
 *  modals and copulas below, the bare stems that actually occur in this application's own prose
 *  and in epidemiological writing, and the `-ed`, `-ing` and `-s` endings.
 *
 *  THE LIMIT, STATED. A bare-stem verb this list does not hold -- *"Deaths subtend the pump"* --
 *  is missed, and the sentence is reported as naming no subject when it does. The list errs
 *  towards silence everywhere else: morphology accepts an ending anywhere after the first word, so
 *  a sentence with any inflected verb in it passes unexamined. Missing a fragment is the cheaper
 *  error, because the cue is read beside the words themselves. */
const FINITE=new Set(['is','are','was','were','am','isn’t','aren’t','wasn’t','weren’t',
  'has','have','had','hasn’t','haven’t','hadn’t','does','do','did','doesn’t','don’t','didn’t',
  'can','could','will','would','shall','should','may','might','must','cannot','can’t','couldn’t',
  'won’t','wouldn’t','shouldn’t','mustn’t','ought','need',
  // IRREGULAR PASTS, which carry no `-ed` for the morphology below to find.
  'began','became','came','went','gave','took','made','left','kept','held','told','said','saw','found','got',
  'ran','fell','rose','grew','knew','wrote','drew','met','meant','stood','spoke','chose','brought','thought',
  'sought','taught','caught','bought','built','sent','spent','felt','dealt','drove','rode','wore','bore','broke',
  'arose','won','paid','laid','lay','put','set','cut','let','shut','spread','read','ran','underlay','overlay']);

/** BARE STEMS, from the verbs this application's receipts and caveats use and the verbs
 *  epidemiological prose uses. A stem in the FIRST position is an imperative -- *"State it"*,
 *  *"Report the date"*, *"Do not nowcast"* -- which names no subject either, so the same list
 *  settles both questions. */
const STEMS=new Set(['affect','apply','arise','assume','become','begin','belong','carry','change','cite',
  'cluster','come','compare','contain','count','cover','depend','describe','differ','disclose','drop','exclude',
  'exist','extend','fall','follow','give','go','hold','include','keep','know','leave','lie','make','match','mean',
  'measure','meet','miss','name','occur','overlap','point','precede','read','reflect','refer','remain','report',
  'require','rest','rise','run','say','seem','share','show','span','stand','state','stay','stop','take','tell',
  'treat','use','vary','write','check','nowcast','split','assert','establish','record','repeat','sample','weight',
  'exceed','underlie','distinguish','account','allow','appear','ask','call','answer','observe','suggest','support',
  'enclose','model','persist','continue','consider','note','trace','link','map','plot','draw','print','feed']);

/** NOT A VERB, however it ends. A noun in `-s` or an adjective in `-ed` would otherwise supply the
 *  finite verb a fragment does not have, and the fragment would pass unreported. These are the
 *  words that did so across the two corpora. */
const NOT_VERBS=new Set(['this','its','his','hers','theirs','ours','yours','as','was','is','has','does','thus',
  'less','unless','plus','minus','versus','bias','analysis','basis','census','gis','series','species','status',
  'during','nothing','something','anything','everything','nursing','housing','mapping','sampling','reporting',
  'screening','building','living','being','according','following','including','excluding','regarding','pending',
  'outstanding','limited','unlimited','detailed','aged','mixed','fixed','named','based','related','located',
  'linked','skilled','red','used','needed','intended','advanced','elevated','sacred','bed','shed','feed']);

const WORD=/[A-Za-z’'-]+/g;

/** WHAT A COMMAND TAKES STRAIGHT AWAY. A command's object follows its verb with nothing between: "Report THE
 *  denominator", "Split IT by stratum", "Say WHICH source", "Do NOT nowcast". A noun phrase that happens to open with
 *  the same word runs on into its own finite verb instead -- "Mean age WAS 34 years" -- so what follows the first word
 *  is what separates the two.
 *
 *  Found 2026-12-18, in Gemini's review of batch 0.234: the leading-word test alone read `mean`, `sample`, `cluster`,
 *  `model`, `weight`, `report` and `spread` as commands wherever they opened a sentence, and each of them opens a noun
 *  phrase at least as often. The cue is drawn under the person's own writing box, so a sentence it wrongly flags tells
 *  somebody their correct sentence is wrong -- a worse error than a fragment it misses. */
const TAKEN_BY_A_COMMAND=new Set(['the','a','an','this','that','these','those','it','its','them','their','his','her',
  'our','your','my','each','every','all','both','any','some','no','none','which','what','whichever','whatever','not',
  'them','us','me','him','enough','only','just','first','again','out','up','down','off','over','through','back']);

/** EVERY HOUSE SHORTHAND TERM, with where the application writes it. `docs/audits/notes-audience-2026-12-17.md`,
 *  finding notes-5. The list is matched case-insensitively against the note's words, whole terms only. */
export const HOUSE_SHORTHAND:readonly {term:string;from:string}[]=[
  {term:'partial edges',from:'src/catchments.ts:781'},
  {term:'D1+D2+D3 buffered',from:'src/catchments.ts:781'},
  {term:'finite reporting envelope',from:'src/catchments.ts:544'},
  {term:'finite envelope',from:'src/catchments.ts:544'},
  {term:'minimum occupancy',from:'src/catchment-output.ts:182'},
  {term:'blocking columns',from:'src/deduplicate-points.ts:303'},
];

export interface PlainLanguageReading{
  /** How many sentences were read. */
  sentences:number;
  /** Each sentence in which no subject was found, as the author wrote it. */
  subjectless:string[];
  /** Each house shorthand term the note uses, as this application spells it. */
  shorthand:string[];
}

/** AN ABBREVIATION'S FULL STOP DOES NOT END A SENTENCE, however the next word is capitalised. The split above looks
 *  for a full stop, a space and a capital, which is also the shape of "St. Ann" and "Smith et al. (2020)": each was cut
 *  in two, and the first piece -- "St.", "We followed Smith et al." -- then read as a sentence naming no subject.
 *
 *  Found 2026-12-18, in Gemini's review of batch 0.234, on two sentences an epidemiologist writes without thinking.
 *  The pieces are put back together here rather than the split being made cleverer, because the list of abbreviations
 *  is the thing that will need adding to and it is easier to read as a list. */
const ABBREVIATIONS=new Set(['st','dr','mr','mrs','ms','prof','sr','jr','al','eg','ie','cf','vs','fig','figs','no',
  'nos','ca','approx','dept','univ','co','inc','ltd','etc','vol','ed','eds','pp','ch','rev','est','dept','govt',
  'jan','feb','mar','apr','jun','jul','aug','sep','sept','oct','nov','dec']);
function rejoinAbbreviations(pieces:string[]):string[]{
  const out:string[]=[];
  for(const piece of pieces){
    // Whether the piece ALREADY GATHERED ends in an abbreviation: that is the full stop the split read as terminal,
    // so this piece belongs to it. A single letter is an initial -- "J. Snow" -- and rejoins on the same reasoning.
    const before=out[out.length-1]?.trim().match(/([A-Za-z]+)\.$/)?.[1]?.toLowerCase();
    if(before!==undefined&&(ABBREVIATIONS.has(before)||before.length===1))out[out.length-1]=`${out[out.length-1]} ${piece}`;
    else out.push(piece);
  }
  return out;
}

/** SENTENCES, SPLIT ON TERMINAL PUNCTUATION, with a note's markup and its list lines taken off
 *  first. A bullet or a heading is a sentence of its own whether or not it ends in a full stop,
 *  because that is how it prints, so each line is split before its sentences are. A decimal point
 *  and an abbreviation's full stop do not end a sentence, hence the lookahead for a space and a
 *  capital or digit. */
export function sentencesOf(text:string):string[]{
  const plain=String(text??'')
    .replace(/`[^`]*`/g,' ')                  // code, which is not prose
    .replace(/\$[^$]*\$/g,' ')                // a formula, likewise
    .replace(/\[([^\]]*)\]\([^)]*\)/g,'$1')   // a link, keeping what it says
    .replace(/[*_>#]+/g,' ');                 // emphasis, quotation and heading marks
  return plain.split('\n')
    .flatMap(line=>rejoinAbbreviations(line.replace(/^\s*(?:[-+•]|\d+\.)\s+/,'')
      .split(/(?<=[.!?])\s+(?=[A-Z0-9“"(])/)))
    .map(s=>s.trim().replace(/\s+/g,' '))
    .filter(s=>/[A-Za-z]/.test(s));
}

/** WHETHER A SENTENCE NAMES ITS SUBJECT: it has a finite verb, and it is not an imperative. */
export function namesItsSubject(sentence:string):boolean{
  const words=(sentence.match(WORD)??[]).map(w=>w.toLowerCase().replace(/^[-']+|[-']+$/g,'')).filter(Boolean);
  if(!words.length)return false;
  const first=words[0]!;
  // AN IMPERATIVE IS ADDRESSED TO SOMEBODY WHO IS NOT THERE. Its subject is an unstated "you", so
  // the sentence names none. `let` is not treated as one: it opens a first-person proposal.
  // A QUESTION PUTS ITS VERB FIRST, and that is the grammar of a question rather than a missing subject: "Did the case
  // definition change?" names the case definition.
  const asked=/[?]\s*$/.test(sentence);
  // In an inverted question the auxiliary IS the finite verb, and the subject follows it.
  if(asked&&FINITE.has(first))return true;
  if(!asked&&(FINITE.has(first)||STEMS.has(first))&&TAKEN_BY_A_COMMAND.has(words[1]??''))return false;
  return words.some((word,at)=>{
    if(!at)return false;
    if(FINITE.has(word)||STEMS.has(word))return true;
    if(NOT_VERBS.has(word))return false;
    return word.length>3&&(/(?:[^aeiou]ed|[^aeiou]ing)$/.test(word)
      ||(/s$/.test(word)&&!/(?:ss|us|is|ics|ous|ness)$/.test(word)));
  });
}

/** WHAT A NOTE READS LIKE, measured. */
export function readPlainLanguage(text:string):PlainLanguageReading{
  const sentences=sentencesOf(text);
  const words=` ${String(text??'').toLowerCase().replace(/[^a-z0-9+]+/g,' ')} `;
  return {
    sentences:sentences.length,
    subjectless:sentences.filter(s=>!namesItsSubject(s)),
    shorthand:HOUSE_SHORTHAND.map(h=>h.term)
      .filter(term=>words.includes(` ${term.toLowerCase().replace(/[^a-z0-9+]+/g,' ')} `))
      // "finite reporting envelope" already says "finite envelope" is there; report the longer one only.
      .filter((term,_,found)=>!found.some(other=>other!==term&&other.toLowerCase().includes(term.toLowerCase()))),
  };
}

/** ONE SHORT LINE, OR NOTHING AT ALL. Counts and the author's own words back, with no judgement of
 *  them and nothing said when there is nothing to report. At most three sentences are quoted,
 *  because the cue sits under the box the sentences are in and a list longer than the note is
 *  noise, not help. */
export function plainLanguageCue(reading:PlainLanguageReading):string{
  const parts:string[]=[];
  const {sentences,subjectless,shorthand}=reading;
  if(subjectless.length){
    const quoted=subjectless.slice(0,3).map(s=>`“${s.length>48?`${s.slice(0,47).trimEnd()}…`:s}”`);
    parts.push(`${subjectless.length} of ${sentences} ${sentences===1?'sentence names':'sentences name'} no subject`
      +`: ${quoted.join(', ')}${subjectless.length>3?`, and ${subjectless.length-3} more`:''}`);
  }
  if(shorthand.length)parts.push(`${shorthand.length===1?'House shorthand':`${shorthand.length} house shorthand terms`}`
    +`: ${shorthand.map(t=>`“${t}”`).join(', ')}`);
  return parts.join(' · ');
}
