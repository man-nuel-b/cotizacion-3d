// Materiales admisibles para cielo INTERIOR. La cubierta exterior permanece independiente.
// P16 representa un cielo falso completo; el resto son acabados de la cara inferior.
export const CEILING_INTERIOR_CODES=Object.freeze([
  'P16', // sistema cielo falso completo
  'P30', // volcanita ST
  'P31', // volcanita RH
  'P32', // fibrocemento liso
  'P33', // terciado
  'P34', // OSB
  'P35', // panel PVC lavable
  'P46'  // pintura látex interior
]);
export function isCeilingInteriorFinish(code) {
  return typeof code==='string' && CEILING_INTERIOR_CODES.includes(code);
}
export function ceilingFinishTakeoff(state,areaM2) {
  const code=state.finishes?.ceiling||null;
  return {code,areaM2:code?areaM2:0,byCodeM2:code?{[code]:areaM2}:{}};
}
