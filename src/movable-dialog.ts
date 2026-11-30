/** A DIALOG MOVED BY ITS TITLE (the practitioner, 2026-11-30, of Credentials beside the detached manual: "We can make
 *  the Credentials dialog draggable to the right such that if I detach the manual I can see them both and use the manual
 *  more effectively to fill up the credentials form"). Dragged as the detached manual is, by pointer; where it was left
 *  is kept for the rest of the tab's life, so reopening it finds it there. Kept on screen: at least a corner stays
 *  reachable to drag it back. */
const placed=new Map<string,{left:number;top:number}>();
export function makeMovable(dialog:HTMLDialogElement,handle:HTMLElement,key:string):void{
  // WHERE IT WAS LEFT IS KEPT, and where it is shown is clamped to the window as it is now (PR #14's Copilot review):
  // a window narrowed after a drag left the title, the only way to move it back, off screen behind a modal.
  const show=({left,top}:{left:number;top:number})=>{
    const l=Math.max(0,Math.min(left,innerWidth-160)),t=Math.max(0,Math.min(top,innerHeight-60));
    dialog.style.position='fixed';dialog.style.margin='0';dialog.style.left=`${l}px`;dialog.style.top=`${t}px`;
    return {left:l,top:t};};
  const keep=(left:number,top:number)=>placed.set(key,show({left,top}));
  const at=placed.get(key);if(at)show(at);
  const resized=()=>{const at=placed.get(key);if(at)show(at);};
  addEventListener('resize',resized);
  dialog.addEventListener('close',()=>removeEventListener('resize',resized),{once:true});
  handle.classList.add('dialog-handle');handle.title='Drag to move';
  handle.onpointerdown=e=>{
    if((e.target as HTMLElement).closest('button,a,input,select,textarea'))return;
    const box=dialog.getBoundingClientRect(),dx=e.clientX-box.left,dy=e.clientY-box.top;
    handle.setPointerCapture(e.pointerId);
    handle.onpointermove=m=>keep(m.clientX-dx,m.clientY-dy);
    handle.onpointerup=()=>{handle.onpointermove=null;handle.onpointerup=null;};
  };
}
