/** The authored form of a ruleset, and its compiler to N3.
 *
 *  Specified by [experiment 106](../docs/experiments/106-rule-builder-ui.md) on 2026-10-12 and
 *  not built until 2026-10-15, when the practitioner looked at the shipped Inspector and said:
 *  *"Regarding ruleset widgets, this is not the design we discussed, the rules are pinned not very
 *  flexible."* They were right. What shipped was the other half of
 *  [65](../docs/experiments/65-ruleset-as-data.md) -- rules as declared versioned data, one widget
 *  hosting them, three widgets retired -- and a practitioner could choose one of four bundled
 *  rulesets and set a number. The rules themselves were fixed text.
 *
 *  The form is three nested things and deliberately no more:
 *
 *      condition = { field, comparator, value }
 *      group     = { all: [condition, ...] }                              // AND
 *      rule      = { any: [group, ...], then: [{predicate, value}, ...] } // OR of AND groups
 *
 *  **Disjunctive normal form by construction**, which is what makes compilation total: every
 *  authored ruleset has an N3 image and none can need an operator the subset lacks. OR is expanded
 *  to one rule per disjunct because the subset is monotonic and first-match is unavailable, so
 *  conclusions must be mutually exclusive by construction rather than by order.
 *
 *  Negation: comparison-negation is safe and is what `notGreaterThan` and `notLessThan` are --
 *  they compile to a math builtin, not to scoped negation. Existence-negation is excluded; there
 *  is no "field is absent" condition, because a monotonic subset cannot conclude from absence and
 *  a ruleset that appeared to would be lying. A ruleset says "unknown" with an explicit
 *  `...Known false` fact instead, which is what all three shipped rulesets do.
 */

/** `notEquals`, IS NOT (experiment 192): a recorded value other than this one. A value not recorded is not "not this":
 *  it has no value to differ, and matches only "is not recorded". N3's `log:notEqualTo` over a bound value says exactly
 *  that, so the reasoner and direct evaluation agree. */
/** `contains` and `notContains` (2026-11-21, syndromic surveillance): a text column holds ANY of the words written, or
 *  NONE of them, ignoring capitals; the words separated by commas ("vomit, diarrh, n/v"). Evaluated directly, never
 *  compiled to N3: "none of these words" is a negation the monotonic subset cannot state. */
/** `startsWith` and `notStartsWith` (2026-11-26, syndromic surveillance on NSSP's definitions): some ITEM of the text
 *  begins with any of the words, or none does. An item is what lies between `;`, `/`, `&` or a space, so a discharge
 *  diagnosis written "J10.1;R50.9" is the two codes J10.1 and R50.9, and "J10" starts the first. That is ESSENCE's
 *  `^[;/ ]J10^`, a code preceded by a semicolon, a slash or a space, with `&` added because an ICD-11 cluster joins an
 *  extension code with it (1E30&XN297). Evaluated directly, like contains. */
/** `containsToken` and `notContainsToken` (Genomic Epi Phase B Spike 3): exact whole-item match in a list separated
 *  by `,`, `;`, `/`, `&` or whitespace, ignoring capitals — prevents substring collisions like M41L matching M141L. */
export type Comparator='equals'|'notEquals'|'greaterThan'|'notGreaterThan'|'lessThan'|'notLessThan'|'contains'|'notContains'
  |'startsWith'|'notStartsWith'|'containsToken'|'notContainsToken';
/** The words a word condition looks for: split at commas, trimmed, lower case, empty ones dropped. A word written in
 *  double quotes keeps its spaces (2026-11-26): " flu " is flu with a space each side, which "influenza" does not
 *  contain (nor "stomach flu" alone: the text's end is not a space), as ESSENCE's ^ flu ^ is. Without quotes it would be trimmed to flu, which influenza does contain. */
export const containedWords=(value:unknown):string[]=>typeof value!=='string'?[]
  :value.split(',').map(w=>{const t=w.trim();return /^".*"$/.test(t)&&t.length>=2?t.slice(1,-1).toLowerCase():t.toLowerCase();})
    .filter(w=>w.trim().length>0);
/** The items a starts-with condition reads: the text split at `;`, `/`, `&` and spaces, lower case. */
export const textItems=(text:string):string[]=>text.toLowerCase().split(/[;/&\s]+/).filter(Boolean);
/** Whole tokens for `containsToken` and `countTokens`: text split at `,`, `;`, `/`, `&` and spaces, lower case. */
export const tokenItems=(text:string):string[]=>text.toLowerCase().split(/[,;/&\s]+/).filter(Boolean);
export const isWordComparator=(c:string)=>c==='contains'||c==='notContains'||c==='startsWith'||c==='notStartsWith'
  ||c==='containsToken'||c==='notContainsToken';

/** The N3 builtin each comparator compiles to. `equals` has none: it is a term match in the
 *  subject clause, which is why it is the only comparator that works on a non-numeric value. */
const BUILTIN:Record<Exclude<Comparator,'equals'|'notEquals'|'contains'|'notContains'|'startsWith'|'notStartsWith'|'containsToken'|'notContainsToken'>,string>={
  greaterThan:'math:greaterThan',
  notGreaterThan:'math:notGreaterThan',
  lessThan:'math:lessThan',
  notLessThan:'math:notLessThan',
};

/** A reference to one of the step's declared settings.
 *
 *  Structured, rather than the `{{threshold}}` text the compiled rules use. The placeholder is a
 *  real convention -- a published ruleset's rules are text that `bindParameters` fills, and the
 *  compiler emits the same so an authored ruleset reaches the reasoner by exactly that path --
 *  but it is a convention of the COMPILED FORM, and it had been carried into the form a
 *  practitioner edits. They met `{{threshold}}` in a value box and, as the practitioner said on
 *  2026-10-15, that is "template syntax that not anyone would write". The same mistake as
 *  printing `fwa:` at them: an encoding detail reaching the surface. */
export interface SettingReference {setting:string}
export const isSettingReference=(value:unknown):value is SettingReference=>
  typeof value==='object'&&value!==null&&typeof (value as SettingReference).setting==='string';

/** Everything a condition or a conclusion can be compared against. */
export type AuthoredValue=string|number|boolean|SettingReference;

export interface AuthoredCondition {
  /** A predicate in CURIE form, `fw:distanceKm`. A bound role in the Inspector; a predicate here. */
  field:string;
  comparator:Comparator;
  /** A term (`fw:Marina`), a literal (`true`, `5`), or a reference to a declared setting.
   *
   *  A `{{name}}` string is still accepted, because rules authored before 2026-10-15 hold one. */
  value:string|number|boolean|SettingReference;
}
export interface AuthoredGroup {all:AuthoredCondition[]}
/** One side of a computed value: a field the rules read or concluded, a typed number, or a step setting. With
 *  `previous`, the field's value in the previous row of the same group, in the step's order (experiment 188, stage 4). */
export type Operand={field:string; previous?:true}|number|SettingReference;
export const readsPrevious=(o:Operand):o is {field:string;previous:true}=>typeof o==='object'&&'field' in o&&o.previous===true;
/** WHAT "PREVIOUS" MEANS, and the order it is read in. A SORT, inside the step that needs it: the rows are
 *  sorted by `by` within each group of `within`, and a rule reading the previous row reads the row before it there.
 *  `previous` says which row that is: the row recorded just before, or the row a day, a week or a month earlier,
 *  which is absent where that period has no row. The order is never taken from the file. */
export interface AuthoredOrder {by:string; within:string[]; previous:'row'|'day'|'week'|'month'}
/** Whether any rule reads a previous row, and so needs an order. */
export const readsPreviousRows=(ruleset:{rules:{then:AuthoredConclusion[]}[]}):boolean=>
  ruleset.rules.some(rule=>rule.then.some(c=>!!c.compute&&(readsPrevious(c.compute.left)||readsPrevious(c.compute.right))));
export const COMPUTE_OPERATORS=['minus','plus','times','dividedBy'] as const;
export type ComputeOperator=typeof COMPUTE_OPERATORS[number];
/** A CATEGORY (`value`) or a COMPUTED VALUE (`compute`), never both. A computed value is Derive a value's arithmetic
 *  inside a rule: one of four operators between two operands (experiment 188). */
/** A DIFFERENCE OF TWO DATE-TIMES NAMES ITS UNIT (experiment 188, 2026-11-15); two dates without one give days. */
export const DIFFERENCE_UNITS=['days','hours','minutes'] as const;
export type DifferenceUnit=typeof DIFFERENCE_UNITS[number];
/** A DATE AND TIME WRITTEN FROM ITS PARTS (experiment 188, 2026-11-15): the date column and its declared form, the year
 *  where the form has none, and the time column on its declared clock. */
export interface WrittenDateTime {
  /** The date column; or, where every record shares one date the source gives (Oswego's supper, 18 April 1940), `on`. */
  date:string; on?:string; form:import('./authored-application.js').DateForm;
  year?:number|SettingReference; time?:string; clock?:import('./authored-application.js').Clock}
export interface AuthoredConclusion {predicate:string; value?:string;
  compute?:{left:Operand; operator:ComputeOperator; right:Operand; per?:DifferenceUnit};
  datetime?:WrittenDateTime;
  /** A PART OF A DATE (2026-12-08): its epi week or epi year, its month or weekday, from a date column or a date a rule
   *  writes. */
  datePart?:{date:string; part:import('./date-parts.js').DatePart};
  /** COUNT DISTINCT TOKENS from a comma-separated list present as whole items in a text column (Spike 3: ANRS/Rega
   *  "≥ 2 TAMs", WHO SDRM counts per class, multi-code syndromic counts). */
  countTokens?:{field:string; tokens:string};
  /** ADDITIVE POINTS (Spike 3: Stanford HIVdb ASI scores, qSOFA, CURB-65, Wells): every firing rule for this column
   *  adds its points (default 0 when none fire) rather than conflicting; downstream rules read the summed score. */
  addPoints?:number|SettingReference;
  /** THE NEW COLUMN AS ITS AUTHOR NAMED IT, for a computed value: "1854 deaths per 1849 death". The predicate is the
   *  rules' own word for it; this is the table's. Absent: the predicate's local name. */
  column?:string;
  /** WHAT THE NEW COLUMN MEASURES, and its unit, as its author states them (experiment 188): "deaths per 10,000
   *  houses". Carried on the output table's column descriptions. Absent: said, never guessed. */
  meaning?:string; unit?:string}
export const isComputed=(c:AuthoredConclusion):c is AuthoredConclusion&{compute:NonNullable<AuthoredConclusion['compute']>}=>
  !!c.compute;
/** Whether any rule computes a value. Such a ruleset is evaluated directly, not by the reasoner (experiment 188). */
export const isWrittenDateTime=(c:AuthoredConclusion):c is AuthoredConclusion&{datetime:WrittenDateTime}=>!!c.datetime;
export const isDatePart=(c:AuthoredConclusion):c is AuthoredConclusion&{datePart:NonNullable<AuthoredConclusion['datePart']>}=>!!c.datePart;
export const isCountTokens=(c:AuthoredConclusion):c is AuthoredConclusion&{countTokens:NonNullable<AuthoredConclusion['countTokens']>}=>!!c.countTokens;
export const isAddPoints=(c:AuthoredConclusion):c is AuthoredConclusion&{addPoints:NonNullable<AuthoredConclusion['addPoints']>}=>c.addPoints!==undefined;
export const computesValues=(ruleset:{rules:{then:AuthoredConclusion[]}[]}):boolean=>
  ruleset.rules.some(rule=>rule.then.some(c=>isComputed(c)||isWrittenDateTime(c)||isDatePart(c)||isCountTokens(c)||isAddPoints(c)));
export interface AuthoredRule {
  any:AuthoredGroup[];
  /** A LIST, because the rulesets that exist refute a single conclusion: access-review concludes a
   *  decision and a zone from one rule, nb06-evidence an evidence level and a service from every
   *  one. 106's first draft had one conclusion and these are what corrected it. */
  then:AuthoredConclusion[];
}
/** OTHERWISE (experiment 192): a column's value for a record that no rule gave one. One per column, with no
 *  conditions: a condition belongs in a rule. Applied after every rule that could give the column a value has run,
 *  and after the columns those rules read have had their own otherwise. Never over a conflict, which stays reported. */
export interface AuthoredOtherwise {predicate:string; value:string}
export interface AuthoredRuleset {
  /** The variable the rules are about: `?p` for a place, `?f` for a facility. */
  subject:string;
  comment?:string;
  rules:AuthoredRule[];
  otherwise?:AuthoredOtherwise[];
}
/** THE COLUMNS THE RULES READ: every condition's field, a presence question read as its column, and every operand
 *  of a computed value. What a check of the records' values is about; a column declared and never read is not. */
export function fieldsRead(rules:AuthoredRule[]):Set<string>{
  const read=new Set<string>();
  for(const rule of rules){
    for(const g of rule.any)for(const c of g.all)read.add(c.field.replace(/Known$/,''));
    for(const t of rule.then)if(t.compute)for(const o of [t.compute.left,t.compute.right])
      if(typeof o==='object'&&o&&'field' in o)read.add(o.field);
    for(const t of rule.then)if(t.datetime){if(t.datetime.on===undefined)read.add(t.datetime.date);if(t.datetime.time)read.add(t.datetime.time);}
    for(const t of rule.then)if(t.datePart?.date)read.add(t.datePart.date);
    for(const t of rule.then)if(t.countTokens?.field)read.add(t.countTokens.field);
  }
  return read;
}
/** Whether the rules are run directly, not by the reasoner: a value is computed, or a column has an otherwise, which N3
 *  cannot express because it concludes from absence, or a conclusion names its own column. N3 concludes a predicate, so
 *  by the reasoner a rule's `column` was dropped and the conclusion written under the predicate's name (Gemini's review
 *  of PR #45, 2026-12-13: `my_status` came out as `status`, and two predicates meant for one column as two). */
export const evaluatedDirectly=(ruleset:{rules:{then:AuthoredConclusion[];any?:{all:{comparator:string}[]}[]}[]; otherwise?:AuthoredOtherwise[]}):boolean=>
  computesValues(ruleset)||!!ruleset.otherwise?.length
  ||ruleset.rules.some(r=>r.then.some(t=>!!t.column?.trim()))
  ||ruleset.rules.some(r=>(r.any??[]).some(g=>g.all.some(c=>isWordComparator(c.comparator))));

/** THE CONCLUDED COLUMNS EACH COLUMN'S RULES READ: what an otherwise waits for. */
export function columnReads(rules:AuthoredRule[]):Map<string,Set<string>>{
  const concluded=new Set(rules.flatMap(r=>r.then.map(c=>c.predicate)));
  const reads=new Map<string,Set<string>>();
  for(const rule of rules)for(const c of rule.then){
    const set=reads.get(c.predicate)??new Set<string>();
    for(const g of rule.any)for(const cond of g.all)if(concluded.has(cond.field)&&cond.field!==c.predicate)set.add(cond.field);
    reads.set(c.predicate,set);
  }
  return reads;
}
/** WHAT IS WRONG WITH THE OTHERWISES, said while they are written: one per column, a value, and no two columns whose
 *  defaults wait on each other. */
export function otherwiseProblems(ruleset:{rules:AuthoredRule[]; otherwise?:AuthoredOtherwise[]},labelOf:(p:string)=>string=p=>p):string[]{
  const list=ruleset.otherwise??[],problems:string[]=[];
  const seen=new Set<string>();
  for(const o of list){
    if(!o.predicate)problems.push('An otherwise needs the column it gives a value to.');
    else if(seen.has(o.predicate))problems.push(`${labelOf(o.predicate)} has two otherwises. A column has one default.`);
    if(!o.value)problems.push(`The otherwise for ${labelOf(o.predicate)||'a column'} needs a value.`);
    seen.add(o.predicate);
  }
  const reads=columnReads(ruleset.rules),defaulted=new Set(list.map(o=>o.predicate));
  const visiting=new Set<string>(),done=new Set<string>();
  const cycle=(c:string):string|undefined=>{if(done.has(c))return;if(visiting.has(c))return c;visiting.add(c);
    for(const r of reads.get(c)??[])if(defaulted.has(r)){const hit=cycle(r);if(hit)return hit;}
    visiting.delete(c);done.add(c);return;};
  for(const c of defaulted){const hit=cycle(c);if(hit){problems.push(`${labelOf(hit)} waits for its own default through the rules that read it, so no otherwise can come first. Break the circle in the rules.`);break;}}
  return problems;
}

/** The most N3 rules one authored ruleset may compile to.
 *
 *  65 asks for a ceiling and 106 for it to be checkable from the form, before compiling. It is a
 *  guard against a combinatorial surface rather than a judgement about complexity: every disjunct
 *  is a separate rule the engine must try against every subject, and an author adding one more
 *  group to each of several rules multiplies rather than adds. 64 is well above anything the three
 *  shipped rulesets reach -- the largest is 7 -- and low enough that nobody authors their way into
 *  an unreadable ruleset without being told. */
export const RULE_CEILING=64;

/** How many N3 rules this compiles to, known from the form alone and without compiling.
 *
 *  The rule count is the sum over rules of their group counts, because OR expands. 65 asks for a
 *  ceiling and this is what makes it checkable before anything is generated -- a practitioner who
 *  authors a combinatorial explosion is told so while they are authoring it. */
export const compiledRuleCount=(ruleset:AuthoredRuleset):number=>
  ruleset.rules.reduce((n,rule)=>n+rule.any.length,0);

const isPlaceholder=(value:unknown):value is string=>
  typeof value==='string'&&/^\{\{[a-zA-Z][a-zA-Z0-9_]*\}\}$/.test(value);
/** The name of the setting a value refers to, however it is written. */
export const settingNamed=(value:unknown):string|undefined=>
  isSettingReference(value)?value.setting
  :isPlaceholder(value)?value.slice(2,-2):undefined;

/** A term as it appears in N3: a CURIE and a placeholder pass through, a string literal is quoted,
 *  a number and a boolean are written bare. */
function term(value:string|number|boolean|SettingReference):string{
  // A setting becomes the placeholder here, at the edge where rules become text, and nowhere
  // else. bindParameters fills it exactly as it fills a published ruleset's.
  if(isSettingReference(value))return `{{${value.setting}}}`;
  if(typeof value==='boolean'||typeof value==='number')return String(value);
  if(isPlaceholder(value)||/^[a-zA-Z][a-zA-Z0-9_-]*:[^\s]*$/.test(value))return value;
  return JSON.stringify(value);
}

/** A variable for a field that has to be bound before a builtin can compare it.
 *
 *  Named from the field rather than numbered, because the compiled N3 is something a practitioner
 *  is invited to read: `?minutes` says what it holds where `?v2` does not. Collisions with the
 *  subject and with each other are resolved by suffixing, so the name is always unique within a
 *  rule and never silently shadows the subject. */
function variableFor(field:string,taken:Set<string>):string{
  const local=field.includes(':')?field.slice(field.indexOf(':')+1):field;
  const base='?'+local.replace(/[^a-zA-Z0-9]/g,'');
  let name=base;
  for(let n=2;taken.has(name);n++)name=`${base}${n}`;
  taken.add(name);
  return name;
}

export class AuthoredRulesetError extends Error {}

/** Compile one authored ruleset to the N3 subset. Total: every authored ruleset has an image.
 *
 *  Parameters stay as `{{placeholder}}` and are bound later by `bindParameters`, exactly as the
 *  declared rulesets do -- the compiler does not resolve them, so an authored ruleset and a
 *  declared one reach the reasoner by the same path. */
export function compileAuthoredRuleset(ruleset:AuthoredRuleset):string{
  const subject=ruleset.subject;
  if(!/^\?[a-zA-Z][a-zA-Z0-9]*$/.test(subject))
    throw new AuthoredRulesetError(`The subject must be an N3 variable such as ?p, not ${JSON.stringify(subject)}.`);
  // Refused BEFORE compiling, from the form alone, so the message can name the product and the
  // ceiling rather than appearing after a wall of generated text. A5.
  const count=compiledRuleCount(ruleset);
  if(count>RULE_CEILING)
    throw new AuthoredRulesetError(`These rules compile to ${count} N3 rules, over the ceiling of ${RULE_CEILING}. `
      +`Every group of conditions becomes a rule of its own, so adding one alternative to each of several `
      +`rules multiplies rather than adds. Split this into more than one step, or state fewer alternatives.`);
  if(ruleset.otherwise?.length)throw new AuthoredRulesetError('Rules with an otherwise are evaluated directly, not compiled '
    +'to N3, which cannot conclude from absence: run them with evaluateAuthored instead.');
  const lines=ruleset.comment?[`# ${ruleset.comment}`]:[];
  for(const rule of ruleset.rules){
    if(!rule.any.length)throw new AuthoredRulesetError('A rule needs at least one group of conditions.');
    if(!rule.then.length)throw new AuthoredRulesetError('A rule needs at least one conclusion.');
    for(const group of rule.any){
      if(!group.all.length)throw new AuthoredRulesetError('A group needs at least one condition.');
      const taken=new Set<string>([subject]);
      // The subject clause, in authored order, and the builtin clauses that follow it. A field
      // compared more than once in one group is bound ONCE and its builtins chained, which is how
      // a band -- over 5 and not over 15 -- stays a single pass over a single binding.
      const subjectParts:string[]=[];
      const bound=new Map<string,string>();
      const builtins=new Map<string,string[]>();
      for(const condition of group.all){
        if(!/^[a-zA-Z][a-zA-Z0-9_-]*:[a-zA-Z][a-zA-Z0-9_]*$/.test(condition.field))
          throw new AuthoredRulesetError(`A condition's field must be a CURIE such as fw:distanceKm, not ${JSON.stringify(condition.field)}.`);
        if(condition.comparator==='equals'){
          subjectParts.push(`${condition.field} ${term(condition.value)}`);
          continue;
        }
        // IS NOT: the value bound, then differing. Bound first, so a value not recorded never matches.
        if(condition.comparator==='notEquals'){
          let variable=bound.get(condition.field);
          if(!variable){variable=variableFor(condition.field,taken);bound.set(condition.field,variable);
            subjectParts.push(`${condition.field} ${variable}`);builtins.set(variable,[]);}
          builtins.get(variable)!.push(`log:notEqualTo ${term(condition.value)}`);
          continue;
        }
        if(isWordComparator(condition.comparator))throw new AuthoredRulesetError('Rules that look for words are evaluated directly, '
          +'not compiled to N3: run them with evaluateAuthored instead.');
        const builtin=BUILTIN[condition.comparator as Exclude<Comparator,'equals'|'notEquals'|'contains'|'notContains'|'startsWith'|'notStartsWith'|'containsToken'|'notContainsToken'>];
        if(!builtin)throw new AuthoredRulesetError(`Unknown comparator ${JSON.stringify(condition.comparator)}.`);
        if(typeof condition.value!=='number'&&!isPlaceholder(condition.value)&&!isSettingReference(condition.value))
          throw new AuthoredRulesetError(`${condition.comparator} compares numbers, so its value must be a number `
            +`or a parameter placeholder, not ${JSON.stringify(condition.value)}. A term is compared with equals.`);
        let variable=bound.get(condition.field);
        if(!variable){
          variable=variableFor(condition.field,taken);
          bound.set(condition.field,variable);
          subjectParts.push(`${condition.field} ${variable}`);
          builtins.set(variable,[]);
        }
        builtins.get(variable)!.push(`${builtin} ${term(condition.value)}`);
      }
      const premise=[`${subject} ${subjectParts.join('; ')}.`,
        ...[...builtins].map(([variable,tests])=>`${variable} ${tests.join('; ')}.`)].join(' ');
      if(rule.then.some(c=>isComputed(c)||isWrittenDateTime(c)||isDatePart(c)))throw new AuthoredRulesetError('A rule that computes a value is evaluated directly, '
        +'not compiled to N3: compile it with evaluateAuthored instead.');
      const conclusion=rule.then.map(c=>`${c.predicate} ${term(c.value!)}`).join('; ');
      lines.push(`{ ${premise} } => { ${subject} ${conclusion}. }.`);
    }
  }
  return lines.join('\n')+'\n';
}

/** What a comparison is measured in, on each side, and whether the two agree.
 *
 *  The practitioner, 2026-10-15: *"How do we make sure measurements have units in the ruleset
 *  widget?"* The answer this project already uses one layer down: every published ruleset
 *  declares a QUDT unit on each numeric parameter and on each numeric predicate it expects, and
 *  `makeN3` refuses distances in the wrong unit rather than converting them -- *"the threshold is
 *  a practitioner's judgement in a stated unit, and silently reinterpreting it would change what
 *  they decided."* The authored form had a unit LABEL, which is a word on a screen, and nothing
 *  compared the two sides.
 *
 *  Three rules, and the first is the one that makes the others possible:
 *
 *  1. A numeric field declares a unit. A number without one is not a measurement.
 *  2. A numeric parameter declares a unit.
 *  3. A comparison between a field and a parameter whose units differ is **refused**, naming
 *     both. Refused rather than converted, following the precedent: converting would change
 *     what the practitioner decided without telling them.
 *
 *  A bare literal is the case nothing can check — `waitMinutes is more than 10` carries no unit
 *  of its own and takes the field's. The defence there is not a rule but the editor, which shows
 *  the field's unit beside the box the number is typed into.
 */
export interface UnitProblem {field:string; says:string}
export function authoredUnitProblems(authored:{
  fields:{attribute?:string;predicate:string;kind:string;label?:string;unit?:string;unitLabel?:string}[];
  parameters?:{name:string;unit?:string;unitLabel?:string}[];
  rules:{any:{all:{field:string;comparator:string;value:AuthoredValue}[]}[]; then?:AuthoredConclusion[]}[];
}):UnitProblem[]{
  const problems:UnitProblem[]=[];
  const named=(predicate:string)=>authored.fields.find(f=>f.predicate===predicate);
  const shown=(unit?:string,label?:string)=>label||unit?.split('/').pop()||'no unit';
  // ONLY WHAT THE RULES READ must state a unit (2026-11-08). A wide table offers every column as a field, twenty years
  // of coverage for Nigeria, and a rule reading two of them was refused until all twenty stated one. A column no rule
  // reads cannot make a rule wrong.
  const operandsOf=(c:AuthoredConclusion)=>c.compute?[c.compute.left,c.compute.right]
    .flatMap(o=>typeof o==='object'&&'field' in o?[o.field]:[]):[];
  const read=new Set(authored.rules.flatMap(rule=>[
    ...rule.any.flatMap(group=>group.all.map(condition=>condition.field.replace(/Known$/,''))),
    ...(rule.then??[]).flatMap(operandsOf)]));

  for(const field of authored.fields)
    if(field.kind==='number'&&read.has(field.predicate)&&!field.unit?.trim())
      problems.push({field:field.predicate,
        says:`${field.attribute||field.label||field.predicate} is a number and states no unit. A number without a unit is `
          +`not a measurement, and a rule comparing it to anything is comparing two numbers and hoping.`});
  for(const parameter of authored.parameters??[])
    if(!parameter.unit?.trim())
      problems.push({field:parameter.name,
        says:`The ${parameter.name} setting states no unit, so nothing can check that it means the same `
          +`as the field it is compared against.`});

  // One report per (field, setting) pair rather than per condition. Step 1 of the ruleset
  // example compares the same two things in three rules, and telling a practitioner three times
  // that minutes are not hours is not telling them three things.
  const reported=new Set<string>();
  for(const rule of authored.rules)
    for(const group of rule.any)
      for(const condition of group.all){
        if(condition.comparator==='equals')continue;
        const field=named(condition.field);
        if(!field?.unit)continue;
        // Either form of a setting reference: the structured one a practitioner now edits, or
        // the `{{name}}` text rules authored before 2026-10-15 hold.
        const setting=settingNamed(condition.value);
        if(!setting)continue;
        const parameter=(authored.parameters??[]).find(p=>p.name===setting);
        if(!parameter?.unit)continue;
        const pair=`${condition.field}/${parameter.name}`;
        if(parameter.unit!==field.unit&&!reported.has(pair)){
          reported.add(pair);
          problems.push({field:condition.field,
            says:`${field.attribute||field.label||field.predicate} is measured in ${shown(field.unit,field.unitLabel)} and the `
              +`${parameter.name} setting is in ${shown(parameter.unit,parameter.unitLabel)}. They are compared `
              +`directly, so this rule would be wrong by whatever separates the two. State the setting in `
              +`${shown(field.unit,field.unitLabel)}, or compare against a field that is in `
              +`${shown(parameter.unit,parameter.unitLabel)}.`});
        }
      }
  // A DATE IN ARITHMETIC (experiment 200): one date taken from another gives days; nothing else a date can do here
  // means anything. A date plus a number of days is a date, which is a later extension, not a number.
  // A DATE AND TIME (2026-11-15) is a field of that kind, or one a rule writes; its difference names its unit.
  const written=new Set(authored.rules.flatMap(rule=>(rule.then??[]).filter(c=>c.datetime).map(c=>c.predicate)));
  const kindOf=(o:unknown):'date'|'datetime'|undefined=>{
    if(typeof o!=='object'||o===null||!('field' in o))return undefined;
    const f=(o as {field:string}).field;
    if(written.has(f))return authored.rules.flatMap(r=>r.then??[]).find(c=>c.predicate===f)?.datetime?.time?'datetime':'date';
    const k=named(f)?.kind;return k==='date'||k==='datetime'?k:undefined;};
  for(const [r,rule] of authored.rules.entries())
    for(const c of rule.then??[]){
      if(c.datetime){
        const d=c.datetime,label=(p:string)=>named(p)?.attribute||p;
        if(d.on!==undefined){if(!/^\d{4}-\d{2}-\d{2}$/.test(d.on))problems.push({field:c.predicate,says:`Rule ${r+1}: write the date every record shares as year-month-day, such as 1940-04-18.`});}
        else if(!named(d.date))problems.push({field:c.predicate,says:`Rule ${r+1}: choose the column holding the date.`});
        if(d.on===undefined&&!d.form)problems.push({field:c.predicate,says:`Rule ${r+1}: say how ${label(d.date)} writes its dates, such as month/day. A form is declared, never guessed.`});
        if(d.on===undefined&&d.form&&!d.form.endsWith('year')&&d.form!=='year-month-day'&&d.year===undefined)
          problems.push({field:c.predicate,says:`Rule ${r+1}: ${label(d.date)} is written ${d.form}, with no year. Give the year as a setting.`});
        if(d.time&&!d.clock)problems.push({field:c.predicate,says:`Rule ${r+1}: say whether ${label(d.time)} is on a 12-hour or a 24-hour clock.`});
        continue;
      }
      // A PART IS TAKEN FROM A DATE: a date column, or a date a rule writes.
      if(c.datePart){
        const from=c.datePart.date;
        if(!from)problems.push({field:c.predicate,says:`Rule ${r+1}: choose the column holding the date.`});
        else if(!kindOf({field:from}))problems.push({field:c.predicate,says:`Rule ${r+1}: ${named(from)?.attribute||from} is not a date, `
          +'so it has no week, month or weekday. Choose a date column.'});
        continue;
      }
      if(!c.compute)continue;
      const [a,b]=[kindOf(c.compute.left),kindOf(c.compute.right)];
      if((a||b)&&!(a&&b&&c.compute.operator==='minus'))
        problems.push({field:c.predicate,says:`Rule ${r+1}: a date can only be taken from another date, which gives days. `
          +`Choose a date for both values, and minus.`});
      else if(a&&b&&a!==b)
        problems.push({field:c.predicate,says:`Rule ${r+1}: one value is a date and the other a date and time. A date is not `
          +`taken as midnight unless written so: write both as dates and times.`});
      else if(a==='datetime'&&!c.compute.per)
        problems.push({field:c.predicate,says:`Rule ${r+1}: a difference of two dates and times names its unit: days, hours or minutes.`});
    }
  // WORDS ARE LOOKED FOR IN TEXT, and there must be some (2026-11-21).
  for(const [r,rule] of authored.rules.entries())
    for(const group of rule.any??[])for(const condition of group.all??[]){
      if(!isWordComparator(condition.comparator))continue;
      const field=named(condition.field);
      if(field&&field.kind!=='term')problems.push({field:condition.field,says:`Rule ${r+1}: ${field.attribute||condition.field} is a ${field.kind}, `
        +'so it holds no words to look for. Words are looked for in a text column.'});
      if(!containedWords(condition.value).length)problems.push({field:condition.field,says:`Rule ${r+1}: write the words to look for, `
        +'separated by commas, such as vomit, diarrh, n/v. Put a word in double quotes to keep its spaces: " flu ".'});
      // AN ITEM HOLDS NO SEPARATOR (2026-11-26): the text is split at ; / & and spaces before an item is compared, so a
      // prefix holding one can start no item. It would match nothing, and its negation everything.
      const split=condition.comparator==='startsWith'||condition.comparator==='notStartsWith'
        ?containedWords(condition.value).filter(w=>/[;/&\s]/.test(w))
        :condition.comparator==='containsToken'||condition.comparator==='notContainsToken'
          ?containedWords(condition.value).filter(w=>/[,;/&\s]/.test(w)):[];
      if(split.length)problems.push({field:condition.field,says:`Rule ${r+1}: ${split.map(w=>`"${w}"`).join(', ')} cannot start an item. `
        +'Items are the parts of the text between ; / & and spaces, so a starting word holds none of these. Write one code or word per '
        +'starting word, such as J10, B05. To find words with their spaces, use contains any of.'});
    }
  for(const [r,rule] of authored.rules.entries())
    for(const group of rule.any??[])for(const condition of group.all??[])
      if(['date','datetime'].includes(named(condition.field)?.kind??'')&&!['equals','notEquals'].includes(condition.comparator))
        problems.push({field:condition.field,says:`Rule ${r+1}: ${named(condition.field)?.attribute||condition.field} is a date, `
          +`so it cannot be more or less than a number. Compute the days between two dates, and compare those.`});
  // A SUM OR A DIFFERENCE OF TWO DIFFERENT UNITS is refused while the rule is written: houses minus people is not a
  // number of anything. A product or a quotient makes a new unit, which is the practitioner's to describe.
  for(const [r,rule] of authored.rules.entries())
    for(const c of rule.then??[]){
      if(!c.compute||(c.compute.operator!=='minus'&&c.compute.operator!=='plus'))continue;
      // A SETTING TOO is in a unit (audit ruleset-11): minutes minus a setting in hours passed unchecked.
      const sideOf=(o:unknown)=>{
        if(typeof o==='object'&&o!==null&&'field' in o){const f=named((o as {field:string}).field);
          return f?{unit:f.unit,unitLabel:f.unitLabel,name:f.attribute||f.label||f.predicate}:undefined;}
        if(isSettingReference(o as never)){const p=(authored.parameters??[]).find(x=>x.name===(o as {setting:string}).setting);
          return p?{unit:p.unit,unitLabel:p.unitLabel,name:`the setting ${p.name}`}:undefined;}
        return undefined;};
      const [a,b]=[sideOf(c.compute.left),sideOf(c.compute.right)];
      if(a?.unit&&b?.unit&&a.unit!==b.unit)
        problems.push({field:c.predicate,says:`Rule ${r+1}: ${a.name} is in ${shown(a.unit,a.unitLabel)} and `
          +`${b.name} is in ${shown(b.unit,b.unitLabel)}. A ${c.compute.operator==='minus'?'difference':'sum'} of two `
          +`different units is not a number of anything. Compute from two columns in the same unit.`});
    }
  return problems;
}

/** BANDS FROM CUT POINTS (the practitioner, 2026-11-12: "How do we assist the user in configuring age bands"). From a
 *  starting value and ascending cut points, one ordinary rule per band, at least its lower bound and less than its
 *  upper, the last open above: no gap and no overlap, and nothing hidden, since they are rules like any other. Whole
 *  numbers are labelled as people write age bands, "1 to 4"; others "1.5 to under 3". A value below the start gets no
 *  band, and the otherwise can say so. */
export function bandRules(field:string,start:number,cuts:number[],column:string):{rules:AuthoredRule[];labels:string[]}{
  const bounds=[start,...cuts];
  if(!bounds.every(Number.isFinite))throw new Error('Give the start and the cut points as numbers.');
  if(!cuts.length)throw new Error('Give at least one cut point.');
  for(let i=1;i<bounds.length;i++)if(!(bounds[i]!>bounds[i-1]!))
    throw new Error(`The cut points must rise, each above the one before: ${bounds[i-1]} then ${bounds[i]}.`);
  const whole=bounds.every(Number.isInteger),name=column.trim().replace(/[^A-Za-z0-9_]+/g,'_')||'band';
  const labels=bounds.map((lo,i)=>{const hi=bounds[i+1];
    if(hi===undefined)return `${lo} and over`;
    return whole?(hi-1===lo?`${lo}`:`${lo} to ${hi-1}`):`${lo} to under ${hi}`;});
  const rules=labels.map((label,i)=>({any:[{all:[
      {field,comparator:'notLessThan',value:bounds[i]!},
      ...(bounds[i+1]!==undefined?[{field,comparator:'lessThan',value:bounds[i+1]!}]:[])]}],
    then:[{predicate:`fwa:${name}`,value:`fwa:${label.replace(/[^A-Za-z0-9]+/g,'_')}`}]})) as unknown as AuthoredRule[];
  return {rules,labels};
}


/** COMPARE WITH A TARGET (the practitioner, 2026-11-12, asking how a person would write 7-1-7's rules by hand): one
 *  interval against one target, as ordinary rules. The days from one column to another, computed for every record; the
 *  target a setting, so it is changed in one place; Met where the days are at most the target and Not met where more;
 *  and No verdict where either value is missing, so a missing date never reads as a failure. */
export function targetRules(o:{later:string;earlier:string;days:string;target:number;setting:string;verdict:string;unitLabel?:string}):{
  rules:AuthoredRule[];otherwise:{predicate:string;value:string}[];setting:{name:string;meaning:string;unit:string;unitLabel:string};value:number}{
  const clean=(name:string,what:string)=>{const n=name.trim().replace(/[^A-Za-z0-9_]+/g,'_').replace(/^_+|_+$/g,'');
    if(!n)throw new Error(`Name the ${what}.`);return n;};
  if(!o.later||!o.earlier)throw new Error('Choose both columns.');
  if(o.later===o.earlier)throw new Error('Choose two different columns: the days from a column to itself are always 0.');
  if(!Number.isFinite(o.target)||o.target<0)throw new Error('The target is a number of days, 0 or more.');
  const days=clean(o.days,'column for the days'),verdict=clean(o.verdict,'column for the verdict'),setting=clean(o.setting,'target');
  if(days===verdict)throw new Error('The days and the verdict need different column names.');
  const unit=o.unitLabel?.trim()||'days';
  const rules=[
    {any:[{all:[]}],then:[{predicate:`fwa:${days}`,column:days,unit,meaning:`From ${o.earlier.replace(/^\w+:/,'')} to ${o.later.replace(/^\w+:/,'')}`,
      compute:{left:{field:o.later},operator:'minus',right:{field:o.earlier}}}]},
    {any:[{all:[{field:`fwa:${days}`,comparator:'notGreaterThan',value:{setting}}]}],then:[{predicate:`fwa:${verdict}`,value:'fwa:Met'}]},
    {any:[{all:[{field:`fwa:${days}`,comparator:'greaterThan',value:{setting}}]}],then:[{predicate:`fwa:${verdict}`,value:'fwa:Not_met'}]},
  ] as unknown as AuthoredRule[];
  return {rules,otherwise:[{predicate:`fwa:${verdict}`,value:'fwa:No_verdict'}],
    setting:{name:setting,meaning:`Most ${unit} from ${o.earlier.replace(/^\w+:/,'')} to ${o.later.replace(/^\w+:/,'')}`,unit,unitLabel:unit},value:o.target};
}
