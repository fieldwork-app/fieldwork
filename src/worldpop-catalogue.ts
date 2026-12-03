import catalogue from '../widgets/worldpop-catalogue.json';
import type {BoundaryProvenance} from './types.js';
import {iso3Of,countryName} from './boundary-source.js';

/** WHICH POPULATION RASTER COVERS THIS STUDY AREA.
 *
 *  The same shape as the Geofabrik extract catalogue, and for the same reason: WorldPop serves
 *  neither its index nor its files with an Access-Control-Allow-Origin header, so this
 *  application works out WHICH file and the browser fetches it. Measured 2026-10-22: the server
 *  also ignores a Range request and begins sending the whole file, so partial reads over the
 *  network are not available even in principle -- downloading to this device is the only route,
 *  which is what the raster widget already reads from.
 *
 *  The country comes from the study area's own provenance. A boundary acquired from
 *  geoBoundaries carries `boundaryID` of the form COD-ADM2-63176286, whose first three
 *  characters are the ISO3 WorldPop is keyed by. A polygon somebody drew carries no such claim,
 *  and this returns nothing rather than guessing a country from coordinates: a population
 *  denominator attributed to the wrong country is worse than no denominator. */
export interface PopulationRaster {iso3:string; year:string; url:string; bytes?:number}
interface CatalogueCountry {iso3:string; years:string[]; latest:string; bytes?:number}
const CATALOGUE=catalogue as unknown as {
  takenAt:string; source:string; licence:string; observedBytesPerSecond:number;
  countries:CatalogueCountry[];
  global2:{takenAt:string; release:string; pathPattern:string; listing:string; years:[string,string]; doi:string; citation:string; licence:string; note:string;
    sizesFor:string; countries:{iso3:string; bytes:number}[];
    more:{takenAt:string; listing:string; sizes:string;
      total1km:{pathPattern:string;doi:string;citation:string};
      ageSex100m:{pathPattern:string;allAgesPattern:string;doi:string;citation:string};
      ageSex1km:{pathPattern:string;doi:string;citation:string};
      sexes:{code:string;label:string}[]; ages:{code:string;label:string}[]}}};

export const WORLDPOP_TAKEN=CATALOGUE.takenAt;
export const WORLDPOP_LICENCE=CATALOGUE.licence;
export const WORLDPOP_BYTES_PER_SECOND=CATALOGUE.observedBytesPerSecond;

/** HOW LONG THE PRACTITIONER IS COMMITTING TO, before they commit to it.
 *
 *  The practitioner, 2026-10-23: *"The Worldpop raster download is quite slow, e.g., more than 1
 *  hour for Botswana. We should warn the user to make sure not to shut down or reboot the laptop
 *  during that period."* A warning that says "this is slow" tells them nothing they cannot already
 *  see; the catalogue holds every file's size, so it can say how long THIS one takes. Botswana is
 *  293 MB and an hour. The Democratic Republic of the Congo, which is the country being asked
 *  about this month, is 1.18 GB -- about four hours, and nothing in the panel said so.
 *
 *  Rounded coarsely on purpose. The rate is one observation on one link, so minutes of precision
 *  would be false precision about a number that could be out by a factor of two. */
export const downloadWait=(bytes:number):string=>{
  const minutes=bytes/WORLDPOP_BYTES_PER_SECOND/60;
  if(minutes<90)return `${Math.max(5,Math.round(minutes/5)*5)} minutes`;
  const hours=minutes/60;
  return `${hours<3?hours.toFixed(1):Math.round(hours)} hours`;
};

export const fileFor=(iso3:string,year:string):string=>
  `https://data.worldpop.org/GIS/Population/Global_2000_2020/${year}/${iso3}/${iso3.toLowerCase()}_ppp_${year}.tif`;

export {iso3Of} from './boundary-source.js';

/** Every year published for a country, newest first. */
export function populationRastersForCountry(iso3:string|null):PopulationRaster[]{
  if(!iso3)return [];
  const country=CATALOGUE.countries.find(c=>c.iso3===iso3);
  if(!country)return [];
  return [...country.years].reverse().map(year=>({
    iso3,year,url:fileFor(iso3,year),
    ...(year===country.latest&&country.bytes?{bytes:country.bytes}:{}),
  }));
}

/** The same, for a study area that states which country it is in. */
export const populationRastersFor=(provenance?:BoundaryProvenance|null):PopulationRaster[]=>
  populationRastersForCountry(iso3Of(provenance));

/** WHICH RELEASE (the practitioner, 2026-11-11: WorldPop "not tied to specific countries and release should still be
 *  customizable to match years required by any project"). Global1 is 2000–2020, unconstrained; Global2 R2025A is
 *  2015–2030, constrained, for the 242 countries whose folder holds a 100 m total (listed 2026-11-11). Every year of a
 *  release is offered; none is chosen for the project. */
export type WorldPopRelease='global1'|'global2';
const G2=CATALOGUE.global2;
export const GLOBAL2={release:G2.release,first:G2.years[0],last:G2.years[1],doi:G2.doi,citation:G2.citation,
  licence:G2.licence,note:G2.note,takenAt:G2.takenAt,listing:G2.listing,sizesFor:G2.sizesFor};
/** WHICH GLOBAL2 FILE (0.212 item 3): the total, or one sex and age group; at 100 m or 1 km. The age-and-sex files are
 *  WorldPop's own groups, under 1, 1 to 4, then five years to 90 and over, for both sexes, females or males; and, at
 *  100 m only, each sex of all ages. Read from WorldPop's listing, 2026-12-02. */
export interface Global2Kind {what:'total'|'ageSex'; resolution:'100m'|'1km'; sex?:'t'|'f'|'m'; age?:string}
export const GLOBAL2_TOTAL:Global2Kind={what:'total',resolution:'100m'};
const MORE=G2.more;
export const GLOBAL2_SEXES=MORE.sexes,GLOBAL2_AGES=MORE.ages,GLOBAL2_MORE={takenAt:MORE.takenAt,listing:MORE.listing,sizes:MORE.sizes};
const fill=(pattern:string,iso3:string,year:string,extra:Record<string,string>={})=>{
  let out=pattern.replaceAll('{year}',year).replaceAll('{ISO3}',iso3).replaceAll('{iso3}',iso3.toLowerCase());
  for(const [k,v] of Object.entries(extra))out=out.replaceAll(`{${k}}`,v);
  return out;};
/** The dataset a kind of file belongs to: its DOI and citation. */
export function global2Dataset(kind:Global2Kind):{doi:string;citation:string}{
  if(kind.what==='total')return kind.resolution==='1km'?MORE.total1km:{doi:G2.doi,citation:G2.citation};
  return kind.resolution==='1km'?MORE.ageSex1km:MORE.ageSex100m;
}
/** Built from the catalogue's own patterns, so a later release is a change to the catalogue, not to this code. */
export function global2FileFor(iso3:string,year:string,kind:Global2Kind=GLOBAL2_TOTAL):string{
  if(kind.what==='total')return fill(kind.resolution==='1km'?MORE.total1km.pathPattern:G2.pathPattern,iso3,year);
  const sex=kind.sex??'t',age=kind.age??'all';
  if(age==='all'){
    if(kind.resolution!=='100m'||sex==='t')throw new Error('Each sex of all ages is published only at 100 m, for females and for males; the total of both is the population file.');
    return fill(MORE.ageSex100m.allAgesPattern,iso3,year,{SEX:sex.toUpperCase()});
  }
  if(!MORE.ages.some(a=>a.code===age))throw new Error(`WorldPop publishes no age group ${age}.`);
  return fill(kind.resolution==='1km'?MORE.ageSex1km.pathPattern:MORE.ageSex100m.pathPattern,iso3,year,{sex,age});
}
/** Every Global2 year for a country, newest first. The size is known only for the 100 m total, the 2025 file's, said as
 *  that year's. */
export function global2RastersForCountry(iso3:string|null,kind:Global2Kind=GLOBAL2_TOTAL):PopulationRaster[]{
  const country=iso3?G2.countries.find(c=>c.iso3===iso3):undefined;
  if(!country)return [];
  const years:string[]=[];for(let y=Number(G2.years[1]);y>=Number(G2.years[0]);y--)years.push(String(y));
  const sized=kind.what==='total'&&kind.resolution==='100m';
  return years.map(year=>({iso3:country.iso3,year,url:global2FileFor(country.iso3,year,kind),
    ...(sized&&year===G2.sizesFor?{bytes:country.bytes}:{})}));
}
/** What a kind of file holds, in words: "females under 1", "males of all ages", "all ages". */
export function global2What(kind:Global2Kind):string{
  if(kind.what==='total')return 'all ages';
  const sex=MORE.sexes.find(s=>s.code===(kind.sex??'t'))!.label;
  return kind.age==='all'||kind.age===undefined?`${sex} of all ages`:`${sex} ${MORE.ages.find(a=>a.code===kind.age)?.label??kind.age}`;
}
/** A Global2 file's kind, from its name; undefined for any other name. */
export function global2KindOf(name:string):{iso3:string;year:string;kind:Global2Kind}|undefined{
  const m=/^([a-z]{3})_(?:pop|([tmf])_(\d{2})|T_([FM]))_(\d{4})_CN_(100m|1km)_R2025A(?:_UA)?_v1\.tif$/i.exec(name);
  if(!m)return undefined;
  const [,iso,sex,age,allSex,year,res]=m;
  const resolution=res!.toLowerCase()==='1km'?'1km' as const:'100m' as const;
  const kind:Global2Kind=sex?{what:'ageSex',resolution,sex:sex.toLowerCase() as 't'|'f'|'m',age}
    :allSex?{what:'ageSex',resolution,sex:allSex.toLowerCase() as 'f'|'m',age:'all'}:{what:'total',resolution};
  return {iso3:iso!.toUpperCase(),year:year!,kind};
}
export const worldPopRastersForCountry=(iso3:string|null,release:WorldPopRelease,kind:Global2Kind=GLOBAL2_TOTAL):PopulationRaster[]=>
  release==='global2'?global2RastersForCountry(iso3,kind):populationRastersForCountry(iso3);

/** WHICH WORLDPOP FILE THIS IS, from its name, and its source record (2026-11-13). The file Fieldwork pointed the
 *  practitioner to is named by the catalogue; chosen from disk under that name, it is that file, and what WorldPop says about
 *  it is filled in for the practitioner to keep or change. WorldPop's GeoTIFFs do not carry their units. */
export function worldPopRecordFor(filename:string):import('./raster-provenance.js').RasterProvenance|undefined{
  const base=filename.split('/').pop()!;
  // GLOBAL2 BY ITS NAME: totals and age and sex, 100 m and 1 km, each with its own dataset (0.212 item 3).
  const g2=global2KindOf(base);
  if(g2&&G2.countries.some(c=>c.iso3===g2.iso3)&&Number(g2.year)>=Number(G2.years[0])&&Number(g2.year)<=Number(G2.years[1])){
    const {doi,citation}=global2Dataset(g2.kind),res=g2.kind.resolution==='1km'?'1 km':'100 m';
    return {title:`${countryName(g2.iso3)} population, ${g2.year}, ${g2.kind.what==='total'?'':`${global2What(g2.kind)}, `}WorldPop Global2 ${G2.release}, constrained, ${res}`,
      provider:'WorldPop - University of Southampton',downloadURL:global2FileFor(g2.iso3,g2.year,g2.kind),
      identifier:doi,citation,license:G2.licence,temporalCoverage:g2.year,units:'people per pixel'};
  }
  const name=base.toLowerCase();
  for(const c of CATALOGUE.countries)
    for(const r of populationRastersForCountry(c.iso3))
      if(r.url.split('/').pop()!.toLowerCase()===name)
        return {title:`${countryName(c.iso3)} population, ${r.year}, WorldPop Global1, unconstrained, 100 m`,
          provider:'WorldPop - University of Southampton',downloadURL:r.url,license:CATALOGUE.licence,
          temporalCoverage:r.year,units:'people per pixel'};
  return undefined;
}
