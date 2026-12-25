/** A GUEST IN A DIALOG GOES BACK TO THE PAGE WHEN THE DIALOG IS REMOVED (cfg-2, 0.237). A panel that must stay usable
 *  while a modal is open -- a worked example's manual, a widget's manual page -- is moved inside the top modal and
 *  back once it closes. Most dialogs are now made when they open and removed when they close (the standard step
 *  dialog, the changelog, Data quality), and one closed and removed in the same step took its guest with it before the
 *  observer that places the guest could move it out: the manual was gone from the page
 *  after Configure... on its step was closed. A guest is marked with data-dialog-guest; when a removed element holds
 *  one, the guest is put back on the page, where the code that placed it finds it again. */
export const DIALOG_GUEST='data-dialog-guest';

export function markDialogGuest(el:HTMLElement):void{el.setAttribute(DIALOG_GUEST,'');}

/** For a MutationObserver on document.body with subtree and childList. */
export function returnDialogGuests(records:readonly MutationRecord[]):void{
  for(const record of records)for(const node of record.removedNodes){
    // A guest removed on its own (a manual closed) is meant to go, so only a guest inside a removed element is returned.
    if(!(node instanceof Element)||node.hasAttribute(DIALOG_GUEST))continue;
    for(const guest of node.querySelectorAll<HTMLElement>(`[${DIALOG_GUEST}]`))
      if(!guest.isConnected)document.body.append(guest);
  }
}
