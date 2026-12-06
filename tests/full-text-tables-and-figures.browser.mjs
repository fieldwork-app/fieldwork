import {test,expect} from './fixtures.mjs';
import {build} from 'esbuild';

/** TABLES AND FIGURES IN A PAPER'S FULL TEXT (experiment 240, 0.217). The first reading left out every table and figure
 *  with its caption, and a paragraph holding a table took the table's cells into its own text. Each table and figure is
 *  now a part of its own, after the section that holds it: its label and caption title as the part's title, the
 *  caption's paragraphs and the table's notes as paragraphs a passage can be kept from, and a table's cells as rows.
 *  A figure's image is not fetched. Read here by the browser's own XML parser, on a made-up article. */
const JATS=`<?xml version="1.0"?><article xmlns:xlink="http://www.w3.org/1999/xlink"><front><article-meta>
<title-group><article-title>Made up</article-title></title-group></article-meta></front>
<body><sec><title>Results</title>
<p>Residents were trained in three regions (<xref ref-type="table" rid="t1">Table 1</xref>).<table-wrap id="t1"><label>Table 1</label>
<caption><title>Residents by region.</title><p>Counted at graduation.</p></caption>
<table><thead><tr><th>Region</th><th>Residents</th></tr></thead><tbody><tr><td>North</td><td>12</td></tr><tr><td>South</td><td>7</td></tr></tbody></table>
<table-wrap-foot><p>One region reported none.</p></table-wrap-foot></table-wrap></p>
<fig id="f1"><label>Figure 1</label><caption><p>Residents each year, 2010 to 2020.</p></caption><graphic xlink:href="f1.jpg"/></fig>
<sec><title>North</title><p>The north trained most.</p></sec></sec></body>
<floats-group><fig id="f2"><label>Figure 2</label><caption><title>A map.</title></caption></fig></floats-group></article>`;

test('tables and figures are read as parts of their own, with captions to keep passages from and cells as rows',async({page})=>{
  const r=await build({absWorkingDir:process.cwd(),stdin:{contents:"import {readJatsText} from './src/full-text-jats.ts';globalThis.readJatsText=readJatsText;",
    resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'iife'});
  await page.setContent('<html><body></body></html>');
  await page.addScriptTag({content:r.outputFiles[0].text});
  const a=await page.evaluate(xml=>globalThis.readJatsText(xml,'PMC1'),JATS);
  expect(a.sections.map(s=>s.title)).toEqual(['Results','Table 1. Residents by region.','Figure 1','Results: North','Figure 2. A map.']);
  expect(a.sections[0].paragraphs).toEqual(['Residents were trained in three regions (Table 1).']);
  expect(a.sections[1]).toEqual({title:'Table 1. Residents by region.',kind:'table',
    paragraphs:['Counted at graduation.','One region reported none.'],rows:[['Region','Residents'],['North','12'],['South','7']]});
  expect(a.sections[2]).toEqual({title:'Figure 1',kind:'figure',paragraphs:['Residents each year, 2010 to 2020.']});
  expect(a.sections[4]).toEqual({title:'Figure 2. A map.',kind:'figure',paragraphs:[]});
});
