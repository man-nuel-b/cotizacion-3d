import test from 'node:test';
import assert from 'node:assert/strict';
import { electricalPointWorld, sanitizeElectricalConfig } from '../electrical-project-config.js';
import { defaultElectricalRoute, sanitizeElectricalRoutes, summarizeElectricalRoutes, polylineLength } from '../electrical-routes.js';

const dimensions={L:6,W:2.4,H:2.5,partitions:[],interiorDoors:[]};
const target={id:'el-1',type:'outlet',face:'A',u:2,v:.4};
const config={profile:'estandar',rooms:1,show:true,points:[target]};
const suggested={id:'route-1',pointId:'el-1',circuitId:'C1',conductorCount:3,waypoints:null};
test('V4.20: ruta por cielo calcula ducto y conductores a partir de polilínea 3D',()=>{
  const checked=sanitizeElectricalRoutes([suggested],[target],dimensions,electricalPointWorld);
  assert.equal(checked.length,1);
  const result=summarizeElectricalRoutes(checked,[target],dimensions,electricalPointWorld);
  assert.ok(result.conduitM>2);
  assert.equal(result.cableM,Math.round(result.conduitM*3000)/1000);
  assert.equal(result.unroutedPoints,0);
  assert.equal(result.byCircuit.C1.points,1);
  assert.equal(result.items[0].polyline.length,5);
});
test('V4.20: vértices manuales cambian longitud sin generar valores ficticios',()=>{
  const route={...suggested,waypoints:[{x:-1,y:2.3,z:-.4},{x:1,y:2.3,z:.4}]};
  assert.equal(sanitizeElectricalRoutes([route],[target],dimensions,electricalPointWorld).length,1);
  const fromReal=summarizeElectricalRoutes([route],[target],dimensions,electricalPointWorld);
  assert.ok(fromReal.conduitM>0);
  assert.equal(fromReal.cableM,Math.round(fromReal.conduitM*3000)/1000);
  assert.equal(polylineLength([[0,0,0],[3,4,0]]),5);
});
test('V4.20: importación rechaza superposiciones de ruta, destino inválido y vértices exteriores',()=>{
  const invalid=[{...suggested,id:'route-2'}];
  assert.throws(()=>sanitizeElectricalRoutes([suggested,...invalid],[target],dimensions,electricalPointWorld),/inválidos/);
  assert.throws(()=>sanitizeElectricalRoutes([{...suggested,pointId:'el-99'}],[target],dimensions,electricalPointWorld),/inexistente/);
  assert.throws(()=>sanitizeElectricalRoutes([{...suggested,circuitId:'XYZ'}],[target],dimensions,electricalPointWorld),/inválidos/);
  assert.throws(()=>sanitizeElectricalRoutes([{...suggested,waypoints:[{x:50,y:1,z:0}]}],[target],dimensions,electricalPointWorld),/fuera/);
  assert.throws(()=>sanitizeElectricalRoutes([{...suggested,conductorCount:0}],[target],dimensions,electricalPointWorld),/inválidos/);
});
test('V4.20: rutas persisten sin alterar proyectos eléctricos antiguos',()=>{
  const old=sanitizeElectricalConfig(config,dimensions);
  assert.deepEqual(old,config);
  const full=sanitizeElectricalConfig({...config,routes:[suggested]},dimensions);
  assert.equal(full.routes.length,1);
  assert.deepEqual(sanitizeElectricalConfig(JSON.parse(JSON.stringify(full)),dimensions),full);
});

test('V4.21.2: rutas automáticas nuevas, omitidas y vacías tienen el mismo trazado por cielo',()=>{
  const expected=summarizeElectricalRoutes([suggested],[target],dimensions,electricalPointWorld);
  const {waypoints,...legacy}=suggested;
  for(const route of [defaultElectricalRoute('el-1'),legacy,{...suggested,waypoints:[]}]){
    const normalized=sanitizeElectricalRoutes([route],[target],dimensions,electricalPointWorld);
    assert.deepEqual(normalized,[suggested]);
    assert.deepEqual(summarizeElectricalRoutes(normalized,[target],dimensions,electricalPointWorld),expected);
    assert.deepEqual(summarizeElectricalRoutes([route],[target],dimensions,electricalPointWorld),expected);
  }
});
test('V4.21.2: rechaza tipos de identificador y vértices coercibles',()=>{
  for(const changes of [{id:['route-1']},{circuitId:['C1']},{waypoints:false},{waypoints:[{x:'0',y:1,z:0}]}]){
    assert.throws(()=>sanitizeElectricalRoutes([{...suggested,...changes}],[target],dimensions,electricalPointWorld),/inválid/);
  }
});
