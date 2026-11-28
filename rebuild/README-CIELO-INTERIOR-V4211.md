# BAT-CUBIKEITOR V4.21.1 — Separar cubierta exterior y cielo interior

## Corrección

El control **Cielo interior** (antes **Techo**) administra exclusivamente la terminación de la cara que mira al recinto.

- La cubierta exterior del contenedor conserva su material pintado sin cambios.
- Los acabados seleccionados para cielo se dibujan sobre un plano independiente **debajo de la cubierta**, con su normal mirando hacia el interior; no se instalan sobre el tejado exterior.
- Si se activa la vista interior, la cubierta se oculta como antes y el acabado de cielo sigue en el modelo.
- El selector de cielo admite **P16** (sistema de cielo falso compuesto) y revestimientos interiores **P30, P31, P32, P33, P34, P35 y P46**. No admite siding de fachada, WPC exterior o acabados de exteriores P50–P59.
- El nuevo método `Container3D.setCeilingInteriorFinish(code)` aplica la terminación al lugar correcto. Se mantiene `setFinish('P16')` para proyectos y herramientas anteriores.
- `finishes.ceiling` conserva el nombre de campo de los respaldos anteriores. También acepta los códigos interiores nuevos y rechaza combinaciones de exterior.
- La cubicación `getConstructionTakeoff().ceilingInterior` indica código y m² aplicados al cielo y los mantiene separados de revestimientos exteriores de las caras A–D.
- El zócalo perimetral no se muestra en el inspector del cielo.

## Aclaración constructiva

El plano inferior es una visualización de revestimiento, **no un detalle ejecutivo** de suspensión, estructura secundaria, fijaciones, barrera de vapor, aislación, humedad, sellos, coordinación eléctrica ni protección contra incendio. P16 corresponde a un conjunto constructivo descrito como cielo falso completo en el catálogo y aquí se representa visualmente mediante su superficie final. La cubierta exterior permanece independiente; una terminación de cielo no reemplaza una solución de impermeabilización de la cubierta.

## Verificación

Pruebas unitarias y de integración de catálogo, independencia de superficies, persistencia JSON y E2E 3D comprueban que el material aparece por debajo del techo y que la cubierta exterior conserva su geometría.
