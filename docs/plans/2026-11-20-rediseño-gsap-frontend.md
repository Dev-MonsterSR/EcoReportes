# Rediseño visual GSAP de EcoReportes — Plan de implementación

> **Para Hermes:** implementar preservando estrictamente todos los contratos HTTP, payloads, estados React y enlaces existentes.

**Objetivo:** elevar la experiencia de la landing de descarga APK, acceso y consolas de Municipalidad/SEGAT y Super Admin a una interfaz institucional premium, responsiva y accesible, sin cambiar ninguna funcionalidad ni API.

**Arquitectura:** se conservarán los componentes, handlers, endpoints, payloads y rutas actuales. El cambio se limitará a estructura visual, estilos globales, accesibilidad de presentación y animación progresiva con GSAP. La capa Leaflet no se transformará ni se alterarán coordenadas, capas o eventos de mapa.

**Stack:** React 18, TypeScript, Tailwind CSS, Lucide, Leaflet y GSAP.

---

## Límites no negociables

- No editar backend, `src/api/client.ts`, especificación móvil ni `docker-compose.yml`.
- No cambiar endpoints, payloads, claves de `localStorage`, roles, handlers, funciones de descarga ni navegación `#login`.
- Mantener descarga en `${BACKEND_URL}/download/app`, atributo `download="EcoReportes.apk"`, copiado de enlace/hash y sus estados.
- Mantener los flujos de login, logout, paneles por rol y todas las solicitudes GET/POST/PATCH existentes.
- No incorporar drag-and-drop ni mutar el flujo operativo actual del Kanban.
- Respetar `prefers-reduced-motion`; el contenido debe ser visible y operable sin que GSAP se ejecute.

## Tareas

### 1. Base visual y animación segura

**Archivos:** `frontend/package.json`, `frontend/package-lock.json`, `frontend/src/index.css`, más un helper local de animación si reduce duplicación.

- Añadir GSAP como dependencia del frontend.
- Establecer tokens de color, tipografía, superficies, estados, foco visible, scrollbar y reducción de movimiento.
- Crear un patrón reutilizable con `gsap.context()` y `ctx.revert()` para entradas breves y sin bloqueo.

**Verificación:** `npm run build`; inspección desktop y móvil; preferencia de reducción de movimiento.

### 2. Shell, navegación y acceso público

**Archivos:** `src/App.tsx`, `src/components/Navbar.tsx`, `src/pages/Login.tsx`, `src/pages/LandingPage.tsx`.

- Convertir la landing en narrativa de confianza: hero editorial, beneficios, flujo, descarga APK y CTA municipal, preservando IDs y acciones.
- Convertir el bloque APK en una superficie principal, mostrando URL/hash de forma legible y accesible.
- Rehacer login y navbar bajo el mismo sistema institucional.
- No tocar `onGoToLogin`, `handleSubmit`, `handleQuickLogin`, `apiFetch`, tokens de sesión ni el contenido de los payloads.

**Verificación funcional:** `#login`, retorno a landing, error y éxito de login, logout, descarga APK, copiar URL/hash, pestañas públicas y enlace Swagger.

### 3. Consola de Municipalidad / SEGAT

**Archivos:** `src/pages/municipality/*.tsx`.

- Compactar cabecera, introducir navegación segmentada accesible y mejorar jerarquía/legibilidad de KPIs, mapa, Kanban, tablas y modales.
- Preservar todas las rutas de analítica, tickets, cuadrillas, creación de usuario SEGAT e impresión/exportación.
- No aplicar transform al contenedor Leaflet; solo a overlays/controladores periféricos.

**Verificación funcional:** métricas, CSV/impresión, filtros/mapa, cambio de estado/reasignación de ticket y creación de supervisor/cuadrilla.

### 4. Consola Super Admin

**Archivos:** `src/pages/superadmin/*.tsx`.

- Transformar encabezado y tabs en una consola nacional de alta densidad; diferenciar claramente datos en vivo, configuración y muestras estáticas.
- Mejorar filtros, tabla/directorio, mapa, catálogo y salud, conservando solicitudes y recargas actuales.

**Verificación funcional:** filtros/paginación, PATCH de plan y estado, creación de admin municipal, mapa, creación de categoría y refresco automático/manual de salud.

### 5. Integración, validación y despliegue

- Ejecutar build de frontend y el flujo de Docker Compose requerido por el proyecto.
- Verificar visualmente landing, login y ambos roles en desktop/móvil mediante navegador real.
- Confirmar por inspección que el bundle no altera contratos de API ni la app móvil.

**Criterio de terminado:** build sin errores, contenedores saludables, acciones existentes operativas y capturas que acrediten la mejora visual en cada superficie.
