import {withoutHeading} from './publication.js';

type Escape=(text:string)=>string;

/** A FIGURE STILL BEING DRAWN, TAGGED WITH WHAT IT WAITS FOR (0.237, found by Verify on WebKit 2026-12-22 and
 *  2026-12-23). Each map, chart and network in Notes is drawn after the view opens, and each one that arrived drew the
 *  whole view again, its tab bar too, so the Gallery tab a reader was about to click was a new element each time; on
 *  the charts example's dozens of figures, WebKit's redraws ran past the 15 s a click waits. The tag lets the figure
 *  go into its own place when it arrives, and nothing else is drawn again. */
export const drawingPlaceholder=(tag:string,what:'map'|'network'|'chart',esc:Escape)=>
  `<p class="muted" data-drawing="${esc(tag)}">Drawing the ${what}\u2026</p>`;

/** EVERY PLACE A FIGURE WAITED IN, FILLED with what was drawn, as the view would have drawn it with the figure in hand:
 *  a map in the gallery loses its own title, which its caption carries, as `publicationParts` does for one drawn there.
 *  `place` prepares the markup for the page, its pictures as object URLs. Returns how many places were filled. */
export function fillDrawn(root:ParentNode,tag:string,svg:string,place:(html:string)=>string):number{
  let filled=0;
  for(const spot of [...root.querySelectorAll<HTMLElement>(`[data-drawing="${CSS.escape(tag)}"]`)]){
    const inProduct=!!spot.closest('.notes-gallery')&&!!spot.closest('[data-figure="map"]');
    spot.outerHTML=place(inProduct?withoutHeading(svg):svg);filled++;}
  return filled;
}
