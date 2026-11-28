import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG_BY_CODE } from '../container-catalog.js';
import { CEILING_INTERIOR_CODES, isCeilingInteriorFinish, ceilingFinishTakeoff } from '../ceiling-interior.js';
import { computeWallTakeoff } from '../construction-integrity.js';

test('V4.21.1: selector del cielo admite solamente sistemas interiores', () => {
  assert.ok(CEILING_INTERIOR_CODES.includes('P16'));
  for (const code of ['P30','P31','P32','P33','P34','P35','P46']) {
    assert.ok(isCeilingInteriorFinish(code), code);
    assert.equal(CATALOG_BY_CODE[code].mode,'wall-interior-finish');
  }
  for (const code of ['P50','P52','P54','P55','P59','P36','P37']) {
    assert.equal(isCeilingInteriorFinish(code),false,code);
  }
  assert.equal(isCeilingInteriorFinish(null),false);
});

test('V4.21.1: cielo interior se mide por m² independiente de fachadas exteriores', () => {
  const state={L:6,W:2.4,H:2.5,openings:[],partitions:[],interiorDoors:[],sharedWalls:[],
    finishes:{ceiling:'P30',walls:{A:'P54',B:null,C:null,D:null},
      interiorWalls:{A:null,B:null,C:null,D:null},exteriorZones:[]}};
  const t=computeWallTakeoff(state);
  assert.equal(t.ceilingInterior.code,'P30');
  assert.ok(Math.abs(t.ceilingInterior.areaM2-14.4)<1e-8);
  assert.ok(Math.abs(t.ceilingInterior.byCodeM2.P30-14.4)<1e-8);
  assert.equal(t.walls.A.exteriorLiningCode,'P54');
  assert.equal(t.walls.A.exteriorLiningAreaM2,15);
  assert.equal(t.exteriorFinishByCodeM2.P30,undefined);
  assert.deepEqual(ceilingFinishTakeoff({...state,finishes:{...state.finishes,ceiling:null}},14.4).byCodeM2,{});
});
