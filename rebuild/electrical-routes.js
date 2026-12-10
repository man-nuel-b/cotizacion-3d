// V4.20 — Rutas eléctricas propuestas por polilínea 3D, en metros.
// La geometría mide recorridos declarados; no verifica canalizaciones SEC ni cargas.
const EPS=1e-6;
const digits=n=>Math.round(n*1000)/1000;
const automaticWaypoints=waypoints=>waypoints==null||(Array.isArray(waypoints)&&waypoints.length===0);
export function routeBoardPosition(dims,position,floor=.14) {
  const board=position.find(p=>p.type==='board');
  if(board)return board.world;
  return [-dims.L/2+.48,floor+Math.min(1.5,dims.H-.35),-dims.W/2+.10];
}
export function defaultElectricalRoute(pointId, circuitId='C1', conductorCount=3) {
  return {id:'route-1',pointId,circuitId,conductorCount,waypoints:null};
}
export function routePolyline(route, points, dims,pointWorld,floor=.14) {
  const targets=points.filter(p=>p.type!=='board');
  const target=targets.find(p=>p.id===route.pointId);
  if(!target)throw Error('Punto de destino eléctrico inexistente');
  const boards=points.filter(p=>p.type==='board');
  const source=boards.find(p=>p.id===route.boardId) || (!route.boardId?boards[0]:null);
  if(route.boardId&&!source)throw Error('Tablero de origen inexistente');
  const boardPos=source?pointWorld(source,dims,floor):routeBoardPosition(dims,[],floor);
  const targetPos=pointWorld(target,dims,floor);
  if(!boardPos||!targetPos)throw Error('La posición del punto eléctrico es inválida');
  const crown=floor+dims.H-.12;
  const auto=[
    [boardPos[0],crown,boardPos[2]],
    [targetPos[0],crown,boardPos[2]],
    [targetPos[0],crown,targetPos[2]]
  ];
  const middle=automaticWaypoints(route.waypoints)?auto:route.waypoints.map(p=>[p.x,p.y,p.z]);
  return [boardPos,...middle,targetPos];
}
export function polylineLength(points) {
  if(!Array.isArray(points)||points.length<2)return 0;
  let n=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    if(!Array.isArray(a)||!Array.isArray(b)||a.length!==3||b.length!==3||
       !a.every(Number.isFinite)||!b.every(Number.isFinite))throw Error('Vértice eléctrico inválido');
    n+=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  }
  return digits(n);
}
export function sanitizeElectricalRoutes(raw,points,dims,pointWorld,floor=.14) {
  if(!Array.isArray(raw)||raw.length>200)throw Error('Lista de recorridos eléctricos inválida');
  const seen=new Set(), destinations=new Set(), result=[];
  for(const r of raw) {
    if(!r||typeof r!=='object'||Array.isArray(r)||typeof r.id!=='string'||!/^route-[1-9]\d*$/.test(r.id)||
       seen.has(r.id)||destinations.has(r.pointId)||typeof r.pointId!=='string'||
       typeof r.circuitId!=='string'||!/^C([1-9]|1[0-2])$/.test(r.circuitId)||
       !Number.isInteger(r.conductorCount)||r.conductorCount<2||r.conductorCount>6)
      throw Error('ID, circuito, destino o conductores del recorrido inválidos');
    if(r.boardId!==undefined&&(typeof r.boardId!=='string'||!points.some(p=>p.id===r.boardId&&p.type==='board')))
      throw Error('Tablero del recorrido inexistente');
    if(r.waypoints!=null&&!Array.isArray(r.waypoints))throw Error('Lista de vértices del recorrido inválida');
    if(Array.isArray(r.waypoints)&&r.waypoints.length>40)throw Error('Máximo 40 vértices intermedios');
    const normalized={id:r.id,pointId:r.pointId,circuitId:r.circuitId,conductorCount:r.conductorCount,
      waypoints:automaticWaypoints(r.waypoints)?null:r.waypoints.map(q=>{
        if(!q||typeof q!=='object'||Array.isArray(q)||![q.x,q.y,q.z].every(Number.isFinite))throw Error('Coordenada de ruta inválida');
        const {x,y,z}=q;
        if(x< -dims.L/2-EPS||x>dims.L/2+EPS||z< -dims.W/2-EPS||z>dims.W/2+EPS||
           y<floor-EPS||y>floor+dims.H+EPS)throw Error('Vértice de ruta fuera del contenedor');
        return {x,y,z};
      })};
    if(r.boardId!==undefined)normalized.boardId=r.boardId;
    const polyline=routePolyline(normalized,points,dims,pointWorld,floor);
    const meters=polylineLength(polyline);
    if(meters<EPS||meters>1000)throw Error('Recorrido sin longitud o excesivo');
    seen.add(r.id);destinations.add(r.pointId);result.push(normalized);
  }
  return result;
}
export function summarizeElectricalRoutes(routes,points,dims,pointWorld,floor=.14) {
  const byCircuit={},items=[];
  for(const r of routes||[]){
    const polyline=routePolyline(r,points,dims,pointWorld,floor);
    const meters=polylineLength(polyline);
    const cableM=digits(meters*r.conductorCount);
    const item={id:r.id,pointId:r.pointId,circuitId:r.circuitId,
      conduitM:meters,cableM,conductorCount:r.conductorCount,polyline};
    items.push(item);
    const group=byCircuit[r.circuitId]??={conduitM:0,cableM:0,points:0};
    group.conduitM=digits(group.conduitM+meters);
    group.cableM=digits(group.cableM+cableM);group.points++;
  }
  return {conduitM:digits(items.reduce((n,x)=>n+x.conduitM,0)),
    cableM:digits(items.reduce((n,x)=>n+x.cableM,0)),byCircuit,items,
    unroutedPoints:points.filter(p=>p.type!=='board'&&!items.some(x=>x.pointId===p.id)).length};
}
