/** A WORKFLOW'S NAME, SHOWN WHOLE UP TO 80 CHARACTERS (the practitioner, 2026-12-15: "We can add ... at 80 characters").
 *  The name field cut a name at 80 without saying so, and the sea-level example's eighth question lost its question mark
 *  that way. The name is now kept whole; where it is shown, a longer one stops at 79 characters and an ellipsis, and the
 *  whole name is its title. */
export const SHOWN_NAME_LENGTH=80;
export const shownName=(name:string):string=>
  [...name].length<=SHOWN_NAME_LENGTH?name:[...name].slice(0,SHOWN_NAME_LENGTH-1).join('').trimEnd()+'…';
