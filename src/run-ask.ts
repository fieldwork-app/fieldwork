/** A QUESTION A STEP ASKS BEFORE LONG WORK (2026-12-14: Contour lines asks before tracing past a second). The page
 *  answers it; where nothing is listening, as in a test with no page, the work goes on. No imports, as run-progress. */
type Asker=(question:string)=>boolean|Promise<boolean>;
let asker:Asker|null=null;
export function onRunAsk(answer:Asker|null):void{asker=answer;}
export async function askToGoOn(question:string):Promise<boolean>{return asker?await asker(question):true;}
