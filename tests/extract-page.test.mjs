import test from 'node:test';
import assert from 'node:assert/strict';
import {extractsFor,extractPage,EXTRACT_REGIONS} from '../build/extract-catalogue.js';

/** A PUBLISHED EXTRACT IS REACHED THROUGH ITS REGION'S PAGE (2026-12-03). The practitioner: "Geofabrik download for
 *  street network seems to be not working". Geofabrik had moved every file a folder down, and its old and new
 *  "-latest" addresses both redirect over plain http (checked that day: a 301, then a 307 to http://…-261203.osm.pbf),
 *  which Chrome blocks as an insecure download from an https page. The region's own page is https and lists the
 *  current file, so the link goes there. */
const box=(w,s,e,n)=>({type:'Polygon',coordinates:[[[w,s],[e,s],[e,n],[w,n],[w,s]]]});

test('the Congo extract links to its region page, over https',()=>{
  const [congo,africa]=extractsFor(box(29.0,1.0,30.5,3.0));
  assert.equal(extractPage(congo),'https://download.geofabrik.de/africa/congo-democratic-republic/index.html');
  assert.equal(extractPage(africa),'https://download.geofabrik.de/africa/index.html');
});

test('every region has an https page in its own folder',()=>{
  for(const region of EXTRACT_REGIONS)
    assert.match(extractPage(region),new RegExp(`^https://download\\.geofabrik\\.de/(?:[\\w-]+/)*${region.id}/index\\.html$`),region.id);
});
