/** A TABLE STEP SHOWN ON A SMALL EXAMPLE (experiment 223), the player every table widget's walkthrough shares, and since
 *  2026-11-20 every spatial one: a step may carry a drawing, beside the tables where it has any (2026-11-21).
 *
 *  Back, Step and Play; it never starts by itself. Each step is one sentence, said to a screen reader too, and the rows
 *  it is about are outlined and labelled in words, never by colour alone. The result table fills as the steps go. A row
 *  moves or fades over a fraction of a second; with reduced motion asked for, nothing moves and each step is drawn as
 *  it ends. Headed "Made-up example", because nothing here is the person's data. */
import type {Escape} from './types.js';
import {sqlMarkup} from './sql-colours.js';

/** THE MADE-UP EXAMPLE'S OWN QUERY, AND WHERE EACH CLAUSE IS IN IT.
 *
 *  Shared by every walkthrough that shows its step as SQL (Relate, Select rows by value, Total within groups, Append
 *  rows). A walkthrough asks for the query of its own small tables and then asks *which lines say this*, by what they
 *  say -- never by counting. `sql-equivalent.ts` builds each query as an array in a known order, and a line number
 *  written in a walkthrough would be a second copy of that order, silently wrong the first time a clause moved.
 *
 *  WHERE THE STEP WOULD STOP THERE IS NO QUERY, and `lines` is empty with `note` carrying the step's own refusal: a
 *  query exists only where a table does. */
export function walkQuery(make:()=>{sql?:string;notShown?:string}):{lines:string[];note?:string;
    where:(test:(line:string)=>boolean)=>number[];
    between:(open:(line:string)=>boolean,close:(line:string)=>boolean)=>number[]}{
  let shown:{sql?:string;notShown?:string};
  try{shown=make();}catch(error){shown={notShown:error instanceof Error?error.message:String(error)};}
  const lines=shown.sql?shown.sql.split('\n'):[];
  const where=(test:(line:string)=>boolean)=>lines.flatMap((line,at)=>test(line)?[at]:[]);
  const between=(open:(l:string)=>boolean,close:(l:string)=>boolean)=>{
    const from=lines.findIndex(open);
    if(from<0)return [];
    const to=lines.findIndex((l,at)=>at>from&&close(l));
    return lines.map((_,at)=>at).filter(at=>at>=from&&at<=(to<0?lines.length-1:to));
  };
  return {lines,...(shown.sql?{}:{note:shown.notShown}),where,between};
}

export interface WalkTable {label:string; columns:string[]; rows:string[][]}
export type MarkState='looking'|'matched'|'unmatched'|'kept'|'several'|'stopped'|'unused';
export interface WalkMark {table:number; row:number; state:MarkState; word:string}
export interface WalkStep {
  text:string;
  /** Rows of the input tables this step is about, each with the word saying what happened to it. */
  marks:WalkMark[];
  /** Rows this step adds to the result. On the final step, the whole result as the step itself made it. */
  result?:string[][];
  final?:boolean;
  /** The step stops here: no table is made, so the result shows none, not the rows before it. */
  stopped?:boolean;
  /** A problem found so far will stop the step once every row is checked: no table will come out. */
  willStop?:boolean;
  /** Which lines of `sql` this step is the work of, counted from 0. */
  sqlLines?:number[];
  /** A SPATIAL STEP'S DRAWING (2026-11-20), in place of the result table and beside the input tables: made here from fixed shapes, never from a person's data.
   *  `key` says in words what each kind of line in it is, so nothing is told by colour alone. */
  figure?:{svg:string;key:string[];
    /** The scale a result is coloured on, each class's range beside its colour, as Map's key gives it. */
    scale?:{title:string;entries:{label:string;color:string}[]}};
}
export interface Walkthrough {title:string; tables:WalkTable[]; resultColumns:string[]; steps:WalkStep[];
  /** THE QUERY THIS EXAMPLE AMOUNTS TO, a line at a time, with the step lighting the lines doing its work (the
   *  practitioner, 2026-12-17: *"when users see how a table is queried in SQL and how that query actually
   *  'transforms' a table is enlightening"*). It is the query of the MADE-UP tables, generated from the same settings
   *  the walk follows, so changing a decision in the dialog rewrites it here while the rows re-animate. Absent where
   *  the step would stop: a query exists only where a table does, which is itself worth seeing. */
  sql?:{lines:string[]; note?:string};
  /** What the step's own function made of the made-up input, where a check compares it with another surface's drawing. */ made?:unknown}

const SHAPE:Record<MarkState,string>={looking:'›',matched:'✓',unmatched:'✕',kept:'+',several:'≡',stopped:'■',unused:'–'};

/** The walkthrough at one step, as markup: the input tables with this step's rows marked, the result so far, the sentence. */
export function walkthroughMarkup(walk:Walkthrough,at:number,esc:Escape):string{
  const step=walk.steps[at]!;
  const tableHtml=(t:WalkTable,ti:number)=>`<figure class="walk-table"><figcaption>${esc(t.label)}</figcaption><table><thead><tr>`
    +t.columns.map(c=>`<th scope="col">${esc(c)}</th>`).join('')+'<th scope="col"><span class="visually-hidden">This step</span></th></tr></thead><tbody>'
    +t.rows.map((r,ri)=>{const m=step.marks.find(x=>x.table===ti&&x.row===ri);
      return `<tr${m?` class="walk-${m.state}" data-walk-state="${m.state}"`:''}>`+r.map(c=>`<td>${esc(c)}</td>`).join('')
        +`<td class="walk-word">${m?`<span aria-hidden="true">${SHAPE[m.state]}</span> ${esc(m.word)}`:''}</td></tr>`;}).join('')
    +'</tbody></table></figure>';
  // A DRAWING, WITH ITS TABLE BESIDE IT where the step has one (2026-11-21: Join's showed the study area and never the
  // table joined to it, so which row went where could not be seen).
  if(step.figure)return `<p class="walk-made-up">Made-up example</p><div class="walk-tables walk-with-figure">${walk.tables.map(tableHtml).join('')}`
    +`<figure class="walk-figure">${step.figure.svg}`
    +`<figcaption><ul class="walk-key">${step.figure.key.map(k=>`<li>${esc(k)}</li>`).join('')}</ul>`
    +(step.figure.scale?`<div class="walk-scale"><p class="walk-scale-title">${esc(step.figure.scale.title)}</p><ul>`
      +step.figure.scale.entries.map(e=>`<li><span class="walk-swatch" style="background:${esc(e.color)}" aria-hidden="true"></span>${esc(e.label)}</li>`).join('')
      +'</ul></div>':'')+'</figcaption></figure></div>'
    +`<p class="walk-say" aria-live="polite"><span class="walk-count">Step ${at+1} of ${walk.steps.length}.</span> ${esc(step.text)}</p>`;
  // THE QUERY, WITH THIS STEP'S LINES MARKED. Marked by a bar and weight and named in words to a screen reader,
  // never by colour alone; the whole query stays readable, because what a clause does is only legible beside the
  // clauses it is not.
  const sqlHtml=()=>{
    if(!walk.sql)return '';
    const now=new Set(step.sqlLines??[]);
    // NO QUERY MEANS NO BOX. A step that refuses to make one returns `lines: []` with a note saying why
    // (`relate-walkthrough.ts:66` and its catch), and the empty `<pre>` under that note read as a query that failed to
    // load. The note stays; the box goes (2026-12-18).
    // AND THE BOX SCROLLS, so it is reachable without a mouse: `.walk-sql pre` is `overflow-x:auto` like
    // `pre.sql-equivalent`, which the gate caught on 2026-12-17 and this one was missed in the same pass.
    return `<figure class="walk-sql"><figcaption>The same step, as SQL</figcaption>`
      +(walk.sql.note?`<p class="muted">${esc(walk.sql.note)}</p>`:'')
      +(walk.sql.lines.length?`<pre tabindex="0" role="region" aria-label="The same step, as SQL">`
      +`${walk.sql.lines.map((line,at)=>`<span class="walk-sql-line${now.has(at)?' is-now':''}"`
        +`${now.has(at)?' data-walk-sql-now="true"':''}>`
        +`${now.has(at)?'<span class="visually-hidden">This step: </span>':''}${sqlMarkup(line,esc)||' '}</span>`).join('\n')}</pre>`:'')
      +`</figure>`;
  };
  // THE RESULT SO FAR: every row the steps up to this one added, the newest marked; the final step replaces them with the step's own table.
  const final=walk.steps.slice(0,at+1).reverse().find(s=>s.final&&s.result);
  const so:{row:string[];fresh:boolean}[]=final?final.result!.map(row=>({row,fresh:at===walk.steps.indexOf(final)}))
    :walk.steps.slice(0,at+1).flatMap((s,si)=>(s.result??[]).map(row=>({row,fresh:si===at})));
  // STOPPED IS NOT THE SAME AS WILL STOP (2026-11-24). The practitioner, on Relate's walkthrough at the step where a
  // key is found twice: *"There is something wrong with this walkthrough. The result is empty after the last
  // match."* Both flags emptied the result pane, and the two mean different things. `willStop` is set on a step in
  // the MIDDLE of the walk -- its own sentence says the step "will stop once every row is checked", so it is still
  // checking -- while `stopped` is set only on the last step, where it has stopped and nothing is passed on.
  //
  // Emptying the pane mid-walk contradicted the sentence beside it and made the four steps that had built up Alpha
  // and St. Ann look like they had been lying. The rows stay, because the step really does go on matching them; what
  // changes is that the pane says none of them will survive. That is both truths at once, which is the thing the
  // walkthrough exists to teach: the matching is fine and the outcome is still nothing.
  if(step.stopped)return `<p class="walk-made-up">Made-up example</p><div class="walk-tables">${walk.tables.map(tableHtml).join('')}`
    +`<figure class="walk-table walk-result"><figcaption>The result</figcaption><p class="walk-none"><span aria-hidden="true">■</span> `
    +'No table: the step stops here, so nothing is passed on to the next step.'+`</p></figure></div>`+sqlHtml()
    +`<p class="walk-say" aria-live="polite"><span class="walk-count">Step ${at+1} of ${walk.steps.length}.</span> ${esc(step.text)}</p>`;
  const result=`<figure class="walk-table walk-result${step.willStop?' walk-result-doomed':''}"><figcaption>The result${final?'':' so far'}</figcaption><table><thead><tr>`
    +walk.resultColumns.map(c=>`<th scope="col">${esc(c)}</th>`).join('')+'</tr></thead><tbody>'
    +(so.length?so.map(({row,fresh})=>`<tr${fresh?' class="walk-fresh"':''}>${row.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')
      :`<tr><td colspan="${walk.resultColumns.length}" class="muted">No rows yet.</td></tr>`)
    +'</tbody></table>'
    // SAID, NOT ONLY SHADED. A dimmed table is a cue the practitioner reads poorly; the sentence is what carries it.
    +(step.willStop?`<p class="walk-none"><span aria-hidden="true">■</span> None of this will be passed on: the step `
      +`will stop once every row is checked.</p>`:'')
    +'</figure>';
  return `<p class="walk-made-up">Made-up example</p><div class="walk-tables">${walk.tables.map(tableHtml).join('')}${result}</div>`+sqlHtml()
    +`<p class="walk-say" aria-live="polite"><span class="walk-count">Step ${at+1} of ${walk.steps.length}.</span> ${esc(step.text)}</p>`;
}

/** Opens the walkthrough over the dialog it was asked from, at its first step. */
/** `from` is the control that opened it, which gets focus back: Safari does not focus a button on a click. */
export function openWalkthrough(walk:Walkthrough,esc:Escape,from?:HTMLElement):void{
  document.getElementById('table-walkthrough')?.remove();
  // A MODAL OF ITS OWN, so it stands above the Configure… dialog it was opened from, which is modal too.
  const box=document.createElement('dialog');
  box.id='table-walkthrough';box.setAttribute('aria-labelledby','walk-title');
  const back=from??document.activeElement as HTMLElement|null;
  let at=0,timer:ReturnType<typeof setInterval>|undefined;
  const still=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stop=()=>{if(timer){clearInterval(timer);timer=undefined;}};
  const draw=()=>{
    box.innerHTML=`<div class="walk-panel${still()?' walk-still':''}"><div class="walk-head"><h2 id="walk-title">${esc(walk.title)}</h2>`
      +`<button class="button" data-walk-close>Close</button></div>`
      +`<div class="walk-body">${walkthroughMarkup(walk,at,esc)}</div>`
      +`<div class="walk-controls"><button class="button" data-walk-back${at===0?' disabled':''}>Back</button>`
      +`<button class="button" data-walk-step${at===walk.steps.length-1?' disabled':''}>Step</button>`
      +`<button class="button" data-walk-play aria-pressed="${timer?'true':'false'}"${at===walk.steps.length-1?' disabled':''}>${timer?'Pause':'Play'}</button>`
      +`<button class="button" data-walk-start${at===0?' disabled':''}>Back to step 1</button></div></div>`;fitLabels(box);};
  const go=(to:number)=>{at=Math.max(0,Math.min(walk.steps.length-1,to));if(at===walk.steps.length-1)stop();draw();};
  const close=()=>{stop();if(box.open)box.close();box.remove();back?.focus();};
  box.addEventListener('click',event=>{
    const t=event.target as HTMLElement;
    if(t.closest('[data-walk-close]'))return close();
    if(t.closest('[data-walk-back]')){stop();go(at-1);box.querySelector<HTMLElement>('[data-walk-back]:not([disabled])')?.focus();}
    else if(t.closest('[data-walk-step]')){stop();go(at+1);(box.querySelector<HTMLElement>('[data-walk-step]:not([disabled])')??box.querySelector<HTMLElement>('[data-walk-start]'))?.focus();}
    else if(t.closest('[data-walk-start]')){stop();go(0);box.querySelector<HTMLElement>('[data-walk-step]')?.focus();}
    else if(t.closest('[data-walk-play]')){
      if(timer)stop();else timer=setInterval(()=>go(at+1),2200);
      draw();box.querySelector<HTMLElement>('[data-walk-play]')?.focus();
    }
  });
  box.addEventListener('cancel',event=>{event.preventDefault();event.stopPropagation();close();});
  document.body.append(box);draw();box.showModal();fitLabels(box);
  box.querySelector<HTMLElement>('[data-walk-step]')?.focus();
}

/** A DRAWING'S LABELS KEPT INSIDE ITS 360-WIDE BOX, measured once drawn (PR 6's review, 2026-11-26: an estimate of 9
 *  units a character moved "North: 3 houses, Confirmed case count 8" to the left, off the box, when it fitted on the
 *  right). Right of its point where it fits; else left of it where that fits; else as near its point as the box
 *  allows; and a label wider than the box is drawn to the box's width. Nothing is measured before the dialog is open. */
export function fitLabels(root:ParentNode,width=360,edge=4):void{
  root.querySelectorAll<SVGTextElement>('svg.walk-drawing text[data-at]').forEach(t=>{
    const at=Number(t.dataset.at),wide=t.getComputedTextLength();
    if(!wide)return;
    t.removeAttribute('text-anchor');t.removeAttribute('textLength');t.removeAttribute('lengthAdjust');
    if(at+8+wide<=width-edge){t.setAttribute('x',(at+8).toFixed(1));return;}
    if(at-8-wide>=edge){t.setAttribute('x',(at-8).toFixed(1));t.setAttribute('text-anchor','end');return;}
    if(wide>width-2*edge){t.setAttribute('x',String(edge));t.setAttribute('textLength',String(width-2*edge));t.setAttribute('lengthAdjust','spacingAndGlyphs');return;}
    t.setAttribute('x',Math.min(Math.max(edge,at+8),width-edge-wide).toFixed(1));
  });
}

/** THE BUTTON EVERY CONFIGURE… OFFERS, and what it opens: the walkthrough made from the draft as it stands when pressed. */
export const SHOW_ME='<p><button type="button" class="button" data-show-me>Show me how it works</button></p>';
export function showMeIn(root:ParentNode,esc:Escape,walk:()=>Walkthrough):void{
  root.querySelector<HTMLButtonElement>('[data-show-me]')?.addEventListener('click',event=>openWalkthrough(walk(),esc,event.currentTarget as HTMLElement));
}
