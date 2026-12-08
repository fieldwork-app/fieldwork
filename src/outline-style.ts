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

/** THE BORDERS BETWEEN AREAS (2026-12-08). The practitioner, on a world map of tasks by country: *"For whole world map
 *  we can keep the country outlines very thin so we can see the colors on small countries."* A border is one width on
 *  every part, so on a small part it covers the fill; the study area's outline under them, on a world map the
 *  coast, is thinned with them. Chosen on the Map; thin is the width each renderer always drew,
 *  and very thin a third of it, on the figure and the interactive map alike. */
export type AreaBorders='thin'|'very-thin';
export const AREA_BORDER_CHOICES:[AreaBorders,string][]=[['thin','Thin'],['very-thin','Very thin']];
export function areaBorderWidth(choice:AreaBorders|undefined,width:number):number{
  return choice==='very-thin'?+(width/3).toFixed(2):width;
}
