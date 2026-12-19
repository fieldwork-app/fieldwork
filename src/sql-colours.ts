/** THE SHOWN QUERY, COLOURED BY WHAT EACH PIECE IS (the practitioner, 2026-12-17: *"Can we colorize the SQL
 *  statement?"*, of the As SQL tab).
 *
 *  The query moved into Configure to be read and learned from, so the pieces a reader has to tell apart are marked:
 *  the words that open a clause, the other words SQL reserves, the names of this person's own columns and tables, the
 *  text SQL is comparing against, and the comments this application writes to say what a clause is for. Six kinds, not
 *  fifteen: a reader learning the language needs the quoted column told from the keyword, not a palette.
 *
 *  COLOUR IS NEVER THE ONLY CUE. A keyword is bold as well as coloured; a name keeps its double quotes and a string
 *  its single ones, which is how SQL itself marks them; a comment is italic and begins with `--`. Every ink clears
 *  WCAG AA on its theme's code background, light, dark and high contrast alike (`tests/the-query-is-coloured.test.mjs`
 *  pins the values and the ratios, since the light theme's purple and blue tokens do not clear it and are not used).
 *
 *  PURE, AND LOSSLESS. `sqlTokens` splits the text and nothing else: the tokens' text concatenated is the query again,
 *  character for character, which a test holds. Nothing here decides what the query says -- a highlighter that fixed
 *  up its input would be showing a query the step does not run. */
import type {Escape} from './types.js';

export type SqlTokenKind='clause'|'keyword'|'function'|'name'|'string'|'number'|'comment'|'plain';
export interface SqlToken {kind:SqlTokenKind; text:string}

/** THE WORDS THAT OPEN A CLAUSE, told apart from the rest since 2026-12-17 (the practitioner, on the first coloured
 *  query: *"one color only for SQL key words. What if we colorize SELECT, FROM, WHERE, GROUP BY, etc. differently?"*).
 *
 *  A clause word is where a reader's eye goes to find the SHAPE of the query -- what is selected, from what, under
 *  which condition, grouped how -- and a query is read by its shape before it is read word by word. `AND`, `CASE`,
 *  `NULL` and the rest sit inside a clause and say what it does, so they keep the quieter ink. The two are also told
 *  apart by weight, because colour is never the only cue here. */
export const SQL_CLAUSES:ReadonlySet<string>=new Set(['SELECT','FROM','WHERE','GROUP','BY','ORDER','HAVING','LIMIT',
  'OFFSET','JOIN','LEFT','RIGHT','INNER','OUTER','FULL','CROSS','ON','USING','NATURAL','WITH','RECURSIVE','UNION',
  'EXCEPT','INTERSECT','OVER','PARTITION','CREATE','TABLE','VIEW','INSERT','INTO','VALUES','UPDATE','SET','DELETE']);

/** THE WORDS SQLITE RESERVES that these queries use, and the few more a reader will meet in one. Held as a set rather
 *  than matched by a pattern so that a column named `order` or `group`, in quotes, is never read as a keyword. */
export const SQL_KEYWORDS:ReadonlySet<string>=new Set(['SELECT','FROM','WHERE','GROUP','BY','ORDER','HAVING','LIMIT',
  'OFFSET','JOIN','LEFT','RIGHT','INNER','OUTER','FULL','CROSS','ON','AS','WITH','RECURSIVE','UNION','ALL','EXCEPT',
  'INTERSECT','DISTINCT','CASE','WHEN','THEN','ELSE','END','AND','OR','NOT','IN','IS','NULL','LIKE','BETWEEN','EXISTS',
  'ASC','DESC','OVER','PARTITION','CAST','COLLATE','CREATE','TABLE','VIEW','INSERT','INTO','VALUES','UPDATE','SET',
  'DELETE','USING','NATURAL','NULLS','FIRST','LAST']);

/** THE FUNCTIONS these queries call. A word is read as a function only where a `(` follows it, so a column quoted or
 *  not named `count` is not coloured as one. */
export const SQL_FUNCTIONS:ReadonlySet<string>=new Set(['COUNT','SUM','MIN','MAX','AVG','TOTAL','COALESCE','IFNULL',
  'NULLIF','LOWER','UPPER','TRIM','LTRIM','RTRIM','REPLACE','SUBSTR','LENGTH','INSTR','ROUND','ABS','CAST','PRINTF',
  'GROUP_CONCAT','RANK','DENSE_RANK','ROW_NUMBER','MEDIAN','STDEV','DATE','DATETIME','JULIANDAY','STRFTIME','IIF']);

const WORD=/[A-Za-z_][A-Za-z0-9_$]*/y;
const NUMBER=/\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/y;

/** THE QUERY AS A LIST OF PIECES, in order, losing nothing. */
export function sqlTokens(sql:string):SqlToken[]{
  const out:SqlToken[]=[];
  const push=(kind:SqlTokenKind,text:string)=>{
    const last=out.at(-1);
    if(last&&last.kind===kind&&kind==='plain')last.text+=text;else out.push({kind,text});
  };
  let at=0;
  while(at<sql.length){
    const ch=sql[at]!;
    // A LINE COMMENT runs to the end of the line, newline excluded, so the line's own break stays plain text.
    if(ch==='-'&&sql[at+1]==='-'){
      const end=sql.indexOf('\n',at);
      const to=end<0?sql.length:end;
      push('comment',sql.slice(at,to));at=to;continue;
    }
    if(ch==='/'&&sql[at+1]==='*'){
      const end=sql.indexOf('*/',at+2);
      const to=end<0?sql.length:end+2;
      push('comment',sql.slice(at,to));at=to;continue;
    }
    // A QUOTED THING: a string in single quotes, a name in double quotes or brackets. The quote is doubled to hold a
    // quote, as SQL writes it, so the scan steps over a doubled one rather than ending there.
    if(ch==='\''||ch==='"'||ch==='`'||ch==='['){
      const close=ch==='['?']':ch;
      let to=at+1;
      while(to<sql.length){
        if(sql[to]===close){
          if(sql[to+1]===close&&close!==']'){to+=2;continue;}
          to++;break;
        }
        to++;
      }
      push(ch==='\''?'string':'name',sql.slice(at,to));at=to;continue;
    }
    WORD.lastIndex=at;
    const word=WORD.exec(sql);
    if(word){
      const text=word[0],upper=text.toUpperCase();
      // A FUNCTION IS A WORD WITH A `(` AFTER IT, any spaces between allowed.
      const after=sql.slice(word.index+text.length).match(/^\s*\(/);
      // `ALL` BELONGS TO THE CLAUSE IT COMPLETES. `UNION ALL` is one clause in the queries this application writes --
      // the walkthrough marks that line as the step that stacks the tables -- so colouring `UNION` and leaving `ALL`
      // behind would split one phrase into two kinds. `ALL` anywhere else keeps the quieter ink.
      const unionAll=upper==='ALL'&&/\bUNION\s*$/i.test(sql.slice(0,word.index));
      push(SQL_FUNCTIONS.has(upper)&&after?'function'
        :SQL_CLAUSES.has(upper)||unionAll?'clause'
        :SQL_KEYWORDS.has(upper)?'keyword':'plain',text);
      at=word.index+text.length;continue;
    }
    NUMBER.lastIndex=at;
    const number=NUMBER.exec(sql);
    if(number){push('number',number[0]);at=at+number[0].length;continue;}
    push('plain',ch);at++;
  }
  return out;
}

/** THE QUERY AS MARKUP: every piece escaped, each coloured piece in a span of its kind. Plain pieces carry no span, so
 *  the common case adds nothing to read. The caller supplies `esc`, the same one the rest of the dialog uses. */
export function sqlMarkup(sql:string,esc:Escape):string{
  return sqlTokens(sql).map(t=>t.kind==='plain'?esc(t.text)
    :`<span class="sql-${t.kind}">${esc(t.text)}</span>`).join('');
}
