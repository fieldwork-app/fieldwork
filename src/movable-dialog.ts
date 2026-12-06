/** A DIALOG MOVED BY ITS TITLE (the practitioner, 2026-11-30, of Credentials beside the detached manual: "We can make
 *  the Credentials dialog draggable to the right such that if I detach the manual I can see them both and use the manual
 *  more effectively to fill up the credentials form"). Dragged as the detached manual is, by pointer; where it was left
 *  is kept for the rest of the tab's life, so reopening it finds it there. Kept on screen: at least a corner stays
 *  reachable to drag it back. */
const placed=new Map<string,{left:number;top:number}>();
export interface Movable {
  /** Place it, kept on screen and remembered as a drag would. */
  moveTo(left:number,top:number):void;
  /** Whether it was placed earlier in this tab, by a drag or by moveTo. */
  placed:boolean;
}
/** WHERE A DRAG MAY START besides the handle: any part of the dialog that is not a control. Asked at each press. */
export type Anywhere=()=>boolean;
const CONTROL='button,a,input,select,textarea,label,summary,[contenteditable]';
export function makeMovable(dialog:HTMLDialogElement,handle:HTMLElement,key:string,anywhere?:Anywhere):Movable{
  // WHERE IT WAS LEFT IS KEPT, and where it is shown is clamped to the window as it is now (PR #14's Copilot review):
  // a window narrowed after a drag left the title, the only way to move it back, off screen behind a modal.
  const show=({left,top}:{left:number;top:number})=>{
    // WHOLLY IN THE WINDOW WHERE IT FITS (the practitioner, Chrome and Safari, 2026-12-05: Credentials over the right
    // edge); where it does not, its top left corner is, so the title can always be reached.
    const box=dialog.getBoundingClientRect();
    const l=Math.max(0,Math.min(left,innerWidth-box.width)),t=Math.max(0,Math.min(top,innerHeight-box.height));
    dialog.style.position='fixed';dialog.style.margin='0';dialog.style.left=`${l}px`;dialog.style.top=`${t}px`;
    return {left:l,top:t};};
  const keep=(left:number,top:number)=>placed.set(key,show({left,top}));
  const at=placed.get(key);if(at)show(at);
  const resized=()=>{const at=placed.get(key);if(at)show(at);};
  addEventListener('resize',resized);
  dialog.addEventListener('close',()=>removeEventListener('resize',resized),{once:true});
  handle.classList.add('dialog-handle');handle.title='Drag to move';
  const drag=(from:HTMLElement,e:PointerEvent)=>{
    // A DRAG IS NOT A SELECTION (Verify on WebKit, 2026-12-03 to 05): WebKit began selecting the words pressed on, and the
    // dialog stopped following the pointer. The press that starts a drag cancels the browser's own.
    e.preventDefault();
    const box=dialog.getBoundingClientRect(),dx=e.clientX-box.left,dy=e.clientY-box.top;
    from.setPointerCapture(e.pointerId);
    from.onpointermove=m=>keep(m.clientX-dx,m.clientY-dy);
    // ENDED HOWEVER IT ENDS (Copilot's review of PR #16): a drag the browser cancels to scroll sends no pointerup, and
    // the dialog went on following the pointer with no button down.
    const end=()=>{from.onpointermove=null;from.onpointerup=null;from.onpointercancel=null;from.onlostpointercapture=null;};
    from.onpointerup=end;from.onpointercancel=end;from.onlostpointercapture=end;
  };
  handle.onpointerdown=e=>{
    if((e.target as HTMLElement).closest('button,a,input,select,textarea'))return;
    drag(handle,e);
  };
  // BY ANY EMPTY PART, where the caller allows it (the practitioner, 2026-12-01: "once the manual is detached, the dialog
  // should become movable"). Not from a control, not from a panel placed inside the dialog, and not from the handle,
  // which has its own.
  if(anywhere)dialog.addEventListener('pointerdown',e=>{
    const target=e.target as HTMLElement;
    if(!anywhere()||handle.contains(target)||target.closest(CONTROL)||target.closest('.manual-float'))return;
    // INSIDE THE DIALOG'S BOX (Copilot's review of PR #16): a press on a modal's backdrop reaches it with the dialog as
    // its target, and dragged it from outside.
    const box=dialog.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)return;
    drag(dialog,e);
  });
  return {moveTo:(left,top)=>keep(left,top),placed:!!at};
}
