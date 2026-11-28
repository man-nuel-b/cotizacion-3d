import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultWallAssembly, sanitizeWallAssemblies, WALL_LAYER_OPTIONS, wallAssemblyTakeoff } from '../wall-assembly.js';
import { computeWallTakeoff } from '../construction-integrity.js';
const good={A:[
  {role:'exterior',code:'P59',thicknessMm:19},
  {role:'structure',code:'P10',thicknessMm:60},
  {role:'insulation',code:'P21',thicknessMm:50},
  {role:'barrier',code:'BV-PE200',thicknessMm:.2},
  {role:'interior',code:'P30',thicknessMm:15}
]};
test('V4.21: cinco capas ordenadas y espesor total editable',()=>{
  const a=sanitizeWallAssemblies(good);
  assert.deepEqual(a.A.map(x=>x.role),['exterior','structure','insulation','barrier','interior']);
  assert.equal(a.A.reduce((n,l)=>n+l.thicknessMm,0),144.2);
  assert.deepEqual(sanitizeWallAssemblies(undefined),defaultWallAssembly());
  assert.equal(WALL_LAYER_OPTIONS.insulation.some(x=>x[0]==='P21'),true);
});
test('V4.21: cubicación de pared neta resta ventana y NO duplica acabado exterior/interior',()=>{
  const state={L:6,W:2.4,H:2.5,
    openings:[{face:'A',u:2,v:1,w:1,h:1,type:'window'}],
    sharedWalls:[],partitions:[],interiorDoors:[],
    finishes:{walls:{A:'P59',B:null,C:null,D:null},interiorWalls:{A:'P30',B:null,C:null,D:null},
      exteriorZones:[],wallAssemblies:sanitizeWallAssemblies(good)}};
  const t=computeWallTakeoff(state);
  assert.equal(t.walls.A.netAreaM2,14);
  assert.equal(t.wallAssemblies.faces.A.totalThicknessMm,144.2);
  assert.equal(t.wallAssemblies.byCodeM2.P10,14);
  assert.equal(t.wallAssemblies.byCodeM2.P21,14);
  assert.equal(t.wallAssemblies.byCodeM2.P30,undefined);
  assert.equal(t.wallAssemblies.byCodeM2.P59,undefined);
  assert.equal(t.wallAssemblies.byCodeVolumeM3.P10,.84);
});
test('V4.21: códigos incompatibles, capas repetidas y espesores imposibles rechazados',()=>{
  assert.throws(()=>sanitizeWallAssemblies({A:[{role:'insulation',code:'P59',thicknessMm:50}]}),/incompatible/);
  assert.throws(()=>sanitizeWallAssemblies({A:[good.A[1],good.A[1]]}),/ya tiene/);
  assert.throws(()=>sanitizeWallAssemblies({A:[{role:'structure',code:'P10',thicknessMm:300}]}),/inválido/);
  assert.throws(()=>sanitizeWallAssemblies({A:[{role:'structure',code:'P10',thicknessMm:240},{role:'insulation',code:'P20',thicknessMm:100}]}),/320/);
});
