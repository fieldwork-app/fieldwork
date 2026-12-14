/** A QUESTION A STEP ASKS BEFORE LONG WORK (2026-12-14: Contour lines asks before tracing past three seconds). The page
 *  answers it; where nothing is listening, as in a test with no page, the work goes on. No imports, as run-progress. */
/** Answered at once, as the page's confirm is: the step asks in the middle of its work, after the first level is timed. */
type Asker=(question:string)=>boolean;
let asker:Asker|null=null;
export function onRunAsk(answer:Asker|null):void{asker=answer;}
export function askToGoOn(question:string):boolean{return asker?asker(question):true;}
