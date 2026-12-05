/** THE COUNTRY OUTLINE, AS THE MAP NEEDS IT (0.216). The practitioner, 2026-12-05: "we should probably provide options
 *  for display - dashed, solid, thick, thin, color, shade. The choice selected by the user depends on basemap used, and
 *  whether map is static or interactive." Chosen on the Map, so two maps of one area can draw it differently; one
 *  drawing for the static and the interactive map. Left alone it is what it always was: grey, dashed, thin, no shade. */
export type OutlineStyle={line?:'dashed'|'solid'|'dotted';width?:'thin'|'medium'|'thick';colour?:string;shade?:boolean};
export const OUTLINE_COLOUR='#8a9a8f';
const WIDTHS={thin:1.2,medium:2,thick:3.5} as const;

export function outlineDrawing(style:OutlineStyle={}):{colour:string;width:number;dash:number[]|null;cap:'butt'|'round';shade:number}{
  const width=WIDTHS[style.width??'thin']??WIDTHS.thin,k=width/WIDTHS.thin;
  const colour=/^#[0-9a-f]{6}$/i.test(style.colour??'')?style.colour!.toLowerCase():OUTLINE_COLOUR;
  const line=style.line??'dashed';
  return {colour,width,
    dash:line==='solid'?null:line==='dotted'?[0,width*2.5]:[6*k,4*k],
    cap:line==='dotted'?'round':'butt',shade:style.shade?0.12:0};
}
