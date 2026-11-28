// V4.21 — Sistemas de muros multicapa. Los espesores son referenciales/editables.
// Partidas de acabado sincronizadas con el selector de caras para no duplicar su cubicación.
export const WALL_LAYER_ROLES=Object.freeze([
  {id:'exterior',label:'Terminación exterior'},
  {id:'structure',label:'Estructura portante'},
  {id:'insulation',label:'Aislación'},
  {id:'barrier',label:'Barrera de vapor / humedad'},
  {id:'interior',label:'Terminación interior'}
]);
export const WALL_LAYER_OPTIONS=Object.freeze({
  exterior:[
    ['P50','Pintura poliuretano',.4],['P52','Siding fibrocemento',8],['P53','Siding PVC',10],
    ['P54','WPC listonado',22],['P55','Fachada metálica',20],['P56','Aluzinc acanalado',.6],
    ['P57','Fibrocemento liso',8],['P58','Enchape piedra decorativa',20],
    ['P59','Tinglado madera exterior',19],['P44','Preparación anticorrosiva',.2],
    ['P45','Pintura exterior',.4],['P51','Sistema imprimante y esmalte',.4]],
  structure:[['P10','Perfil Metalcon 60 × 38',60],['P11','Estructura de madera pino 2 × 3',75]],
  insulation:[['P20','Lana de vidrio',50],['P21','Lana mineral',50],['P22','EPS',50],['P23','Panel lana de vidrio',50]],
  barrier:[['BV-PE200','Polietileno vapor 200 µm',.2],['BH-150','Membrana hidrófuga 150 µm',.15]],
  interior:[['P30','Volcanita ST',15],['P31','Volcanita RH',15],['P32','Fibrocemento',6],
    ['P33','Terciado',12],['P34','OSB',9.5],['P35','PVC lavable',8],
    ['P36','Cerámica/porcelanato muro',10],['P37','Impermeabilización membrana líquida',1],
    ['P46','Pintura látex',.3]]
});
export const WALL_LAYER_COLORS=Object.freeze({
  exterior:0x627b85,structure:0x9d8b71,insulation:0xdcc86f,
  barrier:0x65b3a5,interior:0xd5d7d8
});
export function defaultWallAssembly() {
  return {A:[],B:[],C:[],D:[]};
}
export function validateWallAssemblyLayer(layer){
  if(!layer||typeof layer!=='object'||Array.isArray(layer))return 'Capa constructiva inválida';
  const allowed=WALL_LAYER_OPTIONS[layer.role];
  if(!allowed)return 'Tipo de capa constructiva desconocido';
  if(!allowed.some(x=>x[0]===layer.code))return 'Material incompatible con la capa '+layer.role;
  if(!Number.isFinite(layer.thicknessMm)||layer.thicknessMm<=0||layer.thicknessMm>250)
    return 'Espesor de capa inválido (0 a 250 mm)';
  return null;
}
export function sanitizeWallAssemblies(raw){
  if(raw===null||raw===undefined)return defaultWallAssembly();
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||
     Object.keys(raw).some(k=>!['A','B','C','D'].includes(k)))throw Error('Composición constructiva inválida');
  const result=defaultWallAssembly();
  for(const face of ['A','B','C','D']){
    const layers=raw[face]||[];
    if(!Array.isArray(layers)||layers.length>5)throw Error('Máximo 5 capas por cara');
    const roles=new Set();let thickness=0;
    for(const layer of layers){
      const error=validateWallAssemblyLayer(layer);
      if(error)throw Error('Cara '+face+': '+error);
      if(roles.has(layer.role))throw Error('La cara '+face+' ya tiene una capa '+layer.role);
      roles.add(layer.role);thickness+=layer.thicknessMm;
      result[face].push({role:layer.role,code:layer.code,thicknessMm:layer.thicknessMm});
    }
    if(thickness>320)throw Error('Espesor combinado de la cara '+face+' supera 320 mm');
    result[face].sort((a,b)=>WALL_LAYER_ROLES.findIndex(r=>r.id===a.role)-
      WALL_LAYER_ROLES.findIndex(r=>r.id===b.role));
  }
  return result;
}
export function wallAssemblyTakeoff(state,wallAreas){
  const faces={},byCode={},totals={};
  let combinedAreaM2=0;
  for(const face of ['A','B','C','D']){
    const layers=state.finishes?.wallAssemblies?.[face]||[];
    const netM2=wallAreas[face]?.netAreaM2||0;
    let totalThicknessMm=0;
    const items=layers.map(layer=>{
      const areaM2=netM2,volumeM3=Number((areaM2*layer.thicknessMm/1000).toFixed(5));
      totalThicknessMm+=layer.thicknessMm;
      const accountedByFinishes=layer.role==='exterior'||layer.role==='interior';
      if(!accountedByFinishes){
        byCode[layer.code]=(byCode[layer.code]||0)+areaM2;
        totals[layer.code]=(totals[layer.code]||0)+volumeM3;
      }
      return {...layer,areaM2,volumeM3,accountedByFinishes};
    });
    if(layers.length)combinedAreaM2+=netM2;
    faces[face]={netAreaM2:netM2,totalThicknessMm:Number(totalThicknessMm.toFixed(2)),layers:items};
  }
  return {faces,byCodeM2:byCode,byCodeVolumeM3:totals,
    assemblyFacesAreaM2:combinedAreaM2,
    note:'Acabados exterior/interior se registran en su catálogo de caras; no se suman de nuevo al BOM multicapa. Espesores y pérdidas preliminares.'};
}
