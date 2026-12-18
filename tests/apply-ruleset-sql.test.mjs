import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInThisContext} from 'node:vm';
import {executeWorkflow,validateWorkflow} from '../build/core.js';
import {applyRulesetSql,sqlRowsOf,ident} from '../build/sql-equivalent.js';
import {pinnedRuleset} from '../build/rule-application.js';
import {resolveRuleset,WRITTEN_IN_WORKFLOW} from '../build/rulesets.js';

/** APPLY RULESET'S SQL IS THE STEP (the practitioner, 2026-12-12: "If the input is a table should it show the SQL too?",
 *  then yes, in 0.228). Each query shown is run in SQLite, the sql.js build Fieldwork ships, on the step's input, and its
 *  rows compared with what the step itself gives, run through the workflow: directly, or by the reasoner. */
const require=createRequire(import.meta.url);
const SQL=await require('sql.js')();
const root=new URL('../',import.meta.url);
globalThis.self=globalThis;
runInThisContext(readFileSync(new URL('vendor/eye-21.1.24.js',root),'utf8'),{filename:'eye.js'});
const reason=async input=>(await eyereasoner.n3reasoner(input,undefined,{outputType:'quads'}))
  .map(q=>({subject:q.subject.value,predicate:q.predicate.value,object:q.object.value}));

function query(table,name,sql){
  const db=new SQL.Database(),file=sqlRowsOf(table);
  db.run(`CREATE TABLE ${ident(name)} (${file.columns.map(c=>`${ident(c)} ${file.numbers.includes(c)?'REAL':'TEXT'}`).join(', ')})`);
  const insert=db.prepare(`INSERT INTO ${ident(name)} VALUES (${file.columns.map(()=>'?').join(', ')})`);
  for(const row of file.rows)insert.run(file.columns.map(c=>row[c]));
  insert.free();
  const [result]=db.exec(sql);db.close();
  return result?result.values.map(v=>Object.fromEntries(result.columns.map((c,i)=>[c,v[i]]))):[];
}
const cell=v=>v===null||v===undefined?'':typeof v==='number'?String(Number(v.toPrecision(12))):/^-?\d+(\.\d+)?(e[-+]?\d+)?$/i.test(String(v))?String(Number(Number(v).toPrecision(12))):String(v);
const written=kind=>({id:WRITTEN_IN_WORKFLOW,version:'1.0.0',title:'Rules written in this workflow',inputs:[['subjects',kind]],output:kind});

/** The step run in a workflow, and its query in SQLite: the same rows, the same columns, in the same order. */
async function same(table,params,{name='Visits',contract}={}){
  const port=params.ruleset.inputs[0][0];
  const w={schema:'fieldwork/workflow/1',name:'SQL',nodes:[
    {id:'t',type:'table_input',x:0,y:0,params:{label:name,keys:table.keys,valueField:table.valueField,data:table}},
    {id:'r',type:'apply_ruleset',x:300,y:0,params:{label:'Rules',parameters:{},...params}},
    {id:'out',type:'table_output',x:600,y:0,params:{label:'Out',inputMode:'table'}}],
    edges:[{id:'e',from:'t',to:'r',port},{id:'e2',from:'r',to:'out',port:'table'}]};
  const run=await executeWorkflow(validateWorkflow(JSON.parse(JSON.stringify(w))),reason);
  const out=run.outputs.find(o=>o.nodeId==='out');
  assert.ok(out,`the step ran: ${JSON.stringify(run.unfinished??run.errors??'')}`);
  const rules=params.authored??{fields:resolveRuleset(params.ruleset.id,params.ruleset.version).inputContract.fieldFrom,
    rules:resolveRuleset(params.ruleset.id,params.ruleset.version).authored.rules};
  const shown=applyRulesetSql(rules,params.parameters??{},table,name,contract);
  assert.ok(shown.sql,shown.notShown);
  const got=query(table,name,shown.sql);
  const keys=[...new Set(out.rows.flatMap(r=>Object.keys(r.key)))];
  const expected=out.rows.map(r=>[...keys.map(k=>cell(r.key[k])),cell(r.value)].join(' | '));
  assert.deepEqual(got.map(r=>[...keys.map(k=>cell(r[k])),cell(r[table.valueField])].join(' | ')),expected,shown.sql);
  // THE STEP'S COLUMNS, IN ITS ORDER (0.231): the table's own, the new ones as the rules are written, the measured one last.
  const step=run.tables?.r;
  if(step&&got.length)assert.deepEqual(Object.keys(got[0]),[...step.keys,...(step.valueField?[step.valueField]:[])],`the query's columns are the step's\n${shown.sql}`);
  return shown.sql;
}

const visits={kind:'data-table',keys:['visit','complaint','age','weight'],valueField:'temp',numericKeys:{weight:'kilogram'},
  rows:[
    {key:{visit:'v1',complaint:'Fever, cough',age:'Under 5!',weight:'12'},value:38.6},
    {key:{visit:'v2',complaint:'vomiting',age:'5 to 14',weight:''},value:37.1},
    {key:{visit:'v3',complaint:'',age:'Under 5',weight:'9.5'},value:null},
    {key:{visit:'v4',complaint:'Stomach FLU',age:'',weight:'30'},value:39.2},
    {key:{visit:'v5',complaint:'rash',age:'15 plus',weight:'0'},value:36.4}],
  rowCount:5,missingValueCount:1};
const fields=[{attribute:'temp',predicate:'fwa:temp',kind:'number',unit:'http://qudt.org/vocab/unit/DEG_C'},
  {attribute:'complaint',predicate:'fwa:complaint',kind:'term'},{attribute:'age',predicate:'fwa:age',kind:'term'},
  {attribute:'weight',predicate:'fwa:weight',kind:'number',unit:'http://qudt.org/vocab/unit/KiloGM'}];
const rule=(all,then)=>({any:[{all}],then});

test('categories by the reasoner: a number against a setting, a word read as a term, is recorded and is not',async()=>{
  const sql=await same(visits,{ruleset:written('table'),parameters:{fever:38},authored:{title:'Fever',mustNotBeReadAs:'',
    parameters:[{name:'fever',meaning:'A fever from',unit:'http://qudt.org/vocab/unit/DEG_C'}],fields,rules:[
      rule([{field:'fwa:temp',comparator:'greaterThan',value:{setting:'fever'}}],[{predicate:'fwa:fever',value:'fwa:Fever'}]),
      rule([{field:'fwa:temp',comparator:'notGreaterThan',value:{setting:'fever'}}],[{predicate:'fwa:fever',value:'fwa:No_fever'}]),
      rule([{field:'fwa:tempKnown',comparator:'equals',value:false}],[{predicate:'fwa:fever',value:'fwa:Not_recorded'}]),
      rule([{field:'fwa:age',comparator:'equals',value:'fwa:Under_5'}],[{predicate:'fwa:band',value:'fwa:Child'}])]}});
  // "Under 5!" and "Under 5" both read as the term Under_5, so both are listed.
  assert.match(sql,/IN \('Under 5!', 'Under 5'\)/);
});

test('evaluated directly: words, an otherwise, two rules that disagree, and a rule over every record',async()=>{
  await same(visits,{ruleset:written('table'),authored:{title:'Syndromes',mustNotBeReadAs:'',parameters:[],fields,
    otherwise:[{predicate:'fwa:syndrome',value:'fwa:Cannot_be_classified'}],rules:[
      rule([{field:'fwa:complaint',comparator:'contains',value:'fever, "flu"'}],[{predicate:'fwa:syndrome',value:'fwa:ILI'}]),
      rule([{field:'fwa:complaint',comparator:'contains',value:'vomit, stomach'}],[{predicate:'fwa:syndrome',value:'fwa:GI'}]),
      rule([{field:'fwa:complaint',comparator:'notContains',value:'rash'},{field:'fwa:age',comparator:'notEquals',value:'fwa:Under_5'}],
        [{predicate:'fwa:review',value:'fwa:Review'}]),
      rule([],[{predicate:'fwa:seen',value:'fwa:Yes'}])]}});
});

test('computed values: times a number, divided by a column with a zero, an operand not recorded, a key column overwritten',async()=>{
  await same(visits,{ruleset:written('table'),authored:{title:'Dose',mustNotBeReadAs:'',parameters:[],fields,rules:[
    rule([{field:'fwa:age',comparator:'equals',value:'fwa:Under_5'}],[{predicate:'fwa:dose',column:'dose_mg',compute:{left:{field:'fwa:weight'},operator:'times',right:15},unit:'mg'}]),
    rule([],[{predicate:'fwa:per',column:'temp_per_kg',compute:{left:{field:'fwa:temp'},operator:'dividedBy',right:{field:'fwa:weight'}}}]),
    rule([{field:'fwa:weight',comparator:'notLessThan',value:30}],[{predicate:'fwa:complaint',value:'fwa:Adult_dose'}])]}});
});

test('the published projection extract, by the reasoner, says its contract is checked before the rules',async()=>{
  const keys=['site_id','scenario','basis','family','year','quantile'];
  const row=(site,v)=>({key:{site_id:site,scenario:'ssp245',basis:'medium',family:'with_vlm',year:'2100',quantile:'0.5'},value:v});
  const table={kind:'data-table',keys,valueField:'value_mm',unit:'millimetre',rows:[row('145',650),row('1708',null),row('260',590)],rowCount:3,missingValueCount:1};
  const pin=pinnedRuleset('urn:fieldwork:ruleset:extract-contract','1.0.0');
  const contract={title:'Published projection extract',table:resolveRuleset(pin.id,pin.version).inputContract.tableContract};
  const sql=await same(table,{ruleset:pin},{name:'Projections',contract});
  assert.match(sql,/checks the table against Published projection extract's contract: the query above/);
});

test('what SQL cannot say as the step does is said as not shown',()=>{
  const t=visits,base={title:'x',mustNotBeReadAs:'',parameters:[],fields};
  const notShown=authored=>applyRulesetSql({...base,...authored},{},t,'Visits').notShown;
  // A RULE READING WHAT ANOTHER CONCLUDES is shown since 0.231, and run against the step below; whether it is recorded is not.
  assert.match(notShown({rules:[rule([],[{predicate:'fwa:a',value:'fwa:A'}]),rule([{field:'fwa:aKnown',comparator:'equals',value:false}],[{predicate:'fwa:b',value:'fwa:B'}])]}),
    /asks whether what another rule concludes is recorded/);
  assert.match(notShown({order:{by:'visit',within:[],previous:'row'},rules:[rule([],[{predicate:'fwa:d',compute:{left:{field:'fwa:temp'},operator:'minus',right:{field:'fwa:temp',previous:true}}}])]}),
    /sort the records first/);
  assert.match(notShown({rules:[rule([{field:'fwa:complaint',comparator:'startsWith',value:'J10'}],[{predicate:'fwa:a',value:'fwa:A'}])]}),
    /word at the start of an item/);
});

/** GEMINI'S REVIEW OF PR #45 (2026-12-13), finding 4: three places the query and the step parted. Each is run as the
 *  others are, the step against its query in SQLite, or is said as not shown. */
test('a word with a letter past A to Z, in the rules or the table, is matched as the step matches it or not shown',async()=>{
  const notes={kind:'data-table',keys:['id','note'],valueField:'n',rows:[
    {key:{id:'1',note:'Ébola suspect'},value:1},{key:{id:'2',note:'ébola'},value:1},{key:{id:'3',note:'measles'},value:1}],rowCount:3,missingValueCount:0};
  const authored={title:'Words',mustNotBeReadAs:'',parameters:[],fields:[{attribute:'note',predicate:'fwa:note',kind:'term'}],
    rules:[rule([{field:'fwa:note',comparator:'contains',value:'ébola'}],[{predicate:'fwa:flag',value:'fwa:Yes'}])]};
  const shown=applyRulesetSql(authored,{},notes,'Notes');
  if(shown.sql)await same(notes,{ruleset:written('table'),authored});
  else assert.match(shown.notShown,/LOWER/);
});

test('a column the rule names is the column the step writes, by the reasoner as directly',async()=>{
  await same(visits,{ruleset:written('table'),authored:{title:'Named',mustNotBeReadAs:'',parameters:[],fields,rules:[
    rule([{field:'fwa:age',comparator:'equals',value:'fwa:Under_5'}],[{predicate:'fwa:status',column:'my_status',value:'fwa:High'}])]}});
});

test('two predicates the rules write into one column are written as the step writes them',async()=>{
  await same(visits,{ruleset:written('table'),authored:{title:'Shared',mustNotBeReadAs:'',parameters:[],fields,rules:[
    rule([{field:'fwa:age',comparator:'equals',value:'fwa:Under_5'}],[{predicate:'fwa:p1',column:'out',value:'fwa:A'}]),
    rule([{field:'fwa:age',comparator:'equals',value:'fwa:Under_5'}],[{predicate:'fwa:p2',column:'out',value:'fwa:B'}]),
    rule([{field:'fwa:complaint',comparator:'contains',value:'rash'}],[{predicate:'fwa:p2',column:'out',value:'fwa:B'}])]}});
});

test('a rule concluding the column the table measures is written as the step writes it, or not shown',async()=>{
  const authored={title:'Measured',mustNotBeReadAs:'',parameters:[],fields,
    rules:[rule([{field:'fwa:age',comparator:'equals',value:'fwa:Under_5'}],[{predicate:'fwa:temp',value:'fwa:High'}])]};
  const shown=applyRulesetSql(authored,{},visits,'Visits');
  if(shown.sql)await same(visits,{ruleset:written('table'),authored});
  else assert.match(shown.notShown,/measures/);
});

test('a value that is not a number, in a column declared numeric, is said as it is, not as a number with its unit',()=>{
  const base={title:'x',mustNotBeReadAs:'',parameters:[],fields,rules:[rule([{field:'fwa:weight',comparator:'greaterThan',value:10}],[{predicate:'fwa:big',value:'fwa:Yes'}])]};
  const said=weight=>applyRulesetSql(base,{},{...visits,rows:[...visits.rows,{key:{visit:'v6',complaint:'',age:'',weight},value:37}]},'Visits').notShown;
  assert.match(said('unknown'),/weight holds "unknown", which is not a number/);
  assert.match(said('12 kg'),/number written with its unit, "12 kg"/);
});

/** A RULE THAT READS WHAT ANOTHER CONCLUDES (0.231; the practitioner, 2026-12-14, on the sea-level example's "The 2100
 *  level at the gauge": "This apply ruleset from sea level rise does not have SQL"). Its four rules compute, each from the
 *  one before: the sea above the geoid, the rise in metres, the baseline, the level. Each layer of the query computes the
 *  columns the one inside it gave, so the rows are the step's. */
const gauges={kind:'data-table',keys:['site_id','egm2008_m','mss_m'],valueField:'rise_mm',numericKeys:{egm2008_m:'metre',mss_m:'metre'},
  rows:[
    {key:{site_id:'site-1',egm2008_m:'44.1',mss_m:'45.0'},value:610},
    {key:{site_id:'site-2',egm2008_m:'',mss_m:'45.2'},value:640},
    {key:{site_id:'site-3',egm2008_m:'43.9',mss_m:'44.5'},value:null},
    {key:{site_id:'site-4',egm2008_m:'44.0',mss_m:'44.0'},value:0}],
  rowCount:4,missingValueCount:1};
const gaugeFields=[{attribute:'site_id',predicate:'fwa:siteId',kind:'term'},
  {attribute:'egm2008_m',predicate:'fwa:egm2008M',kind:'number',unit:'http://qudt.org/vocab/unit/M'},
  {attribute:'mss_m',predicate:'fwa:mssM',kind:'number',unit:'http://qudt.org/vocab/unit/M'},
  {attribute:'rise_mm',predicate:'fwa:riseMm',kind:'number',unit:'http://qudt.org/vocab/unit/MilliM'}];
const computed=(predicate,column,left,operator,right)=>rule([],[{predicate,column,compute:{left,operator,right},unit:'metres'}]);
const levelRules=[
  computed('fwa:c_sea_above_geoid_m','sea_above_geoid_m',{field:'fwa:mssM'},'minus',{field:'fwa:egm2008M'}),
  computed('fwa:c_rise_m','rise_m',{field:'fwa:riseMm'},'dividedBy',1000),
  computed('fwa:c_baseline_m','baseline_m',{field:'fwa:c_sea_above_geoid_m'},'plus',0.02935),
  computed('fwa:c_level_m','level_m',{field:'fwa:c_baseline_m'},'plus',{field:'fwa:c_rise_m'})];

test('rules that compute from what other rules compute: the sea-level example’s 2100 level at the gauge',async()=>{
  const sql=await same(gauges,{ruleset:written('table'),authored:{title:'The 2100 level',mustNotBeReadAs:'',parameters:[],
    fields:gaugeFields,rules:levelRules}},{name:'Gauges'});
  assert.match(sql,/FROM \(/,'a layer computes from the one inside it');
});

// SURIGAO'S FIRST GAUGE HAS NO SEA SURFACE (found 2026-12-14, running each shown query on the sea-level example): the
// first rule had nothing to compute from on the first row, so the step named the second rule's column first, and its
// columns came out in another order than Manila's from the same rules.
test('a step’s new columns are in the order its rules are written, whichever row has a value first',async()=>{
  const first={...gauges,rows:[{key:{site_id:'site-0',egm2008_m:'44.2',mss_m:''},value:590},...gauges.rows],rowCount:5};
  await same(first,{ruleset:written('table'),authored:{title:'The 2100 level',mustNotBeReadAs:'',parameters:[],
    fields:gaugeFields,rules:levelRules}},{name:'Gauges'});
  const run=await executeWorkflow(validateWorkflow({schema:'fieldwork/workflow/1',name:'Order',nodes:[
    {id:'t',type:'table_input',x:0,y:0,params:{label:'Gauges',keys:first.keys,valueField:first.valueField,data:first}},
    {id:'r',type:'apply_ruleset',x:300,y:0,params:{label:'Rules',parameters:{},ruleset:written('table'),authored:{title:'L',mustNotBeReadAs:'',parameters:[],fields:gaugeFields,rules:levelRules}}},
    {id:'out',type:'table_output',x:600,y:0,params:{label:'Out',inputMode:'table'}}],
    edges:[{id:'e',from:'t',to:'r',port:'subjects'},{id:'e2',from:'r',to:'out',port:'table'}]}),reason);
  assert.deepEqual(run.tables.r.keys.slice(3),['sea_above_geoid_m','rise_m','baseline_m','level_m']);
});

test('a rule that reads what another concludes, a word or a computed number, and rules that conclude from each other',async()=>{
  await same(gauges,{ruleset:written('table'),authored:{title:'Above',mustNotBeReadAs:'',parameters:[],fields:gaugeFields,rules:[
    ...levelRules,
    rule([{field:'fwa:c_level_m',comparator:'greaterThan',value:1.5}],[{predicate:'fwa:high',value:'fwa:Above'}]),
    rule([{field:'fwa:c_level_m',comparator:'notGreaterThan',value:1.5}],[{predicate:'fwa:high',value:'fwa:Below'}]),
    rule([{field:'fwa:high',comparator:'equals',value:'fwa:Above'}],[{predicate:'fwa:flag',value:'fwa:Look'}])]}},{name:'Gauges'});
  await same(visits,{ruleset:written('table'),authored:{title:'Chained words',mustNotBeReadAs:'',parameters:[],fields,rules:[
    rule([{field:'fwa:age',comparator:'equals',value:'fwa:Under_5'}],[{predicate:'fwa:band',value:'fwa:Child'}]),
    rule([{field:'fwa:band',comparator:'equals',value:'fwa:Child'}],[{predicate:'fwa:dose',value:'fwa:Half_dose'}]),
    rule([{field:'fwa:band',comparator:'notEquals',value:'fwa:Child'}],[{predicate:'fwa:dose',value:'fwa:Full_dose'}])]}});
  const circle=applyRulesetSql({title:'Circle',mustNotBeReadAs:'',parameters:[],fields:gaugeFields,rules:[
    computed('fwa:a','a',{field:'fwa:b'},'plus',1),computed('fwa:b','b',{field:'fwa:a'},'plus',1)]},{},gauges,'Gauges');
  assert.match(circle.notShown??'',/conclude from each other in a circle/);
});

/** PR #59'S RE-REVIEW (2026-12-15): three places chained rules and their query parted. A query that is shown must give
 *  the step's rows; one that cannot says why it is not shown. */
const authoredOf=rules=>({title:'Chained',mustNotBeReadAs:'',parameters:[],fields:gaugeFields,rules});
async function sameOrSaid(rules,why){
  const shown=applyRulesetSql(authoredOf(rules),{},gauges,'Gauges');
  if(shown.sql)return same(gauges,{ruleset:written('table'),authored:authoredOf(rules)},{name:'Gauges'});
  assert.match(shown.notShown,why);
}
test('a rule computing a column from itself is the step’s or not shown',async()=>{
  await sameOrSaid([computed('fwa:a','a',{field:'fwa:a'},'plus',1)],/from what it concludes|circle/);
});
// NOT A FALSE CIRCLE (checked 2026-12-15): the step fires a rule's conclusions together, once all it computes from is
// known, so the rule concluding a, and d from c, waits on c, and c's rule on a. The step leaves d unknown; the query is
// not shown, saying why, rather than computing a column the step does not.
test('a rule with two conclusions waits on what either computes from, as the step fires it',async()=>{
  const two=rule([],[{predicate:'fwa:a',column:'a',compute:{left:{field:'fwa:egm2008M'},operator:'plus',right:1},unit:'metres'},
    {predicate:'fwa:d',column:'d',compute:{left:{field:'fwa:c'},operator:'plus',right:1},unit:'metres'}]);
  await sameOrSaid([two,computed('fwa:c','c',{field:'fwa:a'},'plus',1)],/circle/);
});
test('a rule writing over a column the table has, read by another rule, is the step’s or not shown',async()=>{
  await sameOrSaid([computed('fwa:egm2008M','egm2008_m',{field:'fwa:egm2008M'},'plus',100),
    computed('fwa:e','e',{field:'fwa:egm2008M'},'plus',1)],/writes over|table has/);
});

/** A COMPUTED COLUMN WITH NOTHING IN IT IS NULL, NOT AN EMPTY STRING (found 2026-12-17 by Apply ruleset's own Run it,
 *  the first time the dialog compared the query with the table the rules make).
 *
 *  `evaluatedTable` declares a computed column numeric, so the step's empty cell there is NULL. The query wrote `''`,
 *  which SQLite reads as 0 in a later `AVG` or `SUM` over the query's output -- the same class of defect as `sql-4`.
 *
 *  `same()` above could not catch it: its `cell()` maps null to the empty string, so the two compare equal. The
 *  dialog's `sameRows` does not, which is why the surface found it and this suite did not. Asserted here on the raw
 *  cells the query returns. */
test('a computed column is NULL where an operand is empty, not an empty string',async()=>{
  const params={ruleset:written('table'),authored:{title:'Rules',mustNotBeReadAs:'a diagnosis',parameters:[],fields,
    rules:[rule([{field:'fwa:weightKnown',comparator:'equals',value:true}],
      [{predicate:'fwa:perKg',compute:{left:{field:'fwa:temp'},operator:'dividedBy',right:{field:'fwa:weight'}},
        column:'per_kg',meaning:'Temperature per kilogram, which is nonsense and is here to be arithmetic',unit:'1'}])]}};
  const sql=await same(visits,params);
  const got=query(visits,'Visits',sql);
  const by=Object.fromEntries(got.map(r=>[r.visit,r.per_kg]));
  // v2's weight is empty, so there is nothing to divide by: the step leaves the cell empty and declares the column a
  // number, which is NULL.
  assert.equal(by.v2,null,'an empty operand gives NULL');
  // v3's temperature is empty: same again, through the other operand.
  assert.equal(by.v3,null,'an empty value gives NULL');
  // v5's weight is 0: division by zero is not a number either, and the step leaves it empty.
  assert.equal(by.v5,null,'division by zero gives NULL');
  // And where both are there, it is the number.
  assert.equal(Number(by.v1).toFixed(4),(38.6/12).toFixed(4));
});

/** AND SO IS A COUNTED COLUMN, for the same reason and eight lines up in the same file (found 2026-12-18, in Gemini's
 *  review of this batch, and reproduced here before anything was changed).
 *
 *  `evaluation.computedColumns` holds `countTokens` conclusions as well as `compute` ones
 *  (`src/rule-evaluation.ts:248`), so `evaluatedTable` declares a counted column numeric exactly as it declares a
 *  computed one -- and `sqlRowsOf` then loads the step's empty cell there as NULL. The query wrote `''`: a row that
 *  matched no rule, or whose text cell is empty, came back as an empty string in a column of numbers, which a later
 *  `AVG` or `SUM` over the query's output reads as zero.
 *
 *  Both limbs are asserted, because `ELSE ${kept}` appears twice on that line: the rule not matching, and the text
 *  being empty where it did. */
test('a counted column is NULL where no rule matched or the text is empty, not an empty string',async()=>{
  const params={ruleset:written('table'),authored:{title:'Rules',mustNotBeReadAs:'a diagnosis',parameters:[],fields,
    rules:[rule([{field:'fwa:age',comparator:'equals',value:'fwa:Under_5'}],
      [{predicate:'fwa:signs',countTokens:{field:'fwa:complaint',tokens:'fever, cough, rash'},
        column:'signs',meaning:'How many of the named signs the complaint mentions',unit:'1'}])]}};
  const sql=await same(visits,params);
  const got=query(visits,'Visits',sql);
  const by=Object.fromEntries(got.map(r=>[r.visit,r.signs]));
  // v1 is Under 5 and says "Fever, cough": two of the three named signs.
  assert.equal(Number(by.v1),2,'the count where the rule matched and there is text to read');
  // v3 is Under 5 and its complaint is empty: there is nothing to count, which is not a count of zero.
  assert.equal(by.v3,null,'an empty text cell gives NULL, not an empty string');
  // v2, v4 and v5 are not Under 5, so the rule never fired and the column holds nothing for them.
  assert.equal(by.v2,null,'a row no rule matched gives NULL');
  assert.equal(by.v5,null,'and so does the last of them');
});
