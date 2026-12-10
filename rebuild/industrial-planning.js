// Planificación industrial preliminar. Longitudes en mm enteros, dinero en CLP netos.
const MAX=1000000;
function integer(n,name,min=0,max=MAX){
  if(!Number.isSafeInteger(n)||n<min||n>max)throw Error(name+' fuera de rango');
  return n;
}
function list(a,name,max=2000){if(!Array.isArray(a)||a.length>max)throw Error(name+' inválida');return a;}
function id(s){if(typeof s!=='string'||! /^[A-Za-z0-9_-]{1,64}$/.test(s))throw Error('ID inválido');return s;}
function unique(a){const seen=new Set();for(const x of a){id(x.id);if(seen.has(x.id))throw Error('ID repetido: '+x.id);seen.add(x.id);}return a;}
const overlap=(a,b,c,d)=>Math.max(0,Math.min(b,d)-Math.max(a,c));
export function moduleLayout(raw){
  const modules=unique(list(raw,'Módulos',100).map(m=>{
    const length=integer(m.length,'Largo',1000,25000),width=integer(m.width,'Ancho',1000,5000);
    if(m.rotation!==0&&m.rotation!==90)throw Error('Giro debe ser 0 o 90 grados');
    return {id:id(m.id),x:integer(m.x,'X',-MAX,MAX),z:integer(m.z,'Z',-MAX,MAX),length,width,
      height:integer(m.height,'Altura',1800,5000),rotation:m.rotation,
      w:m.rotation===0?length:width,d:m.rotation===0?width:length};
  }));
  const shared=[],conflicts=[];
  for(let i=0;i<modules.length;i++)for(let j=i+1;j<modules.length;j++){
    const a=modules[i],b=modules[j];
    const ox=overlap(a.x,a.x+a.w,b.x,b.x+b.w),oz=overlap(a.z,a.z+a.d,b.z,b.z+b.d);
    if(ox&&oz){conflicts.push({a:a.id,b:b.id,code:'MODULE_OVERLAP'});continue;}
    const xTouch=a.x+a.w===b.x||b.x+b.w===a.x;
    const zTouch=a.z+a.d===b.z||b.z+b.d===a.z;
    const contact=xTouch?oz:zTouch?ox:0;
    if(contact)shared.push({a:a.id,b:b.id,lengthMm:contact,contactAreaM2:contact*Math.min(a.height,b.height)/1e6});
  }
  return {modules,shared,conflicts,grossAreaM2:modules.reduce((s,m)=>s+m.length*m.width,0)/1e6,
    valid:conflicts.length===0,sharedContactM2:shared.reduce((s,p)=>s+p.contactAreaM2,0)};
}
// Despiece esquemático de un paño ciego, sin vanos ni cálculo resistente.
export function frameWall({id:wallId,length,height,spacing,trackThickness=0}){
  id(wallId);integer(length,'Largo',200,25000);integer(height,'Altura',200,5000);
  integer(spacing,'Separación',100,1200);integer(trackThickness,'Espesor canal',0,100);
  const studLength=height-2*trackThickness;if(studLength<=0)throw Error('Altura útil inválida');
  const segments=Math.ceil(length/spacing),positions=[];
  for(let i=0;i<=segments;i++)positions.push(Math.round(i*length/segments));
  return {wallId,positions,studCount:positions.length,pieces:[
    ...positions.map((x,i)=>({id:wallId+'-s'+i,kind:'montante',length:studLength,position:x})),
    {id:wallId+'-c0',kind:'canal',length},{id:wallId+'-c1',kind:'canal',length}
  ]};
}
// First-fit decreasing por familia. Cada pieza reserva kerf, incluso al final (conservador).
// No combina montantes y canales ni declara óptimo global.
export function optimizeCuts(raw,stockLengths,kerf=3){
  integer(kerf,'Ancho de corte',0,20);
  const pieces=unique(list(raw,'Piezas').map(p=>({id:id(p.id),kind:id(p.kind),length:integer(p.length,'Pieza',1,25000)})));
  const bins=[];
  for(const p of [...pieces].sort((a,b)=>b.length-a.length||a.id.localeCompare(b.id))){
    if(!Object.hasOwn(stockLengths,p.kind))throw Error('Largo comercial ausente: '+p.kind);
    const stock=integer(stockLengths[p.kind],'Largo comercial',1,25000),required=p.length+kerf;
    if(required>stock)throw Error('Pieza excede barra comercial: '+p.id);
    let bin=bins.find(b=>b.kind===p.kind&&b.remaining>=required);
    if(!bin){bin={kind:p.kind,stock,remaining:stock,pieces:[]};bins.push(bin);}
    bin.pieces.push({...p});bin.remaining-=required;
  }
  const bought=bins.reduce((s,b)=>s+b.stock,0),used=pieces.reduce((s,p)=>s+p.length,0);
  return {bins,boughtMm:bought,usedMm:used,kerfMm:pieces.length*kerf,
    leftoverMm:bins.reduce((s,b)=>s+b.remaining,0),utilization:bought?used/bought:0};
}
function point(p){if(!Array.isArray(p)||p.length!==3)throw Error('Coordenada XYZ inválida');return p.map(n=>integer(n,'Coordenada',-MAX,MAX));}
// Redes manuales ortogonales; Y es altura, dirección desde origen a destino.
export function sanitaryTakeoff(raw){
  const routes=unique(list(raw,'Rutas',200).map(r=>{
    if(!['cold','hot','drain'].includes(r.kind))throw Error('Tipo de red inválido');
    const diameter=integer(r.diameter,'Diámetro',10,300);
    const pts=list(r.points,'Vértices',100).map(point);if(pts.length<2)throw Error('Ruta incompleta');
    let length=0,bends=0,previousAxis=-1,previousDirection=0;
    const segments=[],warnings=[];
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],delta=b.map((n,j)=>n-a[j]),axes=delta.flatMap((n,j)=>n!==0?[j]:[]);
      // Permitir pendiente en desagüe en un único eje horizontal.
      const sloped=r.kind==='drain'&&axes.length===2&&axes.includes(1);
      if(axes.length!==1&&!sloped)throw Error('Tramo nulo o no ortogonal: '+r.id);
      const axis=sloped?axes.find(j=>j!==1):axes[0];
      const direction=Math.sign(delta[axis]);
      if(previousAxis===axis&&previousDirection!==direction)throw Error('Retroceso de tramo: '+r.id);
      if(previousAxis>=0&&previousAxis!==axis)bends++;
      previousAxis=axis;previousDirection=direction;
      length+=Math.hypot(...delta);
      if(r.kind==='drain'&&axis!==1&&delta[1]>=0)warnings.push('Tramo '+i+': pendiente descendente no definida');
      if(r.kind==='drain'&&delta[1]>0)warnings.push('Tramo '+i+': subida en sentido de flujo');
      segments.push({a,b,diameter});
    }
    return {id:id(r.id),kind:r.kind,diameter,lengthM:length/1000,bends,segments,warnings};
  }));
  const grouped=new Map();
  for(const r of routes){const key=r.kind+'-'+r.diameter;const g=grouped.get(key)||{key,lengthM:0,bends:0};g.lengthM+=r.lengthM;g.bends+=r.bends;grouped.set(key,g);}
  return {routes,groups:[...grouped.values()]};
}
// Cajas conservadoras: reporta candidatos, no afirma colisión física de formas complejas.
export function interferenceCandidates(routes,rawBoxes){
  const boxes=unique(list(rawBoxes,'Obstáculos',200).map(b=>{const min=point(b.min),max=point(b.max);if(min.some((n,i)=>n>=max[i]))throw Error('Caja inválida');return {id:id(b.id),min,max};}));
  const hits=[];
  for(const r of routes)for(let i=0;i<r.segments.length;i++){const s=r.segments[i],radius=s.diameter/2;
    for(const b of boxes)if(s.a.every((v,j)=>Math.min(v,s.b[j])-radius<b.max[j]&&Math.max(v,s.b[j])+radius>b.min[j]))
      hits.push({route:r.id,segment:i+1,obstacle:b.id,severity:'review',code:'AABB_CANDIDATE'});
  }
  return hits;
}
export function estimateBudget(raw,{overheadPct=0,marginPct=0,vatPct=19}={}){
  const pct=(n,name,max)=>{if(typeof n!=='number'||!Number.isFinite(n)||n<0||n>max)throw Error(name+' inválido');return n;};
  pct(overheadPct,'Gastos generales',100);pct(marginPct,'Margen',95);pct(vatPct,'IVA',100);
  const rows=unique(list(raw,'Partidas').map(r=>{
    if(typeof r.qty!=='number'||!Number.isFinite(r.qty)||r.qty<0||r.qty>1e6)throw Error('Cantidad inválida');
    const unitPrice=r.unitPrice===null?null:integer(r.unitPrice,'Precio',0,1e9);
    return {id:id(r.id),qty:r.qty,unitPrice,subtotal:unitPrice===null?null:Math.round(r.qty*unitPrice)};
  }));
  const missing=rows.filter(r=>r.unitPrice===null&&r.qty>0).map(r=>r.id);
  const partial=rows.reduce((s,r)=>s+(r.subtotal??0),0);
  if(!Number.isSafeInteger(partial))throw Error('Total fuera de precisión segura');
  if(missing.length)return {rows,missing,partialNet:partial,totalNet:null,totalGross:null};
  const overhead=Math.round(partial*overheadPct/100),cost=partial+overhead;
  const totalNet=Math.round(cost/(1-marginPct/100)),vat=Math.round(totalNet*vatPct/100);
  if(!Number.isSafeInteger(totalNet+vat))throw Error('Total fuera de precisión segura');
  return {rows,missing,partialNet:partial,overhead,cost,totalNet,vat,totalGross:totalNet+vat,profit:totalNet-cost};
}
export function scheduleProduction(raw){
  const tasks=unique(list(raw,'Tareas',200).map(t=>({id:id(t.id),days:integer(t.days,'Días',1,3650),after:list(t.after??[],'Dependencias',200).map(id)})));
  const byId=new Map(tasks.map(t=>[t.id,t])),done=new Map(),active=new Set();
  function visit(t){if(done.has(t.id))return done.get(t.id);if(active.has(t.id))throw Error('Ciclo de tareas');
    active.add(t.id);let start=0;for(const dep of t.after){if(!byId.has(dep))throw Error('Dependencia inexistente: '+dep);start=Math.max(start,visit(byId.get(dep)).end);}
    active.delete(t.id);const result={...t,start,end:start+t.days};done.set(t.id,result);return result;}
  const rows=tasks.map(visit);return {rows,totalDays:rows.reduce((s,t)=>Math.max(s,t.end),0)};
}
export function planSvg(layout){
  if(!layout.valid)throw Error('Resolver solapamientos antes de exportar plano');
  const ms=layout.modules;if(!ms.length)throw Error('Sin módulos');
  const x=Math.min(...ms.map(m=>m.x)),z=Math.min(...ms.map(m=>m.z));
  const w=Math.max(...ms.map(m=>m.x+m.w))-x,d=Math.max(...ms.map(m=>m.z+m.d))-z;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+[x-400,z-400,w+800,d+800].join(' ')+'">'+
    '<rect x="'+(x-400)+'" y="'+(z-400)+'" width="'+(w+800)+'" height="'+(d+800)+'" fill="white"/>'+
    ms.map(m=>'<g><rect x="'+m.x+'" y="'+m.z+'" width="'+m.w+'" height="'+m.d+'" fill="#e9eef2" stroke="#183b56" stroke-width="20"/><text x="'+(m.x+m.w/2)+'" y="'+(m.z+m.d/2)+'" text-anchor="middle" font-size="160" fill="#183b56">'+m.id+' '+m.w+'×'+m.d+' mm</text></g>').join('')+'</svg>';
}
export function analyzeIndustrialProject(input){
  if(!input||typeof input!=='object'||Array.isArray(input)||input.schema!=='CUBIKEITOR-INDUSTRIAL-1')throw Error('Esquema de planificación inválido');
  const layout=moduleLayout(input.modules);
  const frames=unique(list(input.walls,'Paños',100)).map(frameWall);
  const cuts=optimizeCuts(frames.flatMap(f=>f.pieces),input.stockLengths,input.kerf);
  const sanitary=sanitaryTakeoff(input.sanitary);
  const interference=interferenceCandidates(sanitary.routes,input.obstacles);
  const budget=estimateBudget(input.budget,input.financial);
  const production=scheduleProduction(input.tasks);
  return {layout,frames,cuts,sanitary,interference,budget,production,
    warnings:['Estimaciones preliminares; no certifican estructura, instalaciones ni normativa.',
      'Paños ciegos sin vanos; rutas manuales sin cálculo hidráulico; interferencias por envolvente.',
      'Presupuesto de partidas ingresadas manualmente; no se suman automáticamente todos los materiales.',
      'Cronograma por dependencias sin restricciones de recursos ni calendario laboral.']};
}
