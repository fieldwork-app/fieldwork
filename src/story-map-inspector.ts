import type {Escape} from './types.js';
import type {StoryMark} from './story-map.js';

/** IN THE STORY MAP, IN A STEP'S INSPECTOR (experiment 251; the practitioner, 2026-12-10: *"We have to be able to mark
 *  workflow assets as story map items. They could be inputs, process or outputs. For process we can author the notes
 *  within the workflow step itself."*). Shown on every step while the project writes towards a story map. Each mark
 *  is one chapter (experiment 253): its title, its story note, its date, and the legs it plays. */
export interface StoryInspectorKit {
  esc:Escape;
  /** This step's marks, in the story's order. */
  marks:readonly StoryMark[];
  /** A mark's place in the whole story, from 1. */
  placeOf:(id:string)=>number;
  /** How many chapters the story has. */
  sections:number;
  noteText:(id:string|undefined)=>string;
  /** Null where the project can be written to; otherwise why not. */
  readOnly:string|null;
  /** The legs this step draws, from its last run: each by its order value and its own name (experiment 253: the
   *  practitioner, *"what is c1, c2, etc?"*). */
  legs:readonly {order:string;name:string}[];
  /** The step's own name, said where no title is written. */
  stepName:string;
}
export interface StoryInspectorActions {
  mark():void;
  unmark():void;
  remove(id:string):void;
  /** `legs: undefined` is every leg; an empty list, none. */
  set(id:string,patch:Partial<Pick<StoryMark,'title'|'date'|'dateEnd'|'legs'>>):void;
  note(id:string,text:string):void;
}

export function storyInspectorMarkup(kit:StoryInspectorKit):string{
  const {esc,marks}=kit;
  if(kit.readOnly)return marks.length
    ?`<p class="standard-result" data-story-taken>The story map takes this step as ${marks.length===1?'one chapter':`${marks.length} chapters`}: `
      +marks.map(m=>`chapter ${kit.placeOf(m.id)} of ${kit.sections}`).join(', ')+`.</p><p class="standard-result">${esc(kit.readOnly)}</p>`
    :`<p class="standard-result">The story map does not take this step as a chapter.</p>`;
  const one=(m:StoryMark)=>{
    const id=esc(m.id);
    return `<fieldset class="story-mark" data-story-mark="${id}"><legend>Chapter ${kit.placeOf(m.id)} of ${kit.sections}</legend>`
      +`<label class="story-field">Title <input type="text" data-story-title value="${esc(m.title??'')}" placeholder="${esc(kit.stepName)}"></label>`
      +`<label class="story-field">Story note <textarea data-story-note rows="5" spellcheck="true">${esc(kit.noteText(m.note))}</textarea></label>`
      +`<div class="story-dates"><label class="story-field">Date <input type="date" data-story-date value="${esc(m.date??'')}"></label>`
      +`<label class="story-field">To <input type="date" data-story-date-end value="${esc(m.dateEnd??'')}"></label></div>`
      +(kit.legs.length?`<fieldset class="story-legs"><legend>Legs it plays</legend>`
        +`<p class="muted">The legs this chapter plays on the map, in order. Their icons and direction are set in the Map’s Configure….</p>`
        +kit.legs.map(l=>`<label><input type="checkbox" data-story-leg value="${esc(l.order)}"${!m.legs||m.legs.includes(l.order)?' checked':''}> `
          +`${esc(l.name||l.order)}${l.name&&l.name!==l.order?` <span class="muted">(${esc(l.order)})</span>`:''}</label>`).join('')
        +`</fieldset>`:'')
      +`<button type="button" class="button small" data-story-remove>Remove this chapter</button></fieldset>`;
  };
  return `<label class="story-take"><input type="checkbox" data-story-take${marks.length?' checked':''}> In the story map</label>`
    +marks.map(one).join('')
    +(marks.length?`<button type="button" class="button small" data-story-again>Mark again</button>`:'');
}

/** What is written is kept when the box is left, as a note is; a date or a leg as soon as it is set. */
export function wireStoryInspector(host:HTMLElement,act:StoryInspectorActions):void{
  host.querySelector<HTMLInputElement>('[data-story-take]')?.addEventListener('change',event=>{
    if((event.target as HTMLInputElement).checked)act.mark();else act.unmark();});
  host.querySelector('[data-story-again]')?.addEventListener('click',()=>act.mark());
  for(const box of host.querySelectorAll<HTMLElement>('[data-story-mark]')){
    const id=box.dataset.storyMark!;
    box.querySelector('[data-story-remove]')?.addEventListener('click',()=>act.remove(id));
    box.querySelector<HTMLInputElement>('[data-story-title]')?.addEventListener('change',e=>act.set(id,{title:(e.target as HTMLInputElement).value.trim()}));
    box.querySelector<HTMLTextAreaElement>('[data-story-note]')?.addEventListener('change',e=>act.note(id,(e.target as HTMLTextAreaElement).value));
    box.querySelector<HTMLInputElement>('[data-story-date]')?.addEventListener('change',e=>act.set(id,{date:(e.target as HTMLInputElement).value}));
    box.querySelector<HTMLInputElement>('[data-story-date-end]')?.addEventListener('change',e=>act.set(id,{dateEnd:(e.target as HTMLInputElement).value}));
    for(const leg of box.querySelectorAll<HTMLInputElement>('[data-story-leg]'))leg.addEventListener('change',()=>{
      const all=[...box.querySelectorAll<HTMLInputElement>('[data-story-leg]')];
      const on=all.filter(b=>b.checked).map(b=>b.value);
      // EVERY LEG TICKED IS NO LIST (ALL LEGS); NONE TICKED IS AN EMPTY LIST (NO LEGS) (PR #42's review: unticking the last leg ticked them all again).
      act.set(id,{legs:on.length===all.length?undefined:on});});
  }
}
