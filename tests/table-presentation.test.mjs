import test from 'node:test';
import assert from 'node:assert/strict';
import {presentValue,validatePresentation,headingMarks,noteNumbers,tableNotesHtml,pairedColumns,pairedValue,suppressedMark} from '../build/table-presentation.js';

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);

/** A TABLE PRESENTED TO A STANDARD (Table 0.15.0, 2026-11-27): one precision a column, thousands separators never on a
 *  year, an absent value a dash unless the table says otherwise, numbers marked to be right-aligned. */
test('values are written to the presentation',()=>{
  assert.deepEqual(presentValue(1234.5,'cases',{decimals:1},esc),{html:'1,234.5',number:true,absent:false});
  // PR 10's review: "As recorded" keeps the value. Text is shown as written; a number keeps its precision.
  assert.equal(presentValue('1234','cases',{},esc).html,'1234','text is shown as written');
  assert.equal(presentValue('00123','code',{},esc).html,'00123');
  assert.equal(presentValue('12345678901234567890','id',{},esc).html,'12345678901234567890');
  assert.equal(presentValue(7e-8,'rate',{},esc).html,'7e-8');
  assert.equal(presentValue(0.123456789,'rate',{},esc).html,'0.123456789');
  assert.equal(presentValue(1234567.891,'cases',{},esc).html,'1,234,567.891');
  assert.equal(presentValue(2026,'year',{},esc).html,'2026','a year has no separator');
  assert.equal(presentValue(1234,'cases',{separators:false},esc).html,'1234');
  assert.equal(presentValue(3,'cases',{decimals:2},esc).html,'3.00');
  assert.equal(presentValue('A12','id',{},esc).number,false);
  assert.equal(presentValue('42','id',{},esc).number,true,'text reading as a number is aligned as one');
  assert.equal(presentValue(1234,'id',{},esc,{measure:false}).html,'1234','an identifier keeps its digits');
});
test('an absent value is a dash read as "no value" unless the table says otherwise',()=>{
  assert.match(presentValue(null,'x',undefined,esc).html,/aria-label="no value">—/);
  assert.equal(presentValue(null,'x',{absent:'unknown'},esc).html,'unknown');
  assert.equal(presentValue('','x',{absent:'blank'},esc).html,'');
});
test('a saved presentation with an unknown or out-of-range setting is refused',()=>{
  assert.throws(()=>validatePresentation({colour:'red'}),/no setting "colour"/);
  assert.throws(()=>validatePresentation({decimals:9}),/0 to 6/);
  assert.throws(()=>validatePresentation({absent:'NA'}),/unknown, a dash, or blank/);
  validatePresentation({caption:'Deaths by house',decimals:1,separators:false,absent:'unknown',shade:true});
});

/** THE STANDARD'S OPEN ITEMS (2026-11-28): decimal places per column, footnote markers, a small-cell threshold, units in
 *  headings, and a count with its percentage. */
test('a column\'s decimal places win over the table\'s',()=>{
  const p={decimals:1,columns:{rate:{decimals:3}}};
  assert.equal(presentValue(2.5,'rate',p,esc).html,'2.500');
  assert.equal(presentValue(2.5,'cases',p,esc).html,'2.5');
});
test('small counts are hidden in the columns named, zero is shown, and the mark says why',()=>{
  const p={suppress:{below:10,columns:['cases'],reason:'reliability'}};
  assert.equal(suppressedMark(9,'cases',p),'[u]');
  assert.equal(suppressedMark(0,'cases',p),undefined,'zero is shown');
  assert.equal(suppressedMark(10,'cases',p),undefined);
  assert.equal(suppressedMark(3,'deaths',p),undefined,'only the columns named');
  assert.match(presentValue(3,'cases',p,esc).html,/\[u\]/);
  assert.match(tableNotesHtml(p,['cases'],esc),/\[u\] In cases, a count from 1 to 9 is not shown: too few to be reliable\./);
});
test('a heading carries its unit once and its note\'s number; notes are numbered in the table\'s order',()=>{
  const p={columns:{b:{note:'Second.'},a:{note:'First.',unit:'km'}}};
  const numbers=noteNumbers(p,['a','b']);
  assert.equal(headingMarks('a',p,esc,numbers),' (km) <span class="table-note-mark">[note 1]</span>');
  assert.equal(headingMarks('b',p,esc,numbers,'people'),' (people) <span class="table-note-mark">[note 2]</span>','the declared unit where none is set');
  assert.match(tableNotesHtml(p,['a','b'],esc),/\[note 1\] First\.<\/p><p class="table-notes">\[note 2\] Second\./);
});
test('a count and its percentage share a cell only where both columns are shown',()=>{
  const p={pairs:[{count:'n',percent:'pct'}],columns:{pct:{decimals:1}}};
  assert.deepEqual(pairedColumns(['n','pct','x'],p).shown,['n','x']);
  assert.deepEqual(pairedColumns(['n','x'],p).shown,['n','x'],'no percentage column, nothing folded');
  assert.equal(pairedValue(120,34.48,'n','pct',p,esc).html,'120 (34.5)');
  assert.equal(pairedValue(120,null,'n','pct',p,esc).html,'120');
});
test('the new settings are checked as a workflow opens',()=>{
  assert.doesNotThrow(()=>validatePresentation({columns:{rate:{decimals:2,unit:'per 1,000',note:'x'}},suppress:{below:10,columns:['n'],reason:'confidentiality'},pairs:[{count:'n',percent:'p'}]}));
  assert.throws(()=>validatePresentation({columns:{rate:{colour:'red'}}}),/no setting "colour"/);
  assert.throws(()=>validatePresentation({suppress:{below:1,columns:[],reason:'confidentiality'}}),/2 to 1,000/);
  assert.throws(()=>validatePresentation({suppress:{below:10,columns:[],reason:'privacy'}}),/confidentiality or reliability/);
  assert.throws(()=>validatePresentation({pairs:[{count:'n'}]}),/naming both/);
});

/** RESULTS' OWN TABLE PAIRS AND NUMBERS ITS HEADINGS TOO (2026-11-28): a table of districts by measure is a cross-tab,
 *  and the pairing first reached only the wide layout and the write-up. */
test('Results\' cross-tab shows a count and its percentage in one cell, and the note\'s number in the heading',async()=>{
  const {dataTableMarkup}=await import('../build/data-table-ui.js');
  const T={kind:'data-table',keys:['district','measure'],valueField:'value',rowCount:8,missingValueCount:0,
    rows:['North','South','East','West'].flatMap((d,i)=>[{key:{district:d,measure:'cases'},value:[120,4,500,376][i]},{key:{district:d,measure:'percent'},value:[34.48,1.2,20.8,15.7][i]}])};
  const html=dataTableMarkup(T,esc,{present:{pairs:[{count:'cases',percent:'percent'}],columns:{percent:{decimals:1},cases:{note:'All ages.'}}}});
  assert.match(html,/<th scope="col">cases \(percent\) <span class="table-note-mark">\[note 1\]<\/span><\/th>/);
  assert.doesNotMatch(html,/<th scope="col">percent/);
  assert.match(html,/120 \(34\.5\)/);
});

/** THE REVIEW OF #8, 2026-11-28: three ways a hidden count, or a note, came out wrong. */
const DISTRICTS={kind:'data-table',keys:['district','measure'],valueField:'value',rowCount:12,missingValueCount:0,
  rows:['North','South','East','West'].flatMap((d,i)=>[{key:{district:d,measure:'Cases'},value:[4,13,20,9][i]},
    {key:{district:d,measure:'Percent'},value:[8.7,28.3,43.5,19.6][i]},{key:{district:d,measure:'Rate'},value:[1.2,3.4,5.6,7.8][i]}])};
test('a count hidden in the table stays hidden when Results is searched',async()=>{
  const {dataTableMarkup}=await import('../build/data-table-ui.js');
  const present={suppress:{below:5,columns:['Cases'],reason:'confidentiality'}};
  assert.match(dataTableMarkup(DISTRICTS,esc,{present}),/\[c\]/);
  const searched=dataTableMarkup(DISTRICTS,esc,{present,query:'North'});
  assert.match(searched,/\[c\]/,'the searched North row hides its 4');
  assert.doesNotMatch(searched,/>4</);
});
/** THE SAME MEASURE WHICHEVER WAY THE KEYS ARE ORDERED (review of #8): keyed Measure, District with a reading of District
 *  by Measure, Configure offered Cases while Results drew the districts across, and North's 4 was shown under a rule for
 *  Cases. Configure's columns, the drawn table and a search now agree. */
test('a count hidden under its measure stays hidden when the table\'s keys are the other way round',async()=>{
  const {dataTableMarkup,drawnColumns}=await import('../build/data-table-ui.js');
  const T={...DISTRICTS,keys:['measure','district'],shownWide:{measureKey:'measure',subjectKeys:['district']}};
  const present={suppress:{below:5,columns:['Cases'],reason:'confidentiality'}};
  assert.deepEqual(drawnColumns(T).columns.map(c=>c.name),['district','Cases','Percent','Rate'],'the measures are the columns offered');
  const drawn=dataTableMarkup(T,esc,{present});
  assert.match(drawn,/<th scope="col">Cases/,'Results draws the measures across too');
  assert.match(drawn,/\[c\]/);
  assert.doesNotMatch(drawn,/>4</,'North\'s 4 is hidden unsearched');
  assert.doesNotMatch(dataTableMarkup(T,esc,{present,query:'North'}),/>4</,'and searched');
});
test('a table hiding a count shows no totals, which would give it away, and says why',async()=>{
  const {dataTableMarkup}=await import('../build/data-table-ui.js');
  const T={kind:'data-table',keys:['district','sex'],valueField:'cases',rowCount:8,missingValueCount:0,unit:'cases',
    rows:['North','South','East','West'].flatMap((d,i)=>[{key:{district:d,sex:'F'},value:[4,13,20,9][i]},{key:{district:d,sex:'M'},value:[13,6,8,11][i]}])};
  const shown=dataTableMarkup(T,esc,{assertTotals:true,present:{}});
  assert.match(shown,/Total/,'totals as before where nothing is hidden');
  const hidden=dataTableMarkup(T,esc,{assertTotals:true,present:{suppress:{below:5,columns:['F'],reason:'confidentiality'}}});
  assert.match(hidden,/\[c\]/);
  assert.doesNotMatch(hidden,/<th scope="col">Total<\/th>|crosstab-total/,'no row, column or grand total');
  assert.match(hidden,/Totals are not shown: with them, a count hidden as small could be worked out\./);
});
test('a heading\'s note number and the note below it are the same note, a folded percentage\'s included',async()=>{
  const {dataTableMarkup}=await import('../build/data-table-ui.js');
  const present={pairs:[{count:'Cases',percent:'Percent'}],columns:{Percent:{note:'Of all cases.'},Rate:{note:'Per 1,000.'}}};
  const html=dataTableMarkup(DISTRICTS,esc,{present});
  const notes=tableNotesHtml(present,['district','Cases','Percent','Rate'],esc);
  const markOf=name=>new RegExp(`>${name}[^<]*(?:<span class="table-note-mark">\\[note (\\d)\\]</span>)`).exec(html)?.[1];
  const percentNote=/\[note (\d)\] Of all cases\./.exec(notes)?.[1],rateNote=/\[note (\d)\] Per 1,000\./.exec(notes)?.[1];
  assert.equal(markOf('Rate'),rateNote,'Rate\'s heading names Rate\'s note');
  assert.match(html,new RegExp(`Cases \\(Percent\\) <span class="table-note-mark">\\[note ${percentNote}\\]</span>`),'the folded Percent note is on the paired heading');
});
test('a hidden count hides its percentage too, wherever a pair is drawn',async()=>{
  const {dataTableMarkup}=await import('../build/data-table-ui.js');
  const present={pairs:[{count:'Cases',percent:'Percent'}],suppress:{below:5,columns:['Cases'],reason:'confidentiality'}};
  assert.equal(pairedValue(4,8.7,'Cases','Percent',present,esc).html.includes('8.7'),false);
  assert.doesNotMatch(dataTableMarkup(DISTRICTS,esc,{present}),/8\.7/,'North\'s 8.7% would give its 4 away');
});
/** ROUNDED PARTS AND THEIR TOTAL (2026-11-28): shares rounded on their own can add to 99.9 or 100.1; the table says so. */
test('rounded parts that do not add to the total shown are said so, and only then',async()=>{
  const {dataTableMarkup}=await import('../build/data-table-ui.js');
  const T={kind:'data-table',keys:['district','sex'],valueField:'share',rowCount:6,missingValueCount:0,unit:'percent',
    rows:['North','South','East'].flatMap((d,i)=>[{key:{district:d,sex:'F'},value:[33.33,40.04,20.06][i]},{key:{district:d,sex:'M'},value:[33.33,6.64,0.02][i]}])};
  const rounded=dataTableMarkup(T,esc,{assertTotals:true,present:{decimals:1}});
  assert.match(rounded,/Figures may not add up to the totals shown, because each is rounded on its own\./);
  assert.doesNotMatch(dataTableMarkup(T,esc,{assertTotals:true,present:{}}),/may not add up/,'unrounded, nothing to say');
  assert.doesNotMatch(dataTableMarkup(T,esc,{assertTotals:true,present:{decimals:2}}),/may not add up/,'to two places they add exactly');
});
/** SEARCHING DOES NOT HAND BACK A WITHHELD PERCENTAGE (review of #8): the table showed only [c] for North, but a search
 *  for North listed the long rows one by one, and Percent's 8.7 stood alone beside the hidden Cases. */
test('a searched row withholds the percentage paired with a hidden count',async()=>{
  const {dataTableMarkup}=await import('../build/data-table-ui.js');
  const present={pairs:[{count:'Cases',percent:'Percent'}],suppress:{below:5,columns:['Cases'],reason:'confidentiality'}};
  const searched=dataTableMarkup(DISTRICTS,esc,{present,query:'North'});
  assert.doesNotMatch(searched,/8\.7/,'North\'s 8.7% gives its 4 away');
  assert.match(searched,/1\.2/,'the unpaired rate is still shown');
  assert.match(dataTableMarkup(DISTRICTS,esc,{present,query:'South'}),/28\.3/,'a shown count keeps its percentage');
});
/** THE NOTE ROUNDS AS THE CELLS DO (review of #9): to one place, 0.05 and 0.15 are written 0.1 and 0.2 and their total
 *  0.2, which do not add up; the check rounded 0.15 its own way, to 0.1, found 0.1 + 0.1 = 0.2, and said nothing. */
test('the rounding note rounds a tie the way the cells are written',async()=>{
  const {roundingShows}=await import('../build/table-presentation.js');
  const present={decimals:1};
  assert.equal(presentValue(0.15,'share',present,esc).html,'0.2','the cell is written 0.2');
  assert.equal(roundingShows([{column:'share',value:0.05},{column:'share',value:0.15}],0.2,present),true,'0.1 + 0.2 is not 0.2');
});

/** A STATISTIC IS WRITTEN AS THAT STATISTIC IS WRITTEN (the practitioner, 2026-12-16, reading the Ebola example's
 *  regression table: *"Note p value here is not uniformly presented. One is exponential the other decimal."*). Two p
 *  values in one column came out as 7.991234062602128e-11 and 0.75094894878654, because JavaScript writes a number
 *  below 1e-7 in powers of ten and everything above it in full, and the table's rule is that a number keeps its
 *  precision. Decimal places cannot fix it: three places would make the first 0.000. */
test('a p value is written to three significant figures, and in powers of ten below 0.001',()=>{
  const p=(v)=>presentValue(v,'p',{},esc,{statistic:'p'}).html;
  assert.equal(p(0.75094894878654),'0.751');
  assert.equal(p(0.0032412),'0.00324');
  assert.equal(p(0.587),'0.587');
  assert.equal(p(7.991234062602128e-11),'7.99 × 10⁻¹¹');
  assert.equal(p(3.0e-10),'3.00 × 10⁻¹⁰');
  assert.equal(p(0.0009),'9.00 × 10⁻⁴','below a thousandth, however near it');
  assert.equal(p(1),'1.00','a p value of exactly 1');
  assert.equal(p(0),'0','a p value of exactly 0 is not a power of ten');
  // THE PRACTITIONER'S OWN CHOICE STILL WINS: decimal places chosen for the column are what the column gets.
  assert.equal(presentValue(0.75094894878654,'p',{decimals:2},esc,{statistic:'p'}).html,'0.75');
});

test('an estimate and its limits are written to four significant figures',()=>{
  const e=(v)=>presentValue(v,'difference',{},esc,{statistic:'estimate'}).html;
  assert.equal(e(1.0588617941882924),'1.059');
  assert.equal(e(1.1047613450458726),'1.105');
  assert.equal(e(-1.1768030772217144),'-1.177');
  assert.equal(e(0.49829205689234),'0.4983');
  assert.equal(e(66.21739130434783),'66.22');
  assert.equal(e(1235),'1,235','a whole number of four figures keeps them, with the table\u2019s separators');
  assert.equal(e(21803),'21,803','more than four figures before the point keeps them all, with separators');
  assert.equal(presentValue(1.0588617941882924,'difference',{decimals:2},esc,{statistic:'estimate'}).html,'1.06');
});
