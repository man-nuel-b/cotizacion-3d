import { ELECTRICAL_PROFILES } from './electrical-project-config.js';

// Estimador paramétrico preliminar: no sustituye proyecto SEC ni cálculo de cargas.
export const DEFAULT_ELECTRICAL_PRICES = Object.freeze({
  board_kit:45000,outlet_point:12500,light_point:14000,switch_point:11000,
  conduit_meter:1800,cable_meter:1450,labor_hour:18000
});
export const normalizeElectricalNumber = (v, fallback, min, max) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
export function calculateElectricalTakeoff(params, prices={}, points=[]) {
  const width=normalizeElectricalNumber(params.width,3,1,200), length=normalizeElectricalNumber(params.length,4,1,300);
  const height=normalizeElectricalNumber(params.wallHeight,2.6,2,25), rooms=Math.round(normalizeElectricalNumber(params.rooms,1,1,200));
  const profile=ELECTRICAL_PROFILES[params.profile] || ELECTRICAL_PROFILES.estandar;
  const p=Object.fromEntries(Object.keys(DEFAULT_ELECTRICAL_PRICES).map(k=>[k,normalizeElectricalNumber(prices[k],DEFAULT_ELECTRICAL_PRICES[k],0,1e9)]));
  const baseOutlets=rooms*profile.outletsPerRoom,baseLights=rooms*profile.lightsPerRoom,baseSwitches=rooms*profile.switchesPerRoom;
  const basePoints=baseOutlets+baseLights+baseSwitches, drop=Math.max(1.1,height-.3);
  // Los puntos manuales son adicionales según el contrato vigente; las rutas medidas siguen separadas.
  const counts={outlet:0,light:0,switch:0,board:0};
  for(const point of points){
    if(!Object.hasOwn(counts,point?.type))throw Error('Tipo de punto eléctrico inválido');
    counts[point.type]++;
  }
  const outlets=baseOutlets+counts.outlet,lights=baseLights+counts.light,switches=baseSwitches+counts.switch;
  const totalPoints=outlets+lights+switches;
  const baseRun=2*(width+length)*.85+basePoints*drop*.6;
  const conduitMeters=Number((baseRun*1.1).toFixed(1));
  const cableMeters=Number((baseRun*profile.cableFactor*profile.circuits*.5).toFixed(1));
  const rows=[
    ['EL-TAB','Tablero y protecciones (base)','un',1+counts.board,'board_kit'],
    ['EL-ENCH','Punto de enchufe (referencial)','pto',outlets,'outlet_point'],
    ['EL-LUMI','Punto de iluminación (referencial)','pto',lights,'light_point'],
    ['EL-INT','Punto interruptor (referencial)','pto',switches,'switch_point'],
    ['EL-COND','Canalización estimada','m',conduitMeters,'conduit_meter'],
    ['EL-CABL','Conductores estimados','m',cableMeters,'cable_meter']
  ];
  const bom=rows.map(([code,name,unit,qty,priceKey])=>({code,name,unit,qty,unitPrice:p[priceKey],subtotal:Math.round(qty*p[priceKey])}));
  const materialsNet=bom.reduce((a,b)=>a+b.subtotal,0);
  const baseLaborHours=Number((basePoints*profile.laborHoursPerPoint+2.5).toFixed(1));
  const laborHours=Number((baseLaborHours+(totalPoints-basePoints)*profile.laborHoursPerPoint+counts.board*2.5).toFixed(1));
  const laborNet=Math.round(laborHours*p.labor_hour);
  return {profile:profile.label,summary:{circuits:profile.circuits,outlets,lights,switches,totalPoints,conduitMeters,cableMeters,laborHours},
    bom,apu:{materialsNet,laborHours,laborNet,totalNet:materialsNet+laborNet},
    warning:'Estimación preliminar, sin validación normativa, cargas, secciones, trazado real ni IVA. Revisar solapamiento entre kits por punto y metrados independientes antes de cotizar.'};
}
