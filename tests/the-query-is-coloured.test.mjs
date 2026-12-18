import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sqlTokens,sqlMarkup} from '../build/sql-colours.js';
import {selectRowsSql,groupTableSql} from '../build/sql-equivalent.js';

/** THE SHOWN QUERY IS COLOURED BY WHAT EACH PIECE IS (the practitioner, 2026-12-17: *"Can we colorize the SQL
 *  statement?"*).
 *
 *  Two things are worth a test here and nothing else is. The split must LOSE NOTHING -- a highlighter that drops or
 *  adds a character is showing a query the step does not run -- and the inks must be READABLE, on every theme, for a
 *  reader with low vision. The rest is a word list. */
const esc=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const long=(keys,valueField,rows)=>({kind:'data-table',keys,valueField,
  rows:rows.map(([key,value])=>({key,value})),rowCount:rows.length,
  missingValueCount:rows.filter(r=>r[1]===null).length});
const kinds=sql=>sqlTokens(sql).filter(t=>t.kind!=='plain').map(t=>[t.kind,t.text]);

test('the pieces put back together are the query again, character for character',()=>{
  const table=long(['district','week'],'cases',[[{district:'Al "Pha"',week:'1'},4],[{district:"O'Hara",week:'2'},null]]);
  const queries=[
    selectRowsSql({label:'S',keyColumn:'district',values:["O'Hara"]},table,'Cases by district').sql,
    selectRowsSql({label:'S',keyColumn:'week',values:[],range:{from:'1',to:'2'}},table,'Cases by district').sql,
    groupTableSql({label:'G',by:['district'],aggregate:'sum'},table,'Cases by district').sql,
    '-- a comment\nSELECT 1;','/* block */ SELECT "a""b" FROM [x] WHERE c=\'it\'\'s\';','',
  ];
  for(const sql of queries){
    assert.ok(sql!==undefined,'a query is shown');
    assert.equal(sqlTokens(sql).map(t=>t.text).join(''),sql);
  }
});

test('each piece is called what it is, and a name is never read as a keyword',()=>{
  // A COLUMN CALLED "order" OR "group", which Fieldwork cannot stop anybody naming, stays a name: it is in quotes.
  assert.deepEqual(kinds('SELECT "order", "group" FROM "t"'),
    [['keyword','SELECT'],['name','"order"'],['name','"group"'],['keyword','FROM'],['name','"t"']]);
  // A FUNCTION IS A WORD WITH A BRACKET AFTER IT. Without one, `count` is somebody's column.
  assert.deepEqual(kinds('SELECT COUNT(*), count FROM t'),
    [['keyword','SELECT'],['function','COUNT'],['keyword','FROM']]);
  assert.deepEqual(kinds("WHERE x = 'it''s' AND y = 42"),
    [['keyword','WHERE'],['string',"'it''s'"],['keyword','AND'],['number','42']]);
  // THE APPLICATION'S OWN COMMENTS, which say what a clause is for, run to the end of the line and no further.
  const [comment,...rest]=sqlTokens('-- why\nSELECT 1;');
  assert.deepEqual([comment.kind,comment.text],['comment','-- why']);
  assert.equal(rest.map(t=>t.text).join(''),'\nSELECT 1;');
});

test('the markup escapes everything and marks only what is not plain',()=>{
  const html=sqlMarkup(`SELECT "a<b" FROM t WHERE c = '&'`,esc);
  assert.match(html,/<span class="sql-name">&quot;a&lt;b&quot;<\/span>/);
  assert.match(html,/<span class="sql-string">'&amp;'<\/span>/);
  assert.doesNotMatch(html,/<span class="sql-plain"/);
  // NO UNESCAPED ANGLE BRACKET SURVIVES except the spans' own.
  assert.equal(html.replace(/<\/?span[^>]*>/g,'').includes('<'),false);
});

/** EVERY INK CLEARS WCAG AA on its theme's code background, at 14px. The light theme's own purple and blue interface
 *  tokens (#8b71a5, #638697) are 3.75:1 and 3.48:1 on #f0f3ed and are deliberately not used; this reader has low
 *  vision, and "a colour the interface already has" is not a reason to print unreadable text. */
test('the query’s inks are readable on light, dark and high contrast',()=>{
  const css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
  const lum=hex=>{const [r,g,b]=hex.replace('#','').match(/../g)
    .map(x=>{const v=parseInt(x,16)/255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4;});
    return 0.2126*r+0.7152*g+0.0722*b;};
  const ratio=(a,b)=>{const [hi,lo]=[lum(a),lum(b)].sort((x,y)=>y-x);return (hi+0.05)/(lo+0.05);};
  const inks=where=>{
    const block=css.slice(css.indexOf(where));
    const found=Object.fromEntries([...block.slice(0,block.indexOf('}')).matchAll(/--sql-([a-z]+):(#[0-9a-f]{6})/g)]
      .map(m=>[m[1],m[2]]));
    assert.equal(Object.keys(found).length,6,`six inks in ${where}`);
    return found;
  };
  // The code background of each theme: --surface-tint-1, which `pre` takes.
  for(const [where,background] of [[':root,.story-map,.publication-page{--sql-keyword','#f0f3ed'],
    [':root[data-theme="dark"]{--sql-keyword','#1f2a26'],[':root[data-theme="contrast"]{--sql-keyword','#ffffff']])
    for(const [kind,ink] of Object.entries(inks(where)))
      assert.ok(ratio(ink,background)>=4.5,
        `${kind} ${ink} on ${background} is ${ratio(ink,background).toFixed(2)}:1, under AA`);
});
