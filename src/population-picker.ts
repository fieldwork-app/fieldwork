/** THE POPULATION PICKER, in Raster input's Configure… (out of app.ts, 2026-12-02): which file to download for the study
 *  area's country, from WorldPop Global2 or Global1, GRID3 or GHS-POP. Global2 offers all ages, or one sex and age
 *  group, at 100 m or 1 km (0.212 item 3). The browser downloads the file; the step reads what it is given. */
import type {Escape} from './types.js';
import type {RasterProvenance} from './raster-provenance.js';
import {GHS_CITATION,GHS_EPOCHS,GHS_LICENCE,GHS_NOTE,GHS_PROJECTED,ghsUrl} from './ghs-pop.js';
import {grid3RasterFor,GRID3_CITATION,GRID3_COUNTRIES,GRID3_LICENCE,GRID3_NOTE,GRID3_PRODUCT,GRID3_TAKEN} from './grid3-catalogue.js';
import {COUNTRIES,countryName} from './boundary-source.js';
import {worldPopRastersForCountry,GLOBAL2,GLOBAL2_TOTAL,GLOBAL2_SEXES,GLOBAL2_AGES,GLOBAL2_MORE,global2Dataset,global2KindOf,global2What,
  WORLDPOP_LICENCE,WORLDPOP_TAKEN,WORLDPOP_BYTES_PER_SECOND,downloadWait,type Global2Kind} from './worldpop-catalogue.js';

export interface PopulationPickerContext {
  esc:Escape;
  /** The study area's country, where it states exactly one. */
  stated:string|null;
  /** Every country the study area states. */
  upstream:string[];
  country:string;
  year?:string;
  /** What the step already holds, so the picker starts there. */
  held?:RasterProvenance;
  /** A country chosen here, kept on the study area where it states none. */
  keepCountry:(iso3:string)=>void;
}

export function populationPicker(ctx:PopulationPickerContext):{html:()=>string;wire:(block:HTMLElement)=>void}{
  const {esc,stated,upstream}=ctx;
  let country=ctx.country;
  // WHICH SOURCE (TODO 24, 2026-11-11): WorldPop for every country, GRID3's 2025 estimates for sub-Saharan Africa. A choice
  // of which file to download, not a setting the step keeps: the raster read records the file it was given.
  let ghsEpoch='2020';
  let popSource:'worldpop'|'worldpop1'|'grid3'|'ghs'=grid3RasterFor(country||null)&&!worldPopRastersForCountry(country||null,'global2').length?'grid3':'worldpop';
  const release=()=>popSource==='worldpop1'?'global1' as const:'global2' as const;
  // WHICH GLOBAL2 FILE (0.212 item 3): all ages, or one sex and age group; 100 m or 1 km.
  let kind:Global2Kind={...GLOBAL2_TOTAL};
  const rastersNow=()=>worldPopRastersForCountry(country||null,release(),release()==='global2'?kind:GLOBAL2_TOTAL);
  const thisYear=String(new Date().getFullYear());
  let popYear=ctx.year;
  // WHAT THE STEP ALREADY HOLDS, where it holds a window: the picker starts at that source and year, not at WorldPop's
  // newest, which titled a GRID3 2025 step "Population (WorldPop)" and offered 2026 (the population example, 2026-11-23).
  const held=ctx.held,heldURL=held?.downloadURL??'';
  if(/GRID3_SSA/i.test(heldURL))popSource='grid3';
  else if(/\/Global_2015_2030\//.test(heldURL)){popSource='worldpop';popYear??=/\/(\d{4})\/[A-Z]{3}\//.exec(heldURL)?.[1];
    const k=global2KindOf(heldURL.split('/').pop()??'');if(k)kind=k.kind;}
  else if(/\/Global_2000_2020\//.test(heldURL)){popSource='worldpop1';popYear??=/\/(\d{4})\/[A-Z]{3}\//.exec(heldURL)?.[1];}
  else if(/^GHS-POP/.test(held?.title??'')){popSource='ghs';const epoch=held?.temporalCoverage??/(?:^|,\s*)(\d{4})(?:,|$)/.exec(held?.title??'')?.[1];
    if(epoch&&GHS_EPOCHS.includes(epoch as never))ghsEpoch=epoch;}
  const yearNow=()=>{const r=rastersNow();return r.find(x=>x.year===popYear)?.year??r.find(x=>x.year===thisYear)?.year??r[0]?.year??'';};
  const grid3Link=()=>{const r=grid3RasterFor(country||null);
    if(!r)return `<p class="muted">GRID3 publishes no estimate for ${esc(countryName(country))}: its ${GRID3_COUNTRIES} countries are in sub-Saharan Africa.</p>`;
    return `<a class="button" id="population-download" href="${esc(r.url)}" download target="_blank" rel="noopener noreferrer">`
      +`↓ ${esc(r.iso3)} · 2025${r.bytes?` · ${(r.bytes/1e6).toFixed(1)} MB`:''}</a>`
      +`<p class="muted">${r.bytes?`About ${esc(downloadWait(r.bytes))} at the one speed measured here, ${(WORLDPOP_BYTES_PER_SECOND/1e3).toFixed(0)} kB/s. `:''}`
      +`Your browser downloads it from data.worldpop.org, which sends no CORS header. Then choose the downloaded file below. `
      +`${esc(GRID3_PRODUCT)}. ${esc(GRID3_NOTE)} ${esc(GRID3_LICENCE)} Cite: ${esc(GRID3_CITATION)}. Catalogue of ${esc(GRID3_TAKEN)}.</p>`;};
  const linkFor=(year:string)=>{const rasters=rastersNow(),r=rasters.find(x=>x.year===year)??rasters[0]!,g2=release()==='global2';
    return `<a class="button" id="population-download" href="${esc(r.url)}" download target="_blank" rel="noopener noreferrer">`
      +`↓ ${esc(r.iso3)} · ${esc(r.year)}${r.bytes?` · ${(r.bytes/1e6).toFixed(0)} MB`:''}</a>`
      +`<p class="muted">${r.bytes?`About ${esc(downloadWait(r.bytes))} at the one speed measured here, ${(WORLDPOP_BYTES_PER_SECOND/1e3).toFixed(0)} kB/s. `:''}`
      +`Keep the laptop awake: the host ignores resume requests, so an interrupted download starts again from zero. Your browser `
      +`downloads it from data.worldpop.org, which sends no CORS header. Then choose the downloaded file below. `
      +(g2?`Global2 ${esc(GLOBAL2.release)}, ${esc(global2What(kind))}, ${kind.resolution==='1km'?'1 km':'100 m'}. ${esc(GLOBAL2.note)} ${esc(GLOBAL2.licence)} Cite: ${esc(global2Dataset(kind).citation)}.${r.bytes?'':` ${esc(GLOBAL2_MORE.sizes)}`} <a href="${esc(GLOBAL2.listing)}" target="_blank" rel="noopener noreferrer">WorldPop’s listing</a>, as read on ${esc(GLOBAL2.takenAt)}.</p>`
        :`Global1, unconstrained population, 100 m. ${esc(WORLDPOP_LICENCE)} Catalogue of ${esc(WORLDPOP_TAKEN)}.</p>`);};
  const kindPick=()=>{
    const ages=kind.what==='ageSex';
    return `<label class="field-label" for="population-what">What to download</label><select id="population-what">`
      +`<option value="total" ${ages?'':'selected'}>Everyone, all ages</option><option value="ageSex" ${ages?'selected':''}>One sex and age group</option></select>`
      +(ages?`<label class="field-label" for="population-sex">Sex</label><select id="population-sex">`
        +GLOBAL2_SEXES.map(x=>`<option value="${x.code}" ${x.code===(kind.sex??'t')?'selected':''}>${esc(x.label)}</option>`).join('')+`</select>`
        +`<label class="field-label" for="population-age">Age</label><select id="population-age">`
        +(kind.sex!=='t'&&kind.resolution==='100m'?`<option value="all" ${kind.age==='all'?'selected':''}>all ages</option>`:'')
        +GLOBAL2_AGES.map(a=>`<option value="${a.code}" ${a.code===kind.age?'selected':''}>${esc(a.label)}</option>`).join('')+`</select>`:'')
      +`<label class="field-label" for="population-resolution">Resolution</label><select id="population-resolution">`
      +`<option value="100m" ${kind.resolution==='100m'?'selected':''}>100 m</option><option value="1km" ${kind.resolution==='1km'?'selected':''}>1 km</option></select>`;
  };
  const populationHtml=()=>{
    const rasters=rastersNow();
    // ACROSS A BORDER (experiment 204): the area's countries are the choice, and the limit is said. One file is read.
    const several=upstream.length>1;
    const ask=stated?'':(several?`<p class="muted">The study area lies in ${upstream.map(c=>esc(countryName(c))).join(' and ')}. Each source `
        +`publishes one file per country, and this step reads one: the part of the area in the other ${upstream.length>2?'countries':'country'} `
        +`will have no population from it.</p>`:'')
      +`<label class="field-label" for="population-country">${several?'Whose file to download':'The study area’s country'}</label>`
      +`<select id="population-country"><option value="" ${country?'':'selected'}>Choose a country…</option>`
      +(several?COUNTRIES.filter(c=>upstream.includes(c.iso)):COUNTRIES).map(c=>`<option value="${c.iso}" ${c.iso===country?'selected':''}>${esc(c.name)} (${c.iso})</option>`).join('')
      +`</select>`+(several?'':`<p class="muted">Kept on the study area, which states it once for every step that needs it.</p>`);
    const sourcePick=`<label class="field-label" for="population-source">Population source</label><select id="population-source">`
      +`<option value="worldpop" ${popSource==='worldpop'?'selected':''}>WorldPop Global2 ${esc(GLOBAL2.release)} · every country, ${GLOBAL2.first}–${GLOBAL2.last}</option>`
      +`<option value="worldpop1" ${popSource==='worldpop1'?'selected':''}>WorldPop Global1 · every country, 2000–2020</option>`
      +`<option value="grid3" ${popSource==='grid3'?'selected':''}>GRID3 · sub-Saharan Africa, 2025</option>`
      +`<option value="ghs" ${popSource==='ghs'?'selected':''}>GHS-POP (JRC) · every country, 1975–2030, read for the area only</option></select>`;
    // GHS-POP NEEDS NO COUNTRY: one grid of the world, read for the study area's window by HTTP range.
    if(popSource==='ghs')return `<h3>Population (GHS-POP)</h3>`+sourcePick
      +`<label class="field-label" for="ghs-epoch">Year</label><select id="ghs-epoch">`
      +GHS_EPOCHS.map(e=>`<option value="${e}" ${e===ghsEpoch?'selected':''}>${e}${GHS_PROJECTED.has(e)?' (projected)':''}</option>`).join('')+`</select>`
      +`<p><button type="button" class="button" id="ghs-read">Read the ${ghsEpoch} window from JRC's copy</button></p>`
      +`<p class="muted">Reads only the part of the 12 GB global grid that covers the study area, from JRC's copy on Amazon Web Services; `
      +`nothing is downloaded first. The area read is sent to that server. ${esc(GHS_NOTE)} ${esc(GHS_LICENCE)} Cite: ${esc(GHS_CITATION)}.</p>`;
    return `<h3>Population (${popSource==='grid3'?'GRID3':'WorldPop'})${country?` for ${esc(countryName(country))}`:''}</h3>`
      +(stated?`<p class="muted">The country is the study area’s.</p>`:ask)+sourcePick
      +(popSource==='worldpop'?kindPick():'')
      +(!country?'':popSource==='grid3'?`<div class="extract-links" id="population-link">${grid3Link()}</div>`:rasters.length
        ?`<label class="field-label" for="population-year">Year</label><select id="population-year">`
          +rasters.map(r=>`<option value="${r.year}" ${r.year===yearNow()?'selected':''}>${r.year}</option>`).join('')
          +`</select><div class="extract-links" id="population-link">${linkFor(yearNow())}</div>`
        :`<p class="muted">No WorldPop raster is listed for ${esc(countryName(country))}.</p>`);
  };
  const wirePopulation=(block:HTMLElement)=>{
    const chosen=block.querySelector<HTMLSelectElement>('#population-source');
    if(chosen)chosen.onchange=()=>{popSource=chosen.value==='grid3'?'grid3':chosen.value==='ghs'?'ghs':chosen.value==='worldpop1'?'worldpop1':'worldpop';block.innerHTML=populationHtml();wirePopulation(block);};
    const epoch=block.querySelector<HTMLSelectElement>('#ghs-epoch');
    if(epoch)epoch.onchange=()=>{ghsEpoch=epoch.value;block.innerHTML=populationHtml();wirePopulation(block);};
    // The URL path does the read: the address put where a person would type it, and read as they would.
    block.querySelector<HTMLButtonElement>('#ghs-read')?.addEventListener('click',()=>{const dialog=block.closest('dialog');
      const field=dialog?.querySelector<HTMLInputElement>('#raster-url'),read=dialog?.querySelector<HTMLButtonElement>('#raster-url-read');
      if(!field||!read)return;field.value=ghsUrl(ghsEpoch);field.closest('details')?.setAttribute('open','');read.click();});
    const redraw=()=>{block.innerHTML=populationHtml();wirePopulation(block);};
    // A CHOICE THAT NAMES NO FILE IS MOVED TO ONE THAT DOES: all ages of both sexes is the population file; each sex of
    // all ages exists only at 100 m.
    const settle=()=>{if(kind.what==='ageSex'){kind.sex??='t';kind.age??='00';
      if(kind.age==='all'&&(kind.sex==='t'||kind.resolution!=='100m'))kind.age='00';}};
    const what=block.querySelector<HTMLSelectElement>('#population-what');
    if(what)what.onchange=()=>{kind=what.value==='ageSex'?{what:'ageSex',resolution:kind.resolution,sex:'t',age:'00'}:{what:'total',resolution:kind.resolution};redraw();};
    const sex=block.querySelector<HTMLSelectElement>('#population-sex');
    if(sex)sex.onchange=()=>{kind={...kind,sex:sex.value as 't'|'f'|'m'};settle();redraw();};
    const age=block.querySelector<HTMLSelectElement>('#population-age');
    if(age)age.onchange=()=>{kind={...kind,age:age.value};settle();redraw();};
    const resolution=block.querySelector<HTMLSelectElement>('#population-resolution');
    if(resolution)resolution.onchange=()=>{kind={...kind,resolution:resolution.value==='1km'?'1km':'100m'};settle();redraw();};
    const year=block.querySelector<HTMLSelectElement>('#population-year');
    if(year)year.onchange=()=>{popYear=year.value;block.querySelector('#population-link')!.innerHTML=linkFor(year.value);};
    const pick=block.querySelector<HTMLSelectElement>('#population-country');
    if(pick)pick.onchange=()=>{
      country=pick.value;
      ctx.keepCountry(country);
      block.innerHTML=populationHtml();wirePopulation(block);
    };
  };
  return {html:populationHtml,wire:wirePopulation};
}
