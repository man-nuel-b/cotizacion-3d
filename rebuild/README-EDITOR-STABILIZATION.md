# Estabilización del flujo del editor — V4.22-dev
Base: 712004951b1222a772593b53e7bd8b686a0f3e13. Sin funcionalidades nuevas.
- Alta de tabique: no ocultar la ficha recién abierta. Las altas consecutivas vuelven al panel con el botón Ocultar existente. Se mantiene la prueba de tres altas y se comprueba la ficha tras cada alta.
- Arrastre: resolver raycast con matrices actuales, no seleccionar ni cambiar el tamaño del visor en pointerdown, capturar gestos de elementos antes de OrbitControls, confirmar selección al finalizar, restaurar vista previa al cancelar también para objetos. Actualizar tamaño al acoplar y al proyectar. La prueba apunta a un montante real (sin revestimiento no existe una superficie continua) y proyecta el destino en X.
- Paños exteriores: el listado y los mensajes funcionales no son texto auxiliar .tiny (que CSS oculta en el inspector).
- Creación por clic: prueba usa el botón real de ocultar ficha para acceder al panel.
- Cielo tras importar: prueba vuelve a seleccionar el cielo, porque setState limpia selección por contrato. Comprueba material restaurado y después su eliminación.
- Las siete pruebas fallidas conservan sus verificaciones funcionales. No se declaran resueltas hasta que CI y la revisión visual lo confirmen.
