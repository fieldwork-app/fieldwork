import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

/** NO TRACKED FILE NAMES THE CLASSIC PROGRAM THE EPI COMMANDS COME FROM, OR ITS AI PORT (the practitioner's rule; the
 *  November sweep, dc69877f, cleared the code, the manual and the ontology and left sixteen release files, since a
 *  release on main was not edited; reworded 2026-12-11 on the practitioner's word, "Option 1 only", and listed in
 *  widgets/release-amendments.json). The pattern is built from parts so this file does not name it either. */
const root=fileURLToPath(new URL('../',import.meta.url));
const pattern=new RegExp(['epi','[\\s_-]?','info'].join('')+'|'+['epi','ai'].join('')+'\\b','i');

test('no tracked file names the program or its port',()=>{
  const files=execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean)
    .filter(f=>!/\.(png|jpe?g|gif|pdf|wasm|gz|zip|tif|tiff|pmtiles|ico|woff2?)$/i.test(f)&&!f.startsWith('build/'));
  const naming=files.filter(f=>{let text;try{text=readFileSync(root+f,'utf8');}catch{return false;}return pattern.test(text);});
  assert.deepEqual(naming,[],`named in: ${naming.join(', ')}`);
});
