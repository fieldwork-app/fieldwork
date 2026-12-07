import test from 'node:test';
import assert from 'node:assert/strict';

/** A LINE IS NOT COUNTED AS BARS (experiment 244, the charts worked example, 2026-12-06).
 *
 *  Laid out in the gallery, every series-together chart in the syndromic surveillance example said "1,050 bars, one per
 *  period", and that "363 bars sit at zero; a withheld value and a measured zero are drawn the same way". The figure is
 *  lines, and since Chart 0.28.2 a point with no value is a gap in its line, not a zero. The note is written in the run,
 *  so this runs the workflow and reads the note the run wrote. */
async function noteOf(chartParams,{gap=false}={}){
  const {executeWorkflow,validateWorkflow}=await import('../build/core.js');
  const rows=[];for(let d=1;d<=10;d++)for(const s of ['GI','ILI'])
    rows.push({key:{date:`2024-01-${String(d).padStart(2,'0')}`,syndrome:s},value:d===4&&s==='GI'?0:d+(s==='GI'?1:5)});
  const data={kind:'data-table',keys:['date','syndrome'],valueField:'visits',rowCount:rows.length,missingValueCount:0,rows};
  const w={schema:'fieldwork/workflow/1',id:'s',name:'Visits',nodes:[
    {id:'t',type:'table_input',x:0,y:0,params:{label:'Visits',keys:data.keys,valueField:'visits',data}},
    {id:'cs',type:'case_series',x:0,y:0,params:{label:'By day',source:'table',dateField:'date',dateKind:'onset',period:'day',weightField:'visits',splitBy:'syndrome'}},
    {id:'chart',type:'chart_output',x:0,y:0,params:{label:'Visits by day',renderer:'vega-lite',...chartParams}}],
    edges:[{id:'1',from:'t',to:'cs',port:'cases'},{id:'2',from:'cs',to:'chart',port:'records'}]};
  const result=await executeWorkflow(validateWorkflow(w),async()=>[]);
  return (result.machined??{}).chart?.[0]?.text??'';
}

test('series together: the note counts lines, never bars, and claims no zero is drawn as a withheld value',async()=>{
  const text=await noteOf({figure:'series',panelsBy:'syndrome'});
  assert.ok(text,'the run wrote a note');
  assert.doesNotMatch(text,/\bbars?\b/,text);
  assert.doesNotMatch(text,/drawn the same way/,text);
  assert.match(text,/2 lines, one per `syndrome`/,text);
});

test('series together with one series as bars: the note says so',async()=>{
  const text=await noteOf({figure:'series',panelsBy:'syndrome',seriesMarks:{GI:'bar',ILI:'line'}});
  assert.match(text,/1 line and 1 series of bars, one per `syndrome`/,text);
});

test('panels: each panel counted by the mark it is drawn with',async()=>{
  const text=await noteOf({panelsBy:'syndrome',panelMarks:{GI:'line',ILI:'line'}});
  assert.match(text,/2 lines, one per `syndrome`/,text);
  assert.doesNotMatch(text,/\bbars?\b/,text);
});
