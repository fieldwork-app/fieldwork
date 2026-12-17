/** THE ZOOM AND LAYOUT CONTROL STAYS WHERE IT CAN BE REACHED (the practitioner, 2026-12-16, with a photograph of it
 *  at the foot of the canvas: *"Also minor UI update for 0.233 keep that zoom and layout control floating so it does
 *  not disappear."*).
 *
 *  `.canvas-footer` is pinned to the bottom of `.canvas-view`. The studio is taller than an ordinary laptop screen, so
 *  that bottom is 973 px down the page whatever the window is: 73 px below the fold at 1440 x 900, 253 px below at
 *  1280 x 720 (measured 2026-12-16 in Chromium). The control a person reaches for when the canvas is too small to read
 *  was the one control they had to scroll to find, and browser zoom -- which this practitioner reads at -- pushes it
 *  further away.
 *
 *  Why this is script and not CSS: `position:sticky` sticks to the nearest scrollport, and `.canvas-view` is one
 *  because it sets `overflow:hidden`, so a sticky footer sticks to the box it is already pinned inside and nothing
 *  moves. `position:fixed` would solve the reach and break the belonging -- the control would float over the results
 *  panel and the page footer once the canvas had scrolled by. So the offset is computed against the window and applied
 *  inside the canvas, which keeps both: reachable while any of the canvas is in view, and gone with it when it goes. */

/** How far the footer sits from the canvas's top, in canvas pixels.
 *
 *  Normally the canvas's own bottom, less the footer and its margin -- where CSS already puts it. When the canvas's
 *  bottom is below the window's, the window's bottom instead, so the control rides at the foot of the part a person
 *  can see. Never above the canvas's top margin, so a canvas scrolled almost out of view does not push the control
 *  past its own ceiling, and never below where CSS would have it. */
export function footerOffset(at:{canvasTop:number;canvasHeight:number;footerHeight:number;viewportHeight:number;margin:number}):number{
  const {canvasTop,canvasHeight,footerHeight,viewportHeight,margin}=at;
  const atCanvasBottom=canvasHeight-footerHeight-margin;
  const atWindowBottom=viewportHeight-canvasTop-footerHeight-margin;
  return Math.max(margin,Math.min(atCanvasBottom,atWindowBottom));
}

/** Keep one canvas's footer in view. Returns the function that stops it. */
export function pinCanvasFooter(view:HTMLElement,footer:HTMLElement,margin=12):()=>void{
  let frame=0,stopped=false;
  const place=()=>{
    frame=0;
    if(stopped||!view.isConnected||!footer.isConnected)return;
    const box=view.getBoundingClientRect();
    // A CANVAS NOBODY CAN SEE GETS NOTHING MOVED. A hidden view measures zero, and a zero box would drive the control
    // to the top margin, so it would jump when the view came back.
    if(box.height<=0)return;
    const top=footerOffset({canvasTop:box.top,canvasHeight:box.height,
      footerHeight:footer.getBoundingClientRect().height||34,
      viewportHeight:window.innerHeight,margin});
    footer.style.top=`${Math.round(top)}px`;
    footer.style.bottom='auto';
  };
  const schedule=()=>{if(!frame&&!stopped)frame=requestAnimationFrame(place);};
  place();
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  // The canvas moves for reasons of its own as well -- a results panel opening, a tab changing, a window zoom.
  const observer=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(schedule);
  observer?.observe(view);
  observer?.observe(document.documentElement);
  return ()=>{
    stopped=true;
    if(frame)cancelAnimationFrame(frame);
    window.removeEventListener('scroll',schedule);
    window.removeEventListener('resize',schedule);
    observer?.disconnect();
    footer.style.top='';
    footer.style.bottom='';
  };
}
