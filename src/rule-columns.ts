/** WHAT APPLY RULESET ADDS AND READS, known before a run: the columns its rules write, and the kind of each column the
 *  records arriving carry. Moved out of app.ts (2026-12-08, the Apply ruleset audit) so it is tested without a page. */
import type {WorkflowNode} from './types.js';
import type {AuthoredConclusion,AuthoredOtherwise} from './authored-rules.js';
import {isNamePart} from './date-parts.js';
import {rulesetToShow} from './rulesets.js';
import {dayNumber,minuteNumber} from './authored-application.js';

const local=(predicate:string)=>predicate.slice(predicate.indexOf(':')+1);

/** The columns a step's rules add: numbers it computes, and categories, under the names the table will give them.
 *
 *  A PART OF A DATE OR A WRITTEN DATE is under its column's name, a numbered part is a number, and a published ruleset's
 *  conclusions are announced too (audit ruleset-5): before, they were categories under the rules' internal name, and a
 *  published ruleset announced nothing until it ran. */
export function rulesAddColumns(node:WorkflowNode):{computed:string[]; categories:string[]}{
  if(node.type!=='apply_ruleset')return {computed:[],categories:[]};
  const held=node.params.authored??rulesetToShow(node.params.ruleset)?.authored as {rules:{then:AuthoredConclusion[]}[];otherwise?:AuthoredOtherwise[]}|undefined;
  if(!held)return {computed:[],categories:[]};
  const then=held.rules.flatMap(r=>r.then);
  const named=(c:AuthoredConclusion)=>c.column?.trim()||local(c.predicate);
  // ADDITIVE POINTS AND A TOKEN COUNT ARE NUMBERS TOO (2026-12-22): announced as categories under the rules' internal
  // name, a column "died" reached the next step as "c_died", a category.
  const isNumber=(c:AuthoredConclusion)=>!!c.compute||c.addPoints!==undefined||!!c.countTokens||(!!c.datePart&&!isNamePart(c.datePart.part));
  const computed=[...new Set(then.filter(isNumber).map(named))];
  const categories=[...new Set([...then.filter(c=>!isNumber(c)).map(c=>c.datePart||c.datetime?named(c):local(c.predicate)),
    ...(held.otherwise??[]).map(o=>local(o.predicate))])];
  return {computed,categories};
}

/** Each column the records carry, with its kind read from its values: a number, true or false, a date, a date and time,
 *  or text. A column called name is offered like any other (audit ruleset-5). */
export function candidateColumns(records:Record<string,unknown>[]):{attribute:string;predicate:string;kind:'number'|'boolean'|'date'|'datetime'|'term';label:string}[]{
  const seen=new Map<string,unknown[]>();
  for(const properties of records)
    for(const [key,value] of Object.entries(properties)){
      if(value===null||value===undefined||value==='')continue;
      (seen.get(key)??seen.set(key,[]).get(key)!).push(value);
    }
  const kindOf=(values:unknown[])=>values.every(v=>typeof v==='number')?'number' as const
    :values.every(v=>typeof v==='boolean')?'boolean' as const
    :values.every(v=>typeof v==='string'&&dayNumber(v)!==undefined)?'date' as const
    :values.every(v=>typeof v==='string'&&minuteNumber(v)!==undefined)?'datetime' as const:'term' as const;
  return [...seen].map(([attribute,values])=>({attribute,
    predicate:`fwa:${attribute.replace(/[^A-Za-z0-9]+(.)/g,(_,c:string)=>c.toUpperCase()).replace(/[^A-Za-z0-9]/g,'')}`,
    kind:kindOf(values),label:attribute}));
}

/** THE UNIT THE TABLE STATES, CARRIED TO THE RULES (2026-12-10). A number column the table declares, by its value
 *  column's unit or a unit beside a numeric key, is offered with that unit, so it is not typed again. A column the
 *  table states no unit for is left as it was, and the rules still ask for one. */
export function columnUnits<C extends {attribute:string;kind:string}>(columns:C[],
  table:{valueField?:string;unit?:string;numericKeys?:Record<string,string>;columns?:Record<string,{unit?:string}>}|undefined):(C&{unitLabel?:string})[]{
  if(!table)return columns;
  // A MAP, and a column's own unit read too (PR #42 review): a wide result of Query tables with SQL carries its units on
  // its columns, and a column named constructor read the object's own property.
  const units=new Map<string,string>();
  for(const [c,m] of Object.entries(table.columns??{}))if(m?.unit?.trim())units.set(c,m.unit.trim());
  for(const [c,u] of Object.entries(table.numericKeys??{}))if(u?.trim())units.set(c,u.trim());
  if(table.valueField&&table.unit?.trim())units.set(table.valueField,table.unit.trim());
  return columns.map(c=>c.kind==='number'&&units.has(c.attribute)?{...c,unitLabel:units.get(c.attribute)!}:c);
}
