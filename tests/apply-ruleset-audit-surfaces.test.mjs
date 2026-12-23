/** THE APPLY RULESET AUDIT'S SURFACE FINDINGS that need no page (docs/audits/apply_ruleset_audit-2026-12-08.md):
 *  the Inspector's rule list, a copy of a published ruleset, and the columns announced before a run. Each test failed on
 *  the code the audit read, moved unchanged into these functions first. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {rulesList,forkedRules} from '../build/ruleset-ui.js';
import {rulesAddColumns,candidateColumns} from '../build/rule-columns.js';
import {authoredUnitProblems} from '../build/authored-rules.js';
import {pinnedRuleset} from '../build/rule-application.js';
import {resolveRuleset} from '../build/rulesets.js';

const esc=s=>String(s);
const every=then=>({any:[{all:[]}],then});

test('ruleset-3: the Inspector reads a part of a date as its part and its date',()=>{
  const html=rulesList([every([{predicate:'fwa:c_Epi_week',column:'Epi week',datePart:{date:'fwa:onset',part:'epi-week'}}])],
    [{attribute:'onset',predicate:'fwa:onset'}],v=>String(v),esc);
  assert.match(html,/Epi week<\/span><span class="rule-op">is<\/span><span class="rule-value">the epi week of onset</);
});

test('ruleset-4: a copy of 7-1-7 keeps its otherwise, its settings\' units and values, and passes the unit check',()=>{
  const pin=pinnedRuleset('urn:fieldwork:ruleset:seven-one-seven','2.0.0');
  const published=resolveRuleset(pin.id,pin.version);
  const fork=forkedRules(pin,'Timeliness',[],{detectionTarget:10,notificationTarget:1,responseTarget:7},{'fw:emergenceDate':'date_emerged'});
  assert.equal(fork.authored.otherwise.length,3);
  assert.deepEqual(fork.authored.parameters.map(p=>p.unit),published.parameters.map(p=>p.unit));
  assert.deepEqual(fork.parameters,{detectionTarget:10,notificationTarget:1,responseTarget:7});
  assert.deepEqual(authoredUnitProblems(fork.authored),[]);
  // The column chosen for an input is the column the copy reads.
  assert.equal(fork.authored.fields.find(f=>f.predicate==='fw:emergenceDate').attribute,'date_emerged');
});

test('ruleset-5: a date part and a written date are announced under their column\'s name; a date part\'s number as a number',()=>{
  const node={id:'r',type:'apply_ruleset',params:{label:'r',parameters:{},authored:{title:'t',mustNotBeReadAs:'',parameters:[],fields:[],rules:[
    every([{predicate:'fwa:c_Epi_week',column:'Epi week',datePart:{date:'fwa:onset',part:'epi-week'}},
      {predicate:'fwa:c_Weekday',column:'Weekday',datePart:{date:'fwa:onset',part:'weekday-name'}},
      {predicate:'fwa:c_onset_at',column:'onset at',datetime:{date:'fwa:day',form:'month/day',year:2021}}])]}}};
  const added=rulesAddColumns(node);
  assert.deepEqual(added.computed,['Epi week']);
  assert.deepEqual(added.categories.sort(),['Weekday','onset at']);
});

test('ruleset-5: a published ruleset announces the columns it concludes before it runs',()=>{
  const node={id:'r',type:'apply_ruleset',params:{label:'r',parameters:{},ruleset:pinnedRuleset('urn:fieldwork:ruleset:seven-one-seven','2.0.0')}};
  const added=rulesAddColumns(node);
  assert.ok(added.categories.includes('detectionWithinTarget'),JSON.stringify(added));
});

/** Review of PR #50: a pin naming other rules than this build's threw here, from every step that asks what a table
 *  carries downstream of it. The columns are announced from this build's text; a run still refuses the pin. */
test('a pin whose digest is not this build\'s text still announces its columns, without throwing',()=>{
  const ruleset={...pinnedRuleset('urn:fieldwork:ruleset:seven-one-seven','2.0.0'),sha256:'0'.repeat(64)};
  const added=rulesAddColumns({id:'r',type:'apply_ruleset',params:{label:'r',parameters:{},ruleset}});
  assert.ok(added.categories.includes('detectionWithinTarget'),JSON.stringify(added));
});

test('ruleset-5: a column called name is offered, and a column of dates is offered as dates',()=>{
  const kinds=Object.fromEntries(candidateColumns([{name:'Ana',onset:'2024-01-15',at:'2024-01-15T08:30',n:2},
    {name:'Ben',onset:'2024-01-16',at:'2024-01-16T09:00',n:3}]).map(c=>[c.attribute,c.kind]));
  assert.deepEqual(kinds,{name:'term',onset:'date',at:'datetime',n:'number'});
});

/** ADDITIVE POINTS AND A TOKEN COUNT ARE NUMBERS, under the names their author gave them (found 2026-12-22, building
 *  MERS's age-standardized case fatality): a column "died" adding 1 where outcome is Dead was offered to Rate as the
 *  category "c_died", so no step could pick it by its name before a run. */
test('a column of additive points or a token count is announced as a number, under its own name',()=>{
  const node={id:'r',type:'apply_ruleset',params:{label:'r',parameters:{},authored:{title:'t',fields:[],parameters:[],rules:[
    {any:[{all:[{field:'fwa:outcome',comparator:'equals',value:'fwa:Dead'}]}],then:[{predicate:'fwa:c_died',column:'died',addPoints:1}]},
    every([{predicate:'fwa:c_symptoms',column:'symptoms',countTokens:{field:'fwa:complaint',tokens:'fever, cough'}}])]}}};
  const added=rulesAddColumns(node);
  assert.deepEqual(added.computed.sort(),['died','symptoms']);
  assert.deepEqual(added.categories,[]);
});
