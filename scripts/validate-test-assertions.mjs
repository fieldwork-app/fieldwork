/** ASSERTIONS ON A WHOLE CONTAINER, COUNTED AND HELD (docs/audits/test-reliance-audit.md, 2026-11-30).
 *
 *  `toContainText` on the whole Inspector, `main` or `body` passes on any text inside it, folded and hidden included:
 *  release notes, a closed fold, a tab not shown. Two tests were passing on the hidden N3 tab, and one on a release
 *  note. The pattern is not forbidden, because many such assertions are sound; it is counted, and the count may only
 *  fall. A new assertion should name the element that holds the words. Lower CEILING when the count falls. */
import {readFile,readdir} from 'node:fs/promises';

const CEILING=139;
const WHOLE=/locator\(\s*['"](#inspector-content|main|body|\.inspector)['"]\s*\)(?:\.first\(\))?\)\.(?:not\.)?toContainText\(/g;
const files=(await readdir('tests')).filter(f=>f.endsWith('.browser.mjs'));
const counts=[];
for(const f of files){const n=((await readFile(`tests/${f}`,'utf8')).match(WHOLE)??[]).length;if(n)counts.push([f,n]);}
const total=counts.reduce((s,[,n])=>s+n,0);
counts.sort((a,b)=>b[1]-a[1]);
console.log(`Whole-container text assertions: ${total} in ${counts.length} test files (ceiling ${CEILING}).`);
console.log(`  heaviest: ${counts.slice(0,5).map(([f,n])=>`${f} ${n}`).join(', ')}`);
if(total>CEILING){
  console.error(`\n  ${total-CEILING} more than the ceiling. Assert on the element that holds the words (a Result line, a row, a `
    +'summary), not the whole Inspector or page: those pass on folded and hidden text. See docs/audits/test-reliance-audit.md.');
  process.exit(1);}
