import test from 'node:test';
import assert from 'node:assert/strict';
const {publicationMarkup,publicationParts,roleKey,layoutKey,readLayout,FORMATS,ROLES,promptFor,ATTACH_OVER}=await import('../build/publication.js');
const {inWriteUp,LEFT_OUT}=await import('../build/notes.js');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// Experiment 202's simulation on Hagelloch found each of these; the render handles them.
const notes=[
  {kind:'derived',id:'d1',section:'Methods',fn:'source',text:'Hagelloch line list: 188 cases.',nodeId:'src'},
  {kind:'machined',id:'m1',section:'Methods',fn:'method',text:'Cases were counted by day.',nodeId:'a'},
  {kind:'machined',id:'m2',section:'Methods',fn:'method',text:'Cases were counted by day.',nodeId:'b'},
  {kind:'machined',id:'m3',section:'Methods',fn:'method',text:'The score is\n\n$$\\lambda=c\\log(c/e)$$',nodeId:'c'},
  {kind:'machined',id:'map:description',section:'Results',text:'**Cluster map.** 3 layers.',nodeId:'map'},
  {kind:'machined',id:'t:description',section:'Results',text:'**Cases by class.** 4 rows.',nodeId:'t'},
  {kind:'machined',id:'map:basemap',section:'Results',fn:'limitation',text:'The ground is OpenStreetMap.',nodeId:'map'},
];
const from={a:'Curve',b:'Cluster',c:'Cluster',src:'Curve',map:'Cluster',t:'Curve'};
const html=publicationMarkup({title:'Measles in Hagelloch, 1861',authors:['A. Author'],date:'14 November 2026',notes,
  sourceOf:n=>from[n.nodeId],
  figureOf:n=>n.nodeId==='src'?'<figure class="notes-figure" data-figure="table"><table><tr><td>188 rows</td></tr></table></figure>'
    :n.nodeId==='map'&&n.id.endsWith('description')?'<figure class="notes-figure" data-figure="map"><svg></svg></figure>'
    :n.nodeId==='t'?'<figure class="notes-figure" data-figure="table"><table><tr><td>x</td></tr></table></figure>':undefined,
  references:[{kind:'method',text:'Kulldorff M. 2005.',citedBy:['Cluster']},{kind:'method',text:'No source read.',uncited:true,citedBy:[]}]},esc);

test('the same note from two workflows is printed once',()=>{
  assert.equal(html.split('Cases were counted by day.').length-1,1);
});
test('a source table stays out of the body and is named under Data availability',()=>{
  assert.ok(!html.includes('188 rows'));
  assert.match(html,/Data availability[\s\S]*Hagelloch line list: 188 cases\./);
});
test('a figure is numbered and its note is its caption; a table is numbered apart',()=>{
  assert.match(html,/<figure class="pub-figure pub-w-full pub-p-line" data-pub-note="map:description"><figure class="notes-figure" data-figure="map"><svg><\/svg><\/figure><figcaption class="pub-caption"><strong>Figure 1\.<\/strong> <strong>Cluster map\.<\/strong> 3 layers\./);
  assert.match(html,/<strong>Table 1\.<\/strong> <strong>Cases by class\.<\/strong>/);
});
test('a display formula goes to the Appendix, its pointer left in its place',()=>{
  assert.match(html,/\(Equation A1, in the Appendix\.\)/);
  assert.match(html,/Appendix: equations[\s\S]*Equation A1\.<\/strong> Cluster/);
});
test('limitations are gathered under Discussion',()=>{
  assert.match(html,/4\. Discussion[\s\S]*<h3>Limitations<\/h3>[\s\S]*The ground is OpenStreetMap\./);
  assert.ok(html.indexOf('The ground is OpenStreetMap.')>html.indexOf('4. Discussion'));
});
test('the parts the person writes are prompts, and none is drafted',()=>{
  for(const part of ['Background','Introduction','Discussion','Conclusions'])assert.match(html,new RegExp(`pub-prompt-label">${part} `));
});
test('references are numbered, and a method with no work read is not listed',()=>{
  assert.match(html,/<ol class="pub-references"><li>Kulldorff M\. 2005\.<\/li><\/ol>/);
  assert.ok(!html.includes('No source read.'));
});
test('nothing of the Notes tab comes through',()=>{
  assert.ok(!/notes-kind|data-note|\+ note|words ·/.test(html));
});
test('a figure can be left out of the write-up',()=>{
  assert.equal(inWriteUp({section:LEFT_OUT}),false);
  assert.equal(inWriteUp({section:'Results'}),true);
  assert.equal(inWriteUp({}),true);
});

test('Hagelloch cites its own source: a source note and Pfeilsticker in References',async()=>{
  const {hagellochExample}=await import('../build/hagelloch-example.js');
  const {derivedNotes}=await import('../build/notes-derived.js');
  const {referenceList}=await import('../build/references.js');
  const derived=derivedNotes(hagellochExample().nodes,'hagelloch');
  assert.ok(derived.some(n=>n.fn==='source'&&/188 cases/.test(n.text)));
  const refs=referenceList([{workflowName:'Hagelloch',machined:[],derived}],[]);
  assert.ok(refs.some(r=>/^Pfeilsticker A\. .*1863\.$/.test(r.text)));
});

test('a map in the publication drops its own title, which its caption carries, and the band it stood in',async()=>{
  const {standaloneMapSvg}=await import('../build/map-communication.js');
  const {withoutHeading}=await import('../build/publication.js');
  const spec={title:'The cluster, Hagelloch',subtitle:'Cases and the most likely cluster',sourceNote:'Source: Pfeilsticker 1863',items:[],legend:false};
  const figure=`<figure class="notes-figure" data-figure="map">${standaloneMapSvg('<rect width="850" height="295"/>','0 0 850 295',spec)}</figure>`;
  assert.match(figure,/The cluster, Hagelloch<\/text>/);
  const cropped=withoutHeading(figure);
  assert.doesNotMatch(cropped,/The cluster, Hagelloch<\/text>|Cases and the most likely cluster<\/text>/);
  assert.match(cropped,/Source: Pfeilsticker 1863/);
  const [,top]=/viewBox="0 (\d+) 850 \d+"/.exec(cropped);
  assert.ok(Number(top)>0);
});


// FORMATS AS MAPPINGS ONTO ROLES (experiment 202, 2026-11-15), declared in widgets/report-formats.json.
const base={title:'Measles in Hagelloch, 1861',authors:[],date:'15 November 2026',
  notes:[...notes,{kind:'authored',id:'i1',section:'Introduction',text:'Measles came to the village in October.'},
    {kind:'authored',id:'d2',section:'Discussion',text:'The school drove the spread.'}],
  sourceOf:n=>from[n.nodeId],
  figureOf:n=>n.nodeId==='map'&&n.id.endsWith('description')?'<figure class="notes-figure" data-figure="map"><svg></svg></figure>':undefined,
  references:[{kind:'method',text:'Kulldorff M. 2005.',citedBy:['Cluster']}]};
const h2s=html=>[...html.matchAll(/<h2(?: class="pub-unwritten")?>([^<]*)<\/h2>/g)].map(m=>m[1]);
test('every format maps only roles that are declared, and names the reports it follows',()=>{
  assert.ok(FORMATS.length>=4);
  for(const f of FORMATS){
    assert.ok(f.follows&&f.kicker&&f.label,f.id);
    for(const r of [...f.masthead.map(m=>m.role),...f.sections.flatMap(x=>x.roles)])assert.ok(r in ROLES,`${f.id}: ${r}`);
  }
});
test('each format lays out the same notes under its own headings, in its own order',()=>{
  const who=publicationMarkup({...base,kind:'sitrep-who'},esc),ecdc=publicationMarkup({...base,kind:'surveillance-ecdc'},esc);
  assert.deepEqual(h2s(who),['Highlights','Situation in numbers','Background','Epidemiological update','Risk assessment',
    'Preparedness and response','Recommendations','Data notes','Resources and references']);
  assert.deepEqual(h2s(ecdc),['Key facts','Introduction','Methods','Epidemiology','Discussion','Public health implications','References','Annex: equations']);
  for(const html of [who,ecdc]){
    assert.equal(html.split('Cases were counted by day.').length-1,1,'a note once');
    assert.match(html,/Figure 1\./);
  }
  // Background before the situation, as every source puts it; methods in a sit rep are its data notes, at the end.
  assert.ok(who.indexOf('Measles came to the village')<who.indexOf('Figure 1.'));
  assert.ok(who.indexOf('Cases were counted by day.')>who.indexOf('Figure 1.'));
  assert.match(who,/Laid out as Situation report, WHO style, after WHO situation reports/);
});
test('what is written is kept by role and appears under each format\'s heading for it',()=>{
  const written={[roleKey('highlights')]:'Three new cases this week.',[roleKey('keyFigures')]:'- 188 cases'};
  const who=publicationMarkup({...base,kind:'sitrep-who',written},esc),ocha=publicationMarkup({...base,kind:'sitrep-ocha',written},esc),
    ecdc=publicationMarkup({...base,kind:'surveillance-ecdc',written},esc);
  for(const html of [who,ocha,ecdc])assert.match(html,/Three new cases this week\./);
  assert.match(ecdc,/<h2>Key facts<\/h2><div class="pub-written" data-pub-part="role:highlights">/);
  assert.match(who,/<h2>Situation in numbers<\/h2><div class="pub-keyfigures">/);
  // The surveillance report has no key figures: named, not lost.
  assert.match(ecdc,/Not in this format, kept for the others: Key figures\./);
  assert.doesNotMatch(who,/pub-leftover/);
});
test('a role unwritten shows the format\'s own prompt for it',()=>{
  const ocha=publicationMarkup({...base,kind:'sitrep-ocha'},esc);
  assert.match(ocha,/Highlights <span>· two to five bullets<\/span>/);
  assert.deepEqual([...promptFor('role:highlights','surveillance-ecdc')],['Key facts','three to five bullets','What a reader must know, each one sentence with its number.']);
  assert.equal(promptFor('title')[0],'Title','the publication keeps its own parts');
});
test('a figure\'s width and place are kept per format, by its note',()=>{
  const written={[layoutKey('sitrep-who','map:description')]:'half|right'};
  assert.match(publicationMarkup({...base,kind:'sitrep-who',written},esc),/class="pub-figure pub-w-half pub-p-right"/);
  assert.match(publicationMarkup({...base,kind:'sitrep-ocha',written},esc),/class="pub-figure pub-w-full pub-p-line"/);
  assert.deepEqual(readLayout('third|beside'),{width:'third',place:'beside'});
  assert.deepEqual(readLayout('wide|everywhere'),{width:'full',place:'line'});
});
test('the layout controls are offered only where the layout can be kept',()=>{
  assert.match(publicationMarkup({...base,kind:'sitrep-who',writable:true},esc),/data-pub-layout="map:description"/);
  assert.doesNotMatch(publicationMarkup({...base,kind:'sitrep-who'},esc),/data-pub-layout/);
});
test('a figure set side by side draws the next figure beside it, numbered in the order drawn',()=>{
  const two=[...notes,{kind:'authored',id:'a1',section:'Results',text:'Between the two figures.'},
    {kind:'machined',id:'chart:description',section:'Results',text:'**A chart.** 3 bars.',nodeId:'chart'}];
  const figureOf=n=>n.nodeId==='map'&&n.id.endsWith('description')?'<figure class="notes-figure" data-figure="map"><svg></svg></figure>'
    :n.nodeId==='chart'?'<figure class="notes-figure" data-figure="chart"><svg></svg></figure>':undefined;
  const html=publicationMarkup({...base,notes:two,figureOf,kind:'sitrep-who',written:{[layoutKey('sitrep-who','map:description')]:'half|beside'}},esc);
  assert.match(html,/<div class="pub-row"><figure class="pub-figure pub-w-half pub-p-beside" data-pub-note="map:description">[\s\S]*?Figure 1\.[\s\S]*?data-pub-note="chart:description">[\s\S]*?Figure 2\.[\s\S]*?<\/div>/);
  assert.ok(html.indexOf('Figure 2.')<html.indexOf('Between the two figures.'));
});
test('a figure left out of one format is gone from it, kept in the others, and can be brought back where it is kept',()=>{
  const written={[layoutKey('sitrep-who','map:description')]:'full|out'};
  assert.doesNotMatch(publicationMarkup({...base,kind:'sitrep-who',written},esc),/data-figure="map"|pub-left-out/);
  assert.match(publicationMarkup({...base,kind:'sitrep-who',written,writable:true},esc),/class="pub-left-out" data-pub-note="map:description"/);
  assert.match(publicationMarkup({...base,written},esc),/data-figure="map"/,'the publication keeps it');
});
test('a full report opens on its Summary box of three questions, each answered by the person',()=>{
  const written={[roleKey('addedHere')]:'Visits doubled on 7 June.'};
  const html=publicationMarkup({...base,kind:'mmwr-report',written},esc);
  assert.deepEqual(h2s(html).slice(0,3),['Summary','Abstract','Introduction']);
  assert.match(html,/<h2>Summary<\/h2><div class="pub-keyfigures"><div class="pub-prompt pub-qa" data-pub-part="role:alreadyKnown"><p class="pub-prompt-label">What is already known about this topic\?/);
  assert.match(html,/<p class="pub-question">What is added by this report\?<\/p><p>Visits doubled on 7 June\.<\/p>/);
  // NOT TAKEN FOR THE SERIES IT FOLLOWS (the practitioner, 2026-11-19): no heading, kicker or label names it.
  assert.match(html,/<p class="pub-kicker">Report<\/p>/);
  for(const f of FORMATS)for(const text of [f.label,f.kicker,...f.sections.map(x=>x.heading)])assert.doesNotMatch(text,/MMWR|Morbidity and Mortality/,f.id);
});
// THE TARGET OUTPUTS AUDIT, 2026-11-19 (experiment 202): what a draft attaches rather than prints, and what it does not print.
const long={kind:'machined',id:'list:description',section:'Results',text:'**Line list.** 162 rows.',nodeId:'list'};
const fetched={kind:'machined',id:'raw:description',section:'Results',text:'**Daily counts.** 3,653 rows.',nodeId:'raw'};
const quality=[{kind:'machined',id:'src:meaning',section:'Methods',fn:'limitation',text:'Line list: 8 of 8 kept columns have no stated meaning.',nodeId:'src'},
  {kind:'machined',id:'src2:meaning',section:'Methods',fn:'limitation',text:'Line list: 8 of 8 kept columns have no stated meaning.',nodeId:'src2'}];
const tableFigure='<figure class="notes-figure" data-figure="table"><table><tr><td>row</td></tr></table></figure>';
const attaching={...base,notes:[...base.notes,long,fetched,...quality],
  figureOf:n=>n.nodeId==='list'||n.nodeId==='raw'?tableFigure:base.figureOf(n),
  tableOf:n=>n.nodeId==='list'?{rows:162,csv:()=>'id\r\n1\r\n'}:n.nodeId==='raw'?{rows:3653,csv:()=>'never',fetchedFrom:'zenodo.org'}:undefined};
test('a table too long to print is attached as CSV in every format, and one fetched from elsewhere is named, never attached',()=>{
  assert.equal(ATTACH_OVER,50);
  for(const kind of ['publication','sitrep-who','surveillance-ecdc']){
    const {html,attachments}=publicationParts({...attaching,kind},esc);
    assert.doesNotMatch(html,/<td>row<\/td>/,kind);
    assert.match(html,/<strong>Table S1\.<\/strong> Line list, 162 rows: attached as S1-line-list\.csv\./,kind);
    assert.match(html,/<strong>Table S2\.<\/strong> Daily counts, 3,653 rows: not attached\. Its rows were fetched from zenodo\.org/,kind);
    assert.deepEqual(attachments.map(a=>[a.file,!!a.csv,a.fetchedFrom]),[['S1-line-list.csv',true,undefined],['S2-daily-counts.csv',false,'zenodo.org']]);
  }
});
test('a sit rep and a full report send their equations to an annex file; the publication and the ECDC report keep theirs printed',()=>{
  const who=publicationParts({...attaching,kind:'sitrep-who'},esc),report=publicationParts({...attaching,kind:'mmwr-report'},esc);
  for(const part of [who,report]){
    assert.doesNotMatch(part.html,/Annex: equations|prose-display/);
    assert.match(part.html,/\(Equation A1, in the annex file\.\)/);
    assert.match(part.html,/In the annex file, annex\.html, with this draft’s attached files: equation A1 and tables S1 to S2\./);
    assert.match(part.annex,/<h2>Equations<\/h2>[\s\S]*data-tex=/);
    assert.match(part.annex,/Table S2\.<\/strong> Daily counts, 3,653 rows: not attached; fetched from zenodo\.org/);
  }
  assert.equal(publicationParts({...attaching,kind:'surveillance-ecdc'},esc).annex,undefined);
  assert.match(publicationMarkup({...attaching,kind:'surveillance-ecdc'},esc),/\(Equation A1, in the Annex\.\)[\s\S]*Annex: equations/);
  assert.match(publicationMarkup(attaching,esc),/\(Equation A1, in the Appendix\.\)[\s\S]*Appendix: equations/);
});
test('data quality findings are stated once under the methods, not as the study\'s limitations',()=>{
  for(const kind of ['publication','sitrep-who','mmwr-report']){
    const html=publicationMarkup({...attaching,kind},esc);
    assert.equal(html.split('8 of 8 kept columns have no stated meaning').length-1,1,kind);
    assert.match(html,/<strong>Data quality\.<\/strong> Line list: 8 of 8/,kind);
  }
  const pub=publicationMarkup(attaching,esc);
  assert.ok(pub.indexOf('Data quality.')<pub.indexOf('3. Results'),'under Methods');
  assert.doesNotMatch(pub.slice(pub.indexOf('<h3>Limitations</h3>')),/Data quality\./);
});
test('a heading over a part that holds only prompts is marked, so it does not print; the date says it is the draft\'s',()=>{
  const pub=publicationMarkup(base,esc),who=publicationMarkup({...base,kind:'sitrep-who'},esc);
  assert.match(pub,/<h2 class="pub-unwritten">Abstract<\/h2>/);
  assert.match(pub,/<h2>1\. Introduction<\/h2>/,'written, so printed');
  assert.match(who,/<h2 class="pub-unwritten">Highlights<\/h2>/);
  assert.match(who,/<h2 class="pub-unwritten">Situation in numbers<\/h2><div class="pub-keyfigures pub-unwritten">/);
  for(const html of [pub,who])assert.match(html,/<p class="pub-date">Drafted 15 November 2026<\/p>/);
});
test('a format that prints its data notes names its sources there, not a second time under references',()=>{
  const who=publicationMarkup({...base,kind:'sitrep-who'},esc);
  assert.equal(who.split('Hagelloch line list: 188 cases.').length-1,1);
});

// A KEPT PASSAGE IS NUMBERED TO ITS WORK (Copilot's review of PR #20): a quoted note citing a work carries the work's
// number from References, as an authored note does.
test('a quoted note citing a work carries its number from References',()=>{
  const work={citation:{type:'article',authors:[{family:'Author',given:'Ann'}],title:'A made-up review',doi:'10.9999/made-up'},published:'2024'};
  const quoted={kind:'quoted',id:'q1',section:'Introduction',quote:'trained 400 residents',works:[work]};
  const out=publicationMarkup({title:'T',authors:['A'],date:'4 December 2026',notes:[quoted],sourceOf:()=>undefined,figureOf:()=>undefined,
    references:[{kind:'work',text:'Author A. A made-up review. 2024.',workKey:'doi:10.9999/made-up',citedBy:['Notes']}]},esc);
  assert.match(out,/trained 400 residents[\s\S]*?\[1\]/);
});

// A GALLERY (experiment 244, 2026-12-06): the project's charts and maps only, each numbered, captioned by its note and
// naming the workflow it came from. No headings, no prompts, no tables.
const galleryNotes=[...notes,{kind:'machined',id:'chart:description',section:'Results',text:'**Cases by day.** 40 bars.',nodeId:'chart'},
  {kind:'machined',id:'chart2:description',section:'Results',text:'**Cases by day.** 40 bars.',nodeId:'chart2'}];
const galleryFrom={...from,chart:'Curve',chart2:'Cluster'};
const gallery=(extra={})=>publicationMarkup({title:'Measles in Hagelloch, 1861',authors:['A. Author'],date:'6 December 2026',
  notes:galleryNotes,sourceOf:n=>galleryFrom[n.nodeId],
  figureOf:n=>n.nodeId==='src'||n.nodeId==='t'?'<figure class="notes-figure" data-figure="table"><table><tr><td>188 rows</td></tr></table></figure>'
    :n.nodeId==='map'&&n.id.endsWith('description')?'<figure class="notes-figure" data-figure="map"><svg></svg></figure>'
    :n.nodeId.startsWith('chart')?'<figure class="notes-figure" data-figure="chart"><svg></svg></figure>':undefined,
  references:[],kind:'gallery',...extra},esc);
test('Draft as offers a gallery',async()=>{
  const {PRODUCT_KINDS,isProductKind}=await import('../build/publication.js');
  assert.ok(PRODUCT_KINDS.some(k=>k.kind==='gallery'&&k.label==='Gallery'));
  assert.ok(isProductKind('gallery'));
});
test('a gallery holds the charts and maps only, numbered, each captioned and naming its workflow',()=>{
  const html=gallery();
  assert.match(html,/<p class="pub-kicker">Gallery<\/p>/);
  assert.ok(!html.includes('188 rows'),'no table');
  assert.ok(!html.includes('Cases were counted by day.'),'no text note');
  assert.ok(!/pub-prompt|<h2/.test(html),'no headings and nothing to write but the title');
  assert.match(html,/<strong>Figure 1\.<\/strong> <strong>Cluster map\.<\/strong> 3 layers\.[\s\S]*?<p class="pub-from">Workflow: Cluster\.<\/p>/);
  // The same figure note from two workflows is shown once, naming both.
  assert.equal(html.split('Cases by day.').length-1,1);
  assert.match(html,/<strong>Figure 2\.<\/strong> <strong>Cases by day\.<\/strong> 40 bars\.[\s\S]*?Workflows: Curve; Cluster\./);
  assert.doesNotMatch(html,/Figure 3\./);
});
// EACH FIGURE'S NAME AND TYPE over it (the practitioner, 2026-12-06: "It lacks the name and type of chart").
test('a gallery names each figure and its type over it, where the caller says them',()=>{
  const named={chart:{name:'Simple Bar Chart',type:'Bars'},map:{name:'Cluster map',type:'Map'}};
  const html=gallery({figureNameOf:n=>named[n.nodeId]});
  assert.match(html,/<p class="pub-figure-name"><strong>Cluster map<\/strong> · Map<\/p><figure class="notes-figure" data-figure="map">/);
  assert.match(html,/<p class="pub-figure-name"><strong>Simple Bar Chart<\/strong> · Bars<\/p><figure class="notes-figure" data-figure="chart">/);
  assert.doesNotMatch(gallery(),/pub-figure-name/,'nothing said where nothing is known');
  assert.doesNotMatch(publicationMarkup({...base,figureNameOf:()=>({name:'X',type:'Bars'})},esc),/pub-figure-name/,'the gallery alone');
});
test('a gallery lays figures out at half width by default, set per figure for the gallery alone',()=>{
  assert.match(gallery(),/class="pub-figure pub-w-half pub-p-line" data-pub-note="map:description"/);
  const written={[layoutKey('gallery','map:description')]:'third|line',[layoutKey('gallery','chart:description')]:'full|out'};
  const html=gallery({written});
  assert.match(html,/class="pub-figure pub-w-third pub-p-line" data-pub-note="map:description"/);
  assert.doesNotMatch(html,/Cases by day/,'left out');
  assert.match(publicationMarkup({...base,kind:'sitrep-who',written},esc),/class="pub-figure pub-w-full pub-p-line"/,'not moved elsewhere');
});
test('a gallery offers a width and Include, ticked to start, not text running round a figure',()=>{
  const html=gallery({writable:true});
  assert.match(html,/data-pub-layout="map:description"/);
  // Picked, all to start (the practitioner, 2026-12-06): Include, kept as the place on its line or left out.
  assert.equal((html.match(/<input type="checkbox" data-pub-include checked> Include/g)??[]).length,2);
  assert.doesNotMatch(html,/data-pub-place|<option value="beside"|<option value="left"|<option value="right"/);
  const out=gallery({writable:true,written:{[layoutKey('gallery','map:description')]:'half|out'}});
  assert.match(out,/<input type="checkbox" data-pub-include> Include/);
  assert.match(out,/is left out of this product/);
});
test('a gallery of a project with no chart or map says so',()=>{
  const html=publicationMarkup({title:'T',authors:[],date:'6 December 2026',notes:notes.slice(0,3),sourceOf:()=>undefined,
    figureOf:()=>undefined,references:[],kind:'gallery'},esc);
  assert.match(html,/<p class="pub-empty">No chart or map in this project's notes yet\.<\/p>/);
});
test('a gallery names the workflow of every figure, the open one\'s included, without its run date',()=>{
  // sourceOf leaves the open workflow unnamed, as the Notes tab does; workflowOf names every one.
  const html=gallery({sourceOf:n=>n.nodeId==='map'?undefined:`${galleryFrom[n.nodeId]} · ran 2026-12-06`,workflowOf:n=>galleryFrom[n.nodeId]});
  assert.match(html,/Cluster map\.<\/strong> 3 layers\.[\s\S]*?<p class="pub-from">Workflow: Cluster\.<\/p>/);
  assert.doesNotMatch(html,/ran 2026/);
});
test('a workflow named as a question keeps its question mark, with no full stop after it',()=>{
  const html=gallery({workflowOf:n=>n.nodeId==='map'?'Where were the cases?':galleryFrom[n.nodeId]});
  assert.match(html,/<p class="pub-from">Workflow: Where were the cases\?<\/p>/);
});

// VISUAL INPUTS IN A GALLERY (experiment 244; the practitioner, 2026-12-06: "for gallery it would be non-tabular outputs,
// and certain visual inputs (georeferenced images, etc.)").
test('a gallery shows a picture somebody put in their note',()=>{
  const photo={kind:'authored',id:'p1',section:'Results',text:'**The pump today.** Broad Street, 2026.'};
  const html=gallery({notes:[...galleryNotes,photo],
    figureOf:n=>n.id==='p1'?'<figure class="notes-image" data-note-image="abc123"><img src="data:image/png;base64,AA" alt="A pump"><figcaption>The pump</figcaption></figure>'
      :n.nodeId==='map'&&n.id.endsWith('description')?'<figure class="notes-figure" data-figure="map"><svg></svg></figure>':undefined});
  assert.match(html,/data-pub-note="p1"[\s\S]*?data-note-image="abc123"[\s\S]*?<strong>Figure 2\.<\/strong> <strong>The pump today\.<\/strong>/);
});
const plate={id:'input:snow/plate',workflow:'What did Snow’s Map 2 show in 1855?',
  caption:'<strong>Snow’s Map 2, 1855.</strong> Placed on today’s map by 6 matched points.',
  figure:'<figure class="notes-figure" data-figure="image"><img src="data:image/jpeg;base64,AA" alt="Snow’s Map 2, 1855"></figure>'};
test('a gallery shows a georeferenced image an input placed, first, with its caption and workflow',()=>{
  const html=gallery({visualInputs:[plate]});
  assert.match(html,/<figure class="pub-figure pub-w-half pub-p-line" data-pub-note="input:snow\/plate"><figure class="notes-figure" data-figure="image"><img[^>]*><\/figure><figcaption class="pub-caption"><strong>Figure 1\.<\/strong> <strong>Snow’s Map 2, 1855\.<\/strong> Placed on today’s map by 6 matched points\.<p class="pub-from">Workflow: What did Snow’s Map 2 show in 1855\?<\/p>/);
  assert.match(html,/<strong>Figure 2\.<\/strong> <strong>Cluster map\.<\/strong>/);
  assert.match(gallery({visualInputs:[plate],written:{[layoutKey('gallery','input:snow/plate')]:'full|out'}}),/^(?![\s\S]*Snow’s Map 2)/);
});
test('the other kinds of document do not take the inputs a gallery shows',()=>{
  assert.doesNotMatch(publicationMarkup({...base,visualInputs:[plate]},esc),/Snow’s Map 2/);
  assert.doesNotMatch(publicationMarkup({...base,kind:'sitrep-who',visualInputs:[plate]},esc),/Snow’s Map 2/);
});
test('a placed map image is captioned with its label, its source, its size and how it was placed',async()=>{
  const {mapImageVisual}=await import('../build/publication.js');
  const node={id:'plate',type:'map_image_input',params:{label:'Snow’s Map 2, 1855',data:'data:image/jpeg;base64,AA',
    image:{width:4000,height:3000,bytes:9,sha256:'x'},bounds:[0,0,1,1],placement:'points',controlPoints:[{},{},{},{},{},{}],
    source:{title:'UCLA Department of Epidemiology scan',licence:'Public domain'}}};
  const v=mapImageVisual(node,'snow','Map 2',esc);
  assert.equal(v.id,'input:snow/plate');
  assert.equal(v.caption,'<strong>Snow’s Map 2, 1855.</strong> UCLA Department of Epidemiology scan. Public domain. 4,000 × 3,000 pixels, placed on today’s map by 6 matched points.');
  assert.match(v.figure,/^<figure class="notes-figure" data-figure="image"><img src="data:image\/jpeg;base64,AA" alt="Snow’s Map 2, 1855"><\/figure>$/);
  assert.equal(mapImageVisual({...node,params:{...node.params,data:undefined}},'snow','Map 2',esc),undefined,'an image not chosen yet is not shown');
  assert.match(mapImageVisual({...node,params:{...node.params,placement:'world-file'}},'snow','Map 2',esc).caption,/placed by its world file\.$/);
});
test('a plate whose licence is the vocabulary\'s "none-applies" or "unstated" shows no licence, as its map credit does',async()=>{
  const {mapImageVisual}=await import('../build/publication.js');
  for(const licence of ['none-applies','unstated']){
    const v=mapImageVisual({id:'plate',params:{label:'Map 2',data:'data:image/jpeg;base64,AA',image:{width:2,height:1},
      placement:'world-file',source:{title:'John Snow, Map 2, 1855',licence}}},'snow','Map 2',esc);
    assert.equal(v.caption,'<strong>Map 2.</strong> John Snow, Map 2, 1855. 2 × 1 pixels, placed by its world file.');
  }
});
test('the same picture held by two workflows is shown once, naming both',async()=>{
  const {mapImageVisual}=await import('../build/publication.js');
  const node={id:'plate',params:{label:'Map 2',data:'data:image/jpeg;base64,AA',image:{width:2,height:1,sha256:'abc'},placement:'world-file'}};
  const html=gallery({visualInputs:[mapImageVisual(node,'w1','First?',esc),mapImageVisual({...node,id:'plate2'},'w2','Second',esc)]});
  assert.equal(html.split('data-figure="image"').length-1,1);
  assert.match(html,/<p class="pub-from">Workflows: First\?; Second\.<\/p>/);
});

// A BIBLIOMETRIC REVIEW'S OWN FORMAT (experiment 261, section 3, 2026-12-17). Its Methods heading is where section 1c's
// four parts meet: the search, the selection flow, the six answers' Methods sentences, and the metadata audit are each
// written by the step that knows them, and the `methods` role takes every Methods note there is. The answers' caveats
// are limitations, so they are gathered under Discussion wherever they sit -- which is why nothing new gathers them.
test('a bibliometric review lays out the search, the flow, the answers and the audit as one Methods block',()=>{
  const corpus=[
    {kind:'derived',id:'s1',section:'Methods',fn:'source',text:'OpenAlex and Europe PMC, searched 2026-12-17.',nodeId:'find'},
    {kind:'machined',id:'f1',section:'Methods',fn:'method',text:'1 122 records identified, 53 duplicates removed.',nodeId:'appraise'},
    {kind:'machined',id:'q1',section:'Methods',fn:'method',text:'A bibliometric study of published works.',nodeId:'design'},
    {kind:'machined',id:'a1',section:'Methods',fn:'method',text:'7 works name no country for any author.',nodeId:'mart'},
    {kind:'machined',id:'c1',section:'Discussion',fn:'limitation',text:'Coverage is uneven by language, discipline and region.',nodeId:'design'},
    {kind:'machined',id:'r1',section:'Results',text:'**Works per year.** 46 years.',nodeId:'chart'},
    {kind:'authored',id:'i1',section:'Introduction',text:'The question has been asked since 1980.'},
  ];
  const review=publicationMarkup({title:'Fifty years of a question',authors:[],date:'17 December 2026',notes:corpus,
    sourceOf:n=>({find:'Search',appraise:'Appraise',design:'Design',mart:'Marts',chart:'Growth'})[n.nodeId],
    figureOf:()=>undefined,references:[],kind:'bibliometric-review'},esc);
  assert.deepEqual(h2s(review),['Abstract','Key messages','Introduction','Methods','The literature mapped','Discussion',
    'What is well studied, and where the gaps are','What should be studied next','Conclusion','Data and code availability'],
    'no References heading: this format prints its data notes under Methods, so the sources are not named a second time');
  // The four parts, under one heading, in the order the steps wrote them.
  const methods=review.slice(review.indexOf('<h2>Methods</h2>'),review.indexOf('>The literature mapped<'));
  for(const said of ['OpenAlex and Europe PMC','1 122 records identified','A bibliometric study of published works',
    'name no country'])assert.match(methods,new RegExp(said.replace(/ /g,'\\s')),said);
  // The caveat of an answer is a limitation, so it is under Discussion and not repeated in Methods.
  assert.doesNotMatch(methods,/Coverage is uneven/);
  assert.match(review.slice(review.indexOf('>Discussion<')),/Coverage is uneven by language, discipline and region\./);
  assert.equal(review.split('Coverage is uneven').length-1,1);
});
