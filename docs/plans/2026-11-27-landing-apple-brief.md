# EcoReportes — Brief visual del landing público

**Alcance:** solo `frontend/src/pages/LandingPage.tsx` y sus estilos de apoyo. Los paneles Municipalidad/SEGAT y Super Admin quedan intactos.

## Persona y tarea

- Ciudadano: comprender en segundos que puede reportar una incidencia desde Android y descargar la app.
- Municipalidad: entender que existe una consola para recibir, asignar y verificar cada caso; entrar al portal.

## Dirección

Landing editorial de producto inspirada en principios de Apple: simplicidad, jerarquía clara, producto como protagonista y una sola acción principal por bloque. No se imitan elementos propietarios de Apple.

## Firma visual

Una gran imagen real de producto (`mobile_app_mockup.jpg`) ocupa el hero sobre un lienzo marfil con un único acento verde profundo. La narrativa se organiza como:

1. Propuesta de valor
2. Producto y flujo reportar → asignar → verificar
3. Descarga APK
4. Confianza institucional
5. CTA municipal

## Sistema

- Fondo: marfil mineral / superficies blancas.
- Acento: verde profundo EcoReportes, reservado para CTAs y estados de alta importancia.
- Tipografía: Manrope para display y DM Sans para lectura/UI.
- Elevación: sombra muy discreta para producto, bordes suaves para estructura.
- Espaciado: escala base de 8 px; contenido máximo 1200 px.
- Motion: sin entradas decorativas de GSAP. Solo feedback de press y cambios de estado; respetar movimiento reducido.

## Restricciones

- Conservar `#solucion`, `#descarga-apk`, `#marco-legal`, la descarga APK, los handlers de copiado y `onGoToLogin`.
- No tocar APIs, autenticación, `api/client.ts`, ni paneles autenticados.
- No presentar los mockups como capturas reales si son conceptuales.

## QA

- Build frontend y Docker Compose del servicio frontend.
- Verificación del hero, tabs, enlace APK y navegación hash.
- Revisión visual desktop y móvil; comprobar overflow horizontal y contenido no oculto bajo sticky header.

## Direction contract

**THESIS:** EcoReportes no se presenta como otro sitio de gestión pública ni como una cuadrícula SaaS; demuestra, desde el primer viewport, la transición entre una ciudad física y una respuesta digital verificable.

**OWN-WORLD:** Luz de costa peruana y cartografía operativa: blanco solar, azul océano, verde señalética municipal, grafito húmedo y naranja de advertencia. Tipografía editorial de alto contraste para titulares y sans de señalética para datos y acciones. La página usa una composición de “bitácora territorial”, no tarjetas uniformes.

**STORY:** El visitante ciudadano entiende que puede reportar ahora y descargar la app; después descubre cómo el reporte viaja por el territorio hasta una cuadrilla y vuelve con evidencia. La municipalidad reconoce su consola como la otra mitad del mismo sistema.

**FIRST VIEWPORT:** El hero es un campo visual vertical de territorio: fotografía urbana costera a sangre, una franja editorial de mensaje a la izquierda y el mockup del producto atravesando la escena como evidencia. La acción primaria `Descargar la aplicación` está bajo el mensaje; el portal municipal queda presente pero subordinado.

**FORM:** Reemplazo completo de la distribución anterior. seed: none (unavailable). Firma: una “línea de trazabilidad” recorre el hero y se prolonga en el flujo de la siguiente sección, conectando visualmente reporte, asignación y cierre.

**FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.
