import {test} from 'node:test';
import assert from 'node:assert/strict';
import {roadRoute} from '../src/modules/routing.js';
test('route sends lon/lat to OSRM, converts geometry to Leaflet and returns metrics',async()=>{const r=await roadRoute([[38,-9],[39,-8]],async url=>{assert.match(url,/-9,38;-8,39/);return {ok:true,json:async()=>({code:'Ok',routes:[{distance:1200,duration:90,geometry:{type:'LineString',coordinates:[[-9,38],[-8.9,38.1],[-8,39]]},legs:[]}]})}});assert.deepEqual(r.coordinates,[[38,-9],[38.1,-8.9],[39,-8]]);assert.equal(r.distance,1200);});
test('invalid route or failure is rejected, not drawn as a fake line',async()=>{await assert.rejects(roadRoute([[0,0]]),{status:400});await assert.rejects(roadRoute([[0,0],[1,1]],async()=>({ok:false})),{status:503});});
