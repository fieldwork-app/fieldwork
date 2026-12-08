/** THE WORLD'S COUNTRIES AS A TABLE (2026-12-08). The practitioner: *"a country name spell checker and ISO 2 and ISO 3
 *  country code mapper"*. Fieldwork already holds every country its sources name, with both ISO 3166-1 codes
 *  (ontology/country-names.json, asked for on 2026-11-13 after "South Korea" found no country). Read as a table, a column
 *  of names can be related to it, allowing for spelling, and given its codes: no matcher of its own, Relate's.
 *
 *  ONE ROW PER NAME, not per country: Côte d'Ivoire is "Ivory Coast" to UN M49, and a table may use either, so each is a
 *  row carrying the same codes. Names that differ only in capitals ("eSwatini", "Eswatini") are one name, written as the
 *  first source writes it, because two rows a match cannot tell apart would make every such match ambiguous. Former
 *  names (Burma, Swaziland) are not here: no bundled source gives them, so they are not found, never guessed. */
import countryNames from '../ontology/country-names.json';

interface Country {iso3:string; iso2?:string; names:Record<string,string>}
const SOURCES:[string,string][]=[['geoboundaries','geoBoundaries'],['natural-earth','Natural Earth'],['un-m49','UN M49']];

export const COUNTRY_TABLE_COLUMNS=['name','iso3','iso2','named_by'] as const;

export function countryTableRows():Record<(typeof COUNTRY_TABLE_COLUMNS)[number],string>[]{
  const rows:Record<(typeof COUNTRY_TABLE_COLUMNS)[number],string>[]=[];
  for(const c of (countryNames as {countries:Country[]}).countries){
    const byName=new Map<string,{name:string;by:string[]}>();
    for(const [key,said] of SOURCES){const name=c.names[key]?.trim();if(!name)continue;
      const fold=name.normalize('NFKC').toLowerCase(),held=byName.get(fold);
      if(held)held.by.push(said);else byName.set(fold,{name,by:[said]});}
    for(const {name,by} of byName.values())rows.push({name,iso3:c.iso3,iso2:c.iso2??'',named_by:by.join(', ')});
  }
  return rows;
}

const cell=(v:string)=>/[",\n]/.test(v)?`"${v.replace(/"/g,'""')}"`:v;
export function countryTableCsv():string{
  return [COUNTRY_TABLE_COLUMNS.join(','),...countryTableRows().map(r=>COUNTRY_TABLE_COLUMNS.map(k=>cell(r[k])).join(','))].join('\n')+'\n';
}

/** Where the names and codes come from, as the country table states its sources. */
export const COUNTRY_TABLE_PROVENANCE={
  what:'The world’s countries: each name a source gives a country, with its ISO 3166-1 alpha-3 and alpha-2 codes',
  source:'Fieldwork’s country table (ontology/country-names.json), from geoBoundaries gbOpen ADM0, Natural Earth 1:110m '
    +'Admin 0 5.1.2, and ISO 3166-1 codes with UN M49 names as packaged by datasets/country-codes',
  licence:'unstated',
  note:'Natural Earth is public domain; the datasets/country-codes package is ODC-PDDL-1.0 for its maintainers’ own work, '
    +'and the UN M49 names’ terms were not checked; geoBoundaries’ names travel with each country’s own licence.',
};
