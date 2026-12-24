import test from 'node:test';
import assert from 'node:assert/strict';
import {Store,Parser} from 'n3';
import {fromWideTable,computeRate,rateReceipt} from '../build/rate.js';
import {validateGraph} from '../scripts/validate-ontology.mjs';

/** A VERY SMALL RATE IS WRITTEN AS A DECIMAL (found in the review of PR #68, 2026-12-23). The receipt wrote each number
 *  into xsd:decimal with String(n), and below 1e-6 JavaScript writes 5e-8, which xsd:decimal's lexical form refuses: a
 *  receipt that does not conform, for one death among 20 million per person. Every number in it, the interval's bounds
 *  too, must read as the decimal it is. */
const wide={kind:'data-table',keys:['area','deaths','people'],valueField:'value',rowCount:2,missingValueCount:2,
  rows:[{key:{area:'A',deaths:'1',people:'20000000'},value:null},{key:{area:'B',deaths:'3',people:'4000000'},value:null}]};
const rateOf=extra=>computeRate(fromWideTable(wide,['deaths','people']),{numeratorField:'deaths',denominatorField:'people',
  groupBy:'area',denominatorUnit:'people',rateKind:'proportion',multiplier:1,minimumDenominator:1,
  numeratorPeriod:'2025',denominatorVintage:'2025',...extra});
const DECIMAL=/^[+-]?(\d+(\.\d*)?|\.\d+)$/;

test('a rate below one in a million is written as a decimal, and the receipt conforms',async()=>{
  for(const [label,extra] of [['no interval',{}],['with its interval',{interval:true}]]){
    const facts=rateReceipt({id:'r'},rateOf(extra),'run','src').facts;
    const decimals=[...facts.matchAll(/"([^"]*)"\^\^xsd:decimal/g)].map(m=>m[1]);
    assert.ok(decimals.length>0,`${label}: no decimal written`);
    assert.deepEqual(decimals.filter(d=>!DECIMAL.test(d)),[],`${label}: not decimals`);
    assert.match(facts,/fw:rateValue "0\.00000005"\^\^xsd:decimal/,`${label}: 1 in 20 million`);
    const report=await validateGraph(new Store(new Parser().parse(facts)));
    assert.equal(report.conforms,true,`${label}:\n`+report.results.map(r=>`${r.path?.value} ${r.message}`).join('\n'));
  }
});

test('the decimal form keeps JavaScript\u2019s digits and moves the point',async()=>{
  const {xsdDecimal}=await import('../build/xsd-decimal.js');
  for(const [n,want] of [[5e-8,'0.00000005'],[-2.5e-7,'-0.00000025'],[1.2345e-10,'0.00000000012345'],[1e21,'1000000000000000000000'],
    [1.5e21,'1500000000000000000000'],[1.234567e22,'12345670000000000000000'],[123.45,'123.45'],[0,'0'],[-0,'0'],[0.000001,'0.000001']]){
    assert.equal(xsdDecimal(n),want,String(n));
    assert.equal(Number(xsdDecimal(n)),n===0?0:n,`${n} reads back`);
  }
  assert.equal(xsdDecimal(Infinity),'Infinity','not finite: its text kept, for the receipt check to find');
});
