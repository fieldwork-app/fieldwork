/** A PASSPHRASE CAN BE SEEN AS IT IS TYPED (id-4, 0.237).
 *
 *  Twelve passphrase and key fields in Credentials, Identity, the encrypted export and the sealed backup showed only
 *  dots, and two of those dialogs ask for a long passphrase twice with no recovery once it is mistyped. Dots cannot be
 *  checked by someone who cannot read small print. Each field gets a Show button beside it, which the person presses;
 *  nothing shows a passphrase on its own.
 *
 *  Shown, the text is kept from the spell checker (a browser's enhanced spell check sends typed text to a service) and
 *  from autocorrect. Closing the dialog hides every field again, since some dialogs are kept between openings. */
export function passphraseShowButtons(root:ParentNode):void{
  for(const field of root.querySelectorAll<HTMLInputElement>('input[type="password"]:not([data-passphrase])')){
    if(!field.id)continue;
    field.dataset.passphrase='';
    field.spellcheck=false;field.setAttribute('autocapitalize','off');field.setAttribute('autocorrect','off');
    const label=root.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(field.id)}"]`)?.textContent?.trim()||'passphrase';
    const show=document.createElement('button');
    show.type='button';show.className='button passphrase-show';show.setAttribute('aria-controls',field.id);
    // THE VISIBLE WORD FIRST IN THE NAME (WCAG 2.5.3): "Show" is said, and which field it shows.
    const set=(shown:boolean)=>{field.type=shown?'text':'password';show.textContent=shown?'Hide':'Show';
      show.setAttribute('aria-pressed',String(shown));show.setAttribute('aria-label',`${shown?'Hide':'Show'} ${label}`);};
    set(false);
    show.onclick=()=>set(field.type==='password');
    const pair=document.createElement('span');pair.className='passphrase-pair';
    field.replaceWith(pair);pair.append(field,show);
    field.closest('dialog')?.addEventListener('close',()=>set(false));
  }
}
