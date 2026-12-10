# BAT-CUBIKEITOR V4.20 / V4.21 — Rutas eléctricas y muros multicapa

## V4.20 · Circuitos y trazado propuesto de canalizaciones

En **Instalación eléctrica → Circuitos y canalizaciones 3D**:

1. Añadir uno o más puntos eléctricos de ubicación exacta (V4.19).
2. Elegir punto de destino y circuito C1–C12; indicar cantidad de conductores del tramo.
3. «Generar / guardar recorrido» traza una polilínea propuesta por la zona alta del contenedor desde el tablero manual (si existe) o el punto de tablero automático de referencia. Los extremos se derivan siempre de sus puntos 3D, de modo que un punto trasladado no conserva un extremo erróneo.
4. Se pueden escribir vértices intermedios **x,y,z en metros relativos al centro del módulo**, uno por línea, para ajustar manualmente el trazado. Una lista vacía significa ruta propuesta por cielo.
5. El visor dibuja la ruta y el resumen calcula longitudes de polilínea, metros de ducto y suma geométrica de metros de conductor (longitud × cantidad de conductores), con desglose por circuito y puntos pendientes de ruta.

**Esquema JSON:** `state.electrical.routes = [{id, pointId, circuitId, conductorCount, waypoints}]`, con `waypoints: null` para el trazado generado. Rutas duplicadas al mismo punto, coordenadas fuera del módulo, referencias inexistentes o valores no finitos se rechazan. El formato V4.19 sin rutas continúa importando sin cambios.

**Límites:** esto es *medición de rutas propuestas*, no validación eléctrica de instalación ni cálculo real de tuberías; no verifica perforaciones de perfiles, registros, distancia a otras instalaciones, caída de tensión, factores de ocupación, protecciones, capacidad de conducción, conductor por circuito ni normativa SEC. Un trazado recto manual puede atravesar elementos constructivos. Las cantidades de estos recorridos **no se agregan automáticamente al APU estimado**, evitando dar por contratado un trazado preliminar sin ingeniería y sin duplicar estimaciones.

## V4.21 · Composición constructiva de muros

En el **inspector de Muro A/B/C/D → Composición de muro multicapa**, es posible configurar una capa por cada rol:

- Terminación exterior (revestimientos de catálogo P50–P59 disponibles en el selector)
- Estructura (Metalcon P10 o madera P11)
- Aislación (P20–P23)
- Barrera de vapor/humedad de referencia (BV-PE200 o BH-150)
- Terminación interior (P30–P35/P46)

Se define **espesor en milímetros** por capa, orden y hasta cinco capas por cara. El 3D visualiza capas constructivas coloreadas con los mismos vanos, en la vista interior, con profundidad relativa a su espesor. El cálculo usa área neta del muro (descuenta vanos/contactos) para informar área por material, espesor total y **volumen geométrico nominal**.

Las capas de acabado exterior e interior se sincronizan con sus selectores de revestimiento: **no se vuelven a sumar al BOM multicapa**, para evitar doble conteo. Si existe revestimiento exterior por paños parciales, este mantiene su propia cubicación específica en m².

**Esquema JSON:** `state.finishes.wallAssemblies = { A:[{role,code,thicknessMm}], B:[], C:[], D:[] }`. Importaciones antiguas sin este campo crean composiciones vacías. La validación rechaza códigos de un rol incorrecto, múltiples capas del mismo rol y espesores combinados superiores a 320 mm.

**Límites:** la representación 3D es de capas y espesores *nominales*, no cálculo estructural, higrotérmico ni de transmitancia térmica. No resuelve encuentros de perfiles, tornillería, puentes térmicos, barreras continuas, interferencias con instalaciones, espesores efectivos disponibles en recintos ni certificados de productos; requiere especificación técnica de obra.

## Regresión y despliegue

Se agregaron pruebas unitarias de rutas y muros, pruebas de API sobre estado persistente y escenarios E2E del navegador. Conservar los repositorios de otros productos sin modificaciones.

### Ajuste de integridad de rutas

Las rutas nuevas, las importaciones sin `waypoints` y las listas vacías se normalizan a `waypoints: null` (recorrido automático por cielo). Las listas no vacías conservan los vértices manuales. Los identificadores de ruta y circuito deben ser cadenas, sin coerción implícita. Se agregaron pruebas de equivalencia y rechazo de formatos inválidos.
