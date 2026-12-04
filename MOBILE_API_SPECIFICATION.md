# 📱 EcoReportes - Especificación Maestra de Arquitectura y APIs para App Móvil
**Ecosistema B2G de Limpieza Pública y Participación Ciudadana**  
**Servidor Central de Producción:** `https://ecoreporta.juanangel.me`  
**Versión de la API:** `v1` (RESTful Geoespacial PostGIS SRID 4326)  
**Roles Clientes Móviles:** `CIUDADANO` (Vecinos) y `SEGAT` (Supervisores de Cuadrilla Operativa)

---

## 1. Arquitectura de Conexión y Parámetros Globales

### 1.1. URLs Base del Servidor
Todas las peticiones móviles se canalizan mediante HTTPS con certificado SSL TLS 1.3:

* **Endpoint Base REST API:**  
  `https://ecoreporta.juanangel.me/api/v1`
* **Directorio Público de Multimedia (Fotos Antes / Después):**  
  `https://ecoreporta.juanangel.me/uploads`  
  *(Las rutas relativas retornadas por la API como `/uploads/tickets/xyz.webp` deben concatenarse a `https://ecoreporta.juanangel.me`)*
* **Documentación Interactiva Swagger:**  
  `https://ecoreporta.juanangel.me/docs`
* **Health Check Operativo:**  
  `https://ecoreporta.juanangel.me/health`

### 1.2. Protocolo de Autenticación y Ciclo de Vida de Tokens JWT
El sistema utiliza JSON Web Tokens (JWT) firmados con algoritmo `HS256`:
1. **Access Token:**
   * Cabecera obligatoria en endpoints protegidos: `Authorization: Bearer <accessToken>`
   * Tiempo de vida: **24 horas (1 día)**.
   * Contenido del payload: `sub` (ID de usuario), `email`, `role`, `municipality_id` (si aplica).
2. **Refresh Token:**
   * Utilizado para renovar sesión sin pedir usuario y contraseña al cliente.
   * Tiempo de vida: **7 días**.
   * Endpoint de renovación: `POST /api/v1/auth/refresh-token`.
3. **CORS y Conectividad Móvil:**
   * El servidor implementa CORS abierto (`Access-Control-Allow-Origin: *`) y cabeceras permisivas con `Helmet (crossOriginResourcePolicy: cross-origin)` para admitir WebView, Flutter, React Native, Expo, Kotlin y Swift sin bloqueos de origen.

### 1.3. Estructura Estándar de Respuestas del Servidor

#### Respuesta Exitosa (200 OK / 201 Created):
```json
{
  "success": true,
  "message": "Operación ejecutada con éxito",
  "data": { ... }
}
```

#### Respuesta de Error Unificada (`GlobalExceptionFilter`):
```json
{
  "success": false,
  "statusCode": 400,
  "error": "BadRequestException",
  "message": "Descripción detallada del error de validación o regla de negocio",
  "path": "/api/v1/mobile/citizen/tickets",
  "method": "POST",
  "timestamp": "2026-10-23T05:15:00.000Z"
}
```

---

## 2. Diccionario Completo de Endpoints Móviles

---

### MÓDULO I: Autenticación, Cuentas y Refresh Token

#### 1. Iniciar Sesión (`POST /api/v1/auth/login`)
Valida credenciales para cualquier rol del sistema (`CIUDADANO` o `SEGAT`).
* **Seguridad:** Público (No requiere token).
* **Content-Type:** `application/json`.
* **Cuerpo de la Petición:**
  | Campo | Tipo | Obligatorio | Validación / Regla |
  |---|---|---|---|
  | `email` | `string` | Sí | Formato email válido |
  | `password` | `string` | Sí | Mínimo 6 caracteres |

* **Ejemplo Request:**
  ```json
  {
    "email": "supervisor.alfa@segat.gob.pe",
    "password": "EcoReportes2026!"
  }
  ```

* **Ejemplo Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Autenticación exitosa",
    "data": {
      "user": {
        "id": "33333333-3333-3333-3333-333333333303",
        "name": "Carlos Mendoza (Supervisor Cuadrilla Alfa)",
        "email": "supervisor.alfa@segat.gob.pe",
        "role": "SEGAT",
        "phone": "+51 955334455",
        "municipality": {
          "id": "22222222-2222-2222-2222-222222222201",
          "name": "Municipalidad Distrital de Víctor Larco Herrera",
          "code": "MUN_VICTOR_LARCO",
          "status": "ACTIVE"
        }
      },
      "tokens": {
        "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
        "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
        "tokenType": "Bearer",
        "expiresIn": "1d"
      }
    }
  }
  ```

---

#### 2. Registro de Usuario Ciudadano (`POST /api/v1/auth/register`)
Permite a un vecino registrar una cuenta formal para tener historial centralizado de denuncias y notificaciones push.
* **Seguridad:** Público.
* **Content-Type:** `application/json`.
* **Cuerpo de la Petición:**
  | Campo | Tipo | Obligatorio | Descripción |
  |---|---|---|---|
  | `name` | `string` | Sí | Nombre y apellidos del vecino |
  | `email` | `string` | Sí | Correo electrónico único |
  | `password` | `string` | Sí | Contraseña segura (mínimo 6 caracteres) |
  | `phone` | `string` | No | Número de celular (ej. `+51 987654321`) |
  | `role` | `string` | No | Por defecto `CIUDADANO` |

* **Ejemplo Request:**
  ```json
  {
    "name": "María Flores",
    "email": "vecina.maria@gmail.com",
    "password": "MiPasswordSeguro2026*",
    "phone": "+51 987654321"
  }
  ```

* **Ejemplo Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "Usuario registrado exitosamente",
    "data": {
      "user": {
        "id": "e4b6790a-1122-3344-5566-778899aabbcc",
        "name": "María Flores",
        "email": "vecina.maria@gmail.com",
        "role": "CIUDADANO",
        "phone": "+51 987654321"
      },
      "tokens": {
        "accessToken": "eyJhbGciOiJIUzI1Ni...",
        "refreshToken": "eyJhbGciOiJIUzI1Ni...",
        "tokenType": "Bearer",
        "expiresIn": "1d"
      }
    }
  }
  ```

---

#### 3. Renovación de Tokens (`POST /api/v1/auth/refresh-token`)
Emite un nuevo Access Token cuando el token actual expira tras 24 horas.
* **Seguridad:** Público (Valida la firma interna del Refresh Token).
* **Cuerpo de la Petición:**
  ```json
  {
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
  ```

---

### MÓDULO II: Catálogo y Educación Ambiental

#### 4. Catálogo de Tipos de Incidente (`GET /api/v1/categories`)
Devuelve la lista activa de categorías de denuncias con sus íconos y horas de SLA para seleccionar en el Clic 2.
* **Seguridad:** Público.
* **Ejemplo Response (200 OK):**
  ```json
  {
    "success": true,
    "count": 6,
    "data": [
      {
        "id": "11111111-1111-1111-1111-111111111101",
        "code": "ACCUMULATED_WASTE",
        "name": "Basura Acumulada en Vía Pública",
        "description": "Bolsas de residuos domiciliarios y desperdicios acumulados en esquinas, bermas o parques.",
        "sla_hours": 12,
        "icon": "trash-2",
        "is_active": true
      },
      {
        "id": "11111111-1111-1111-1111-111111111102",
        "code": "CONSTRUCTION_DEBRIS",
        "name": "Desmonte y Escombros de Obra",
        "description": "Ladrillos, tierra, concreto o desmonte arrojado ilegalmente en espacio público.",
        "sla_hours": 24,
        "icon": "truck",
        "is_active": true
      },
      {
        "id": "11111111-1111-1111-1111-111111111104",
        "code": "WASTE_BURNING",
        "name": "Quema de Basura / Maleza",
        "description": "Incineración a cielo abierto de desperdicios o pastizales que emiten humo tóxico.",
        "sla_hours": 4,
        "icon": "flame",
        "is_active": true
      }
    ]
  }
  ```

---

#### 5. Guías Didácticas "Qué Reportar / Qué NO Reportar" (`GET /api/v1/mobile/citizen/educational-guides`)
Cápsulas informativas para educar a los vecinos y evitar denuncias improcedentes.
* **Seguridad:** Público.
* **Ejemplo Response (200 OK):**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "guide-01",
        "title": "Segregación Correcta en Fuente",
        "category": "Reciclaje",
        "icon": "recycle",
        "readTime": "2 min",
        "summary": "Separa botellas plásticas (PET), latas y cartones limpios y secos en bolsas verdes.",
        "content": "Al separar tus residuos inorgánicos aprovechables permites que los recicladores formalizados recolecten material limpio y reduzcas en un 40% el volumen que va al botadero."
      },
      {
        "id": "guide-03",
        "title": "¿Qué hacer con el desmonte de construcción?",
        "category": "Escombros",
        "icon": "truck",
        "readTime": "3 min",
        "summary": "Está prohibido arrojar desmonte en bermas y parques. Solicita el servicio de volquete municipal.",
        "content": "Arrojar restos de ladrillo o concreto en la vía pública acarrea una sanción equivalente al 50% de la UIT."
      }
    ]
  }
  ```

---

### MÓDULO III: Flujo Móvil Ciudadano (Cero Fricción)

#### 6. Envío de Denuncia en 3 Clics (`POST /api/v1/mobile/citizen/tickets`)
El endpoint central para el ciudadano. Soporta tanto modo anónimo (sin login o con switch anónimo activo) como usuario autenticado.
* **Seguridad:** Público (Si el cliente envía `Authorization: Bearer <token>` y `is_anonymous = false`, el ticket se asocia a su cuenta).
* **Content-Type:** `multipart/form-data`.
* **Parámetros del Formulario:**
  | Campo | Tipo | Obligatorio | Regla de Validación y Hardware |
  |---|---|---|---|
  | `photo_before` | `File` (Binario) | **Sí** | Foto tomada en vivo con la cámara. JPEG/PNG/WebP, máx 10 MB. |
  | `latitude` | `number` | **Sí** | Coordenada GPS capturada en el momento (ej. `-8.13845`) |
  | `longitude` | `number` | **Sí** | Coordenada GPS capturada en el momento (ej. `-79.04123`) |
  | `category_id` | `UUID` | **Sí** | ID de categoría obtenido de `/api/v1/categories` |
  | `address_reference` | `string` | No | Texto de referencia (ej. *"Frente al Parque Santa Edelmira"*) |
  | `description` | `string` | No | Detalle adicional del incidente |
  | `is_anonymous` | `boolean` | No | Si es `true`, purga metadatos EXIF con `Sharp` y no vincula `citizen_id` |
  | `phone` | `string` | No | Celular para notificaciones SMS/WhatsApp (se encripta en SHA-256) |

* **Lógica Interna del Servidor al Recibir la Petición:**
  1. `Sharp` procesa la imagen: normaliza a WebP y elimina geolocalización EXIF original si `is_anonymous = true`.
  2. PostGIS ejecuta `ST_Contains(geofence, ST_SetSRID(ST_MakePoint(lon, lat), 4326))` contra la tabla `municipalities`.
  3. Si la coordenada cae en una municipalidad con suscripción `ACTIVE`, busca la cuadrilla de `SEGAT` asignada a ese cuadrante mediante `ST_Contains(quadrant, ...)`.
  4. Genera el código único `ticket_number` con prefijo `ECO-2026-XXXXXX` y registra el primer log `ticket_status_logs`.

* **Ejemplo Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "Denuncia registrada y despachada con éxito",
    "data": {
      "ticket": {
        "id": "7f9211c4-9876-4321-ba09-112233445566",
        "ticket_number": "ECO-2026-F98A12",
        "municipality_id": "22222222-2222-2222-2222-222222222201",
        "squad_id": "44444444-4444-4444-4444-444444444401",
        "category_id": "11111111-1111-1111-1111-111111111101",
        "status": "RECEIVED",
        "priority": "MEDIUM",
        "latitude": -8.13845,
        "longitude": -79.04123,
        "address_reference": "Av. Larco 1250, frente a Parque Santa Edelmira",
        "photo_before_url": "/uploads/tickets/3f9a1b2c4d5e_1792731800000.webp",
        "is_anonymous": true,
        "created_at": "2026-10-23T05:20:00.000Z"
      },
      "municipality": {
        "id": "22222222-2222-2222-2222-222222222201",
        "name": "Municipalidad Distrital de Víctor Larco Herrera"
      },
      "squad": {
        "id": "44444444-4444-4444-4444-444444444401",
        "name": "Cuadrilla Alfa - Buenos Aires / Costanera"
      }
    }
  }
  ```

---

#### 7. Seguimiento por Código de Ticket (`GET /api/v1/mobile/citizen/track/:ticketNumber`)
Rastreo público en 4 fases sin necesidad de iniciar sesión.
* **Seguridad:** Público.
* **URL Ejemplo:** `GET /api/v1/mobile/citizen/track/ECO-2026-49C03E`
* **Ejemplo Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "ticket": {
        "id": "9c0dc764-4447-4a07-884a-0d4b9f090097",
        "ticket_number": "ECO-2026-49C03E",
        "status": "RESOLVED",
        "priority": "MEDIUM",
        "latitude": -8.13845,
        "longitude": -79.04123,
        "address_reference": "Av. Larco 1250, frente al parque Santa Edelmira",
        "photo_before_url": "/uploads/tickets/478610d11cddc0d79144407938424bdb_1792721862688.webp",
        "photo_after_url": "/uploads/resolutions/820687662484087de7ac656418572943_1792721895305.webp",
        "citizen_rating": 5,
        "citizen_feedback": "Excelente trabajo de la cuadrilla Alfa, llegaron rápido y dejaron la calle limpia.",
        "municipality_name": "Municipalidad Distrital de Víctor Larco Herrera",
        "category_name": "Basura Acumulada en Vía Pública",
        "squad_name": "Cuadrilla Alfa - Buenos Aires / Costanera",
        "distance_to_incident_meters": 5.9,
        "created_at": "2026-10-23T02:17:42.741Z",
        "resolved_at": "2026-10-23T02:18:15.314Z"
      },
      "stages": [
        { "key": "RECEIVED", "label": "Reporte Recibido", "completed": true },
        { "key": "IN_REVIEW", "label": "En Despacho / Asignado", "completed": true },
        { "key": "IN_PROGRESS", "label": "Cuadrilla en Sitio", "completed": true },
        { "key": "RESOLVED", "label": "Limpieza Culminada", "completed": true }
      ],
      "timeline": [
        {
          "id": "log-001",
          "previous_status": null,
          "new_status": "RECEIVED",
          "reason": "Reporte ambiental móvil registrado y enrutado por PostGIS",
          "created_at": "2026-10-23T02:17:42.741Z"
        },
        {
          "id": "log-002",
          "previous_status": "IN_REVIEW",
          "new_status": "IN_PROGRESS",
          "reason": "Cuadrilla SEGAT arribó al sitio e inició labores de limpieza",
          "created_at": "2026-10-23T02:18:00.000Z"
        },
        {
          "id": "log-003",
          "previous_status": "IN_PROGRESS",
          "new_status": "RESOLVED",
          "reason": "Cierre operativo verificado en campo con foto del Después y validación GPS < 50m",
          "created_at": "2026-10-23T02:18:15.314Z"
        }
      ]
    }
  }
  ```

---

#### 8. Casos Resueltos e Impacto Comunitario (`GET /api/v1/mobile/citizen/community-impact`)
Visualización de zonas recuperadas con fotos comparativas del "Antes vs Después", peso en kg retirado y tiempo de respuesta para incentivar el civismo.
* **Seguridad:** Público.
* **Query Params:** `?limit=25` (Opcional, default 25).
* **Ejemplo Response (200 OK):**
  ```json
  {
    "success": true,
    "count": 10,
    "data": [
      {
        "ticket_number": "ECO-2026-49C03E",
        "municipality": "Municipalidad Distrital de Víctor Larco Herrera",
        "category": "Basura Acumulada en Vía Pública",
        "latitude": -8.13845,
        "longitude": -79.04123,
        "photo_before_url": "/uploads/tickets/478610d11cddc0d79144407938424bdb_1792721862688.webp",
        "photo_after_url": "/uploads/resolutions/820687662484087de7ac656418572943_1792721895305.webp",
        "weight_collected_kg": 320.0,
        "response_time_minutes": 45,
        "rating": 5,
        "resolved_at": "2026-10-23T02:18:15.314Z"
      }
    ]
  }
  ```

---

#### 9. Calificar Servicio SEGAT (`POST /api/v1/mobile/citizen/tickets/:id/rate`)
Puntuación de 1 a 5 estrellas una vez que el ticket alcanza el estado `RESOLVED`.
* **Seguridad:** Público.
* **Cuerpo de la Petición:**
  ```json
  {
    "rating": 5,
    "feedback": "Excelente servicio, la cuadrilla dejó la berma central completamente limpia y desinfectada."
  }
  ```

---

### MÓDULO IV: Operación en Campo para Supervisores SEGAT

#### 10. Bandeja de Ruta y Deep Links (`GET /api/v1/mobile/segat/my-route`)
Devuelve los tickets pendientes asignados a la cuadrilla del supervisor autenticado, con orden de prioridad y enlaces listos para abrir Waze y Google Maps en 1 toque.
* **Seguridad:** Requiere Token (`Bearer JWT`) con rol `SEGAT` o `MUNICIPALIDAD`.
* **Ejemplo Response (200 OK):**
  ```json
  {
    "success": true,
    "count": 2,
    "data": [
      {
        "id": "e1111111-1111-1111-1111-111111111101",
        "ticket_number": "ECO-2026-VL003",
        "status": "RECEIVED",
        "priority": "HIGH",
        "latitude": -8.144,
        "longitude": -79.046,
        "address_reference": "Calle El Cortijo con Calle Los Pinos",
        "description": "Desmonte de albañilería arrojado durante la madrugada obstaculizando el tránsito peatonal.",
        "photo_before_url": "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=600&auto=format&fit=crop",
        "squad_name": "Cuadrilla Alfa - Buenos Aires / Costanera",
        "vehicle_plate": "T1K-892",
        "waze_deep_link": "https://waze.com/ul?ll=-8.144,-79.046&navigate=yes",
        "google_maps_link": "https://www.google.com/maps/dir/?api=1&destination=-8.144,-79.046"
      }
    ]
  }
  ```

---

#### 11. Marcar Inicio de Labores (`PATCH /api/v1/mobile/segat/tickets/:id/start-work`)
Notifica al sistema y al ciudadano que la cuadrilla llegó físicamente al punto y comenzó la recolección.
* **Seguridad:** Requiere Token (`Bearer JWT`).
* **Ejemplo Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Ticket ECO-2026-VL003 puesto en marcha (IN_PROGRESS)",
    "data": {
      "ticket_id": "e1111111-1111-1111-1111-111111111101",
      "status": "IN_PROGRESS"
    }
  }
  ```

---

#### 12. Cierre Operativo con Validación Antifraude < 50m (`POST /api/v1/mobile/segat/tickets/:id/close`)
El supervisor debe tomar la foto del lugar limpio (`photo_after`) in situ y enviar sus coordenadas GPS actuales.
* **Seguridad:** Requiere Token (`Bearer JWT`).
* **Content-Type:** `multipart/form-data`.
* **Campos del Formulario:**
  | Campo | Tipo | Obligatorio | Regla Técnica y de Negocio |
  |---|---|---|---|
  | `photo_after` | `File` (Binario) | **Sí** | Foto tomada en vivo con la cámara. |
  | `closure_latitude` | `number` | **Sí** | Latitud GPS actual del supervisor |
  | `closure_longitude` | `number` | **Sí** | Longitud GPS actual del supervisor |
  | `checklist_area_cleaned` | `boolean` | No | Default `true`. Barrido y desinfección culminados. |
  | `checklist_waste_disposed` | `boolean` | No | Default `true`. Traslado a compactador/botadero formal. |
  | `checklist_truck_weight_kg` | `number` | No | Peso estimado recogido (ej. `320.0`) |
  | `supervisor_notes` | `string` | No | Comentarios del supervisor sobre la cuadrilla |

* **Regla Antifraude PostGIS (`ST_DistanceSphere`):**
  $$\text{Distancia} = \text{ST\_DistanceSphere}(\text{location\_ticket}, \text{ST\_MakePoint}(\text{closure\_lon}, \text{closure\_lat}))$$
  * Si $\text{Distancia} \le 50\text{ metros}$: **Aprobado**. Estado pasa a `RESOLVED`.
  * Si $\text{Distancia} > 50\text{ metros}$: **Rechazo estricto con HTTP 422**.

* **Ejemplo Response - Aprobado (201 Created):**
  ```json
  {
    "success": true,
    "message": "Ticket ECO-2026-VL003 cerrado con éxito. Distancia validada: 6.4m.",
    "data": {
      "ticket_id": "e1111111-1111-1111-1111-111111111101",
      "ticket_number": "ECO-2026-VL003",
      "status": "RESOLVED",
      "distance_meters": 6.4,
      "resolution": {
        "id": "res-uuid-1234",
        "photo_after_url": "/uploads/resolutions/820687662484087de7ac656418572943_1792732500000.webp",
        "distance_to_incident_meters": 6.4,
        "created_at": "2026-10-23T05:25:00.000Z"
      }
    }
  }
  ```

* **Ejemplo Response - Rechazo Antifraude (422 Unprocessable Entity):**
  ```json
  {
    "success": false,
    "statusCode": 422,
    "error": "Unprocessable Entity",
    "message": "Validación antifraude fallida: El supervisor se encuentra a 84.3 metros del incidente. El cierre operativo exige estar a menos de 50 metros.",
    "distance_meters": 84.3,
    "max_allowed_meters": 50,
    "path": "/api/v1/mobile/segat/tickets/e1111111-1111-1111-1111-111111111101/close",
    "method": "POST",
    "timestamp": "2026-10-23T05:25:12.000Z"
  }
  ```

---

#### 13. Sincronización en Lote para Operación Offline (`POST /api/v1/mobile/segat/offline-sync`)
Permite a la aplicación móvil almacenar cierres en la base de datos local SQLite/Realm cuando la cuadrilla ingresa a zonas sin cobertura móvil (ej. orilla de playa o descampados) y enviarlos en bloque cuando recupera conexión 4G/WiFi.
* **Seguridad:** Requiere Token (`Bearer JWT`).
* **Content-Type:** `application/json`.
* **Cuerpo de la Petición:**
  ```json
  {
    "closures": [
      {
        "ticket_id": "e1111111-1111-1111-1111-111111111101",
        "closure_latitude": -8.14401,
        "closure_longitude": -79.04602,
        "photo_after_url": "/uploads/resolutions/offline_cache_01.webp",
        "checklist_area_cleaned": true,
        "checklist_waste_disposed": true,
        "supervisor_notes": "Sincronizado tras recuperar cobertura en Av. Larco"
      }
    ]
  }
  ```

---

## 3. Reglas Técnicas y Control de Hardware en el Cliente Móvil

Para asegurar la integridad probatoria y la experiencia de usuario ("Cero Fricción"), el desarrollador móvil debe implementar obligatoriamente las siguientes directivas:

### 3.1. Restricción Estricta de Cámara (Bloqueo de Galería)
* **Regla:** En el Clic 1 del Ciudadano (`photo_before`) y en el Cierre del Supervisor (`photo_after`), la app móvil debe invocar exclusivamente `ImagePicker.openCamera()` / `launchCamera()` con la propiedad `source: Camera` nativa.
* **Prohibición:** Está terminantemente prohibido habilitar el selector de carrete/galería (`source: Gallery`). Esto previene el fraude por subida de fotos descargadas de internet o fotos tomadas en días/meses anteriores.
* **Compresión en el Cliente:** Antes de subir el archivo multipart al servidor, la app debe redimensionar la imagen a un ancho máximo de **1600px** con compresión JPEG/WebP al **80% de calidad**. Esto reduce el peso de ~5MB a ~300KB, permitiendo un envío instantáneo incluso con señal móvil 3G deficiente.

### 3.2. Captura de GPS de Alta Precisión
* Se debe configurar el proveedor de ubicación en modo `LocationAccuracy.high` (GPS satelital asistido).
* La app debe esperar a que el error de precisión (`accuracy`) sea menor a **15 metros** antes de registrar la coordenada.
* Si el GPS está desactivado, la app debe solicitar amigablemente su activación con el diálogo nativo del sistema operativo.

### 3.3. Manejo de URLs Multimedia en Vistas Móviles
Como las fotos se guardan en el servidor como rutas relativas (`/uploads/tickets/nombre.webp`), en la aplicación móvil se debe implementar una función utilitaria para resolver la URL absoluta:
```typescript
/**
 * Resuelve la URL absoluta de una fotografía para renderizar en componentes <Image />
 */
export function resolveImageUrl(rawUrl?: string): string {
  if (!rawUrl) {
    return 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=600&auto=format&fit=crop';
  }
  if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
    return rawUrl;
  }
  const BASE_HOST = 'https://ecoreporta.juanangel.me';
  return `${BASE_HOST}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
}
```

---

## 4. Esquema de Base de Datos y Preparación para Google OAuth 2.0

La base de datos PostgreSQL/PostGIS ya se encuentra migrada y preparada para admitir inicio de sesión con Google sin alterar la autenticación por contraseña actual.

### 4.1. Estructura de la Tabla `users`
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  municipality_id UUID REFERENCES municipalities(id) ON DELETE CASCADE,
  role VARCHAR(30) DEFAULT 'CIUDADANO',
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  phone VARCHAR(50),
  password_hash VARCHAR(255) NULL,            -- Nullable para usuarios de Google
  oauth_provider VARCHAR(30) DEFAULT 'LOCAL', -- 'LOCAL' o 'GOOGLE'
  google_id VARCHAR(255) NULL,                -- ID de cuenta Google (sub)
  avatar_url VARCHAR(500) NULL,               -- Foto de perfil provista por Google
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 4.2. Contrato Previsto para Google Sign-In Móvil
Cuando se integre el botón *"Continuar con Google"* en la app móvil, el flujo operará de la siguiente manera:
1. El SDK nativo de Google en la app móvil obtiene el `idToken`.
2. La app envía el token a: `POST /api/v1/auth/google`:
   ```json
   {
     "idToken": "eyJhbGciOiJSUzI1NiIsImtpZCI6...",
     "role": "CIUDADANO"
   }
   ```
3. El backend verifica la autenticidad con las librerías oficiales de Google Auth, busca si el email ya existe:
   * Si existe, vincula el `google_id` y emite el par de tokens JWT corporativos de EcoReportes.
   * Si no existe, crea el usuario con `oauth_provider = 'GOOGLE'` y `password_hash = NULL`, emitiendo los tokens de inmediato.

---

## 5. Guía de Pantallas, Flujos y Paleta Visual Oficial

### 5.1. Paleta de Colores Corporativa Oficial (Blanco y Verde Esmeralda)
Para mantener estricta coherencia visual con los portales web y la identidad de EcoReportes, la App Móvil debe emplear los siguientes códigos hexadecimales:

| Nombre del Color | Código HEX | Uso en Interfaz Móvil |
|---|---|---|
| **Blanco Nieve** | `#FFFFFF` | Fondos de tarjetas, modales y barras de navegación |
| **Gris Fondo Suave** | `#F8FAFC` | Fondo general de las pantallas (`scaffoldBackgroundColor`) |
| **Verde Menta Claro** | `#ECFDF5` | Badges de éxito, chips seleccionados y halos de acento |
| **Verde Esmeralda Primario** | `#10B981` | Botones de acción principal (FAB, Enviar, Llamar) |
| **Verde Corporativo Oscuro** | `#059669` | Encabezados de pantalla, íconos activos y bordes |
| **Verde Bosque Profundo** | `#064E3B` | Títulos principales, AppBar y elementos de máximo contraste |
| **Ámbar Preventivo** | `#D97706` | Estado `IN_PROGRESS` (En atención) y alerta de prioridad alta |
| **Rojo Alerta** | `#DC2626` | Estado `CRITICAL`, botón de pánico ambiental y error 422 |

---

### 5.2. Mapa de Navegación Móvil Recomendado

```
                   ┌────────────────────────────────────────┐
                   │           App EcoReportes              │
                   └───────────────────┬────────────────────┘
                                       │
            ┌──────────────────────────┴──────────────────────────┐
            ▼                                                     ▼
┌───────────────────────┐                             ┌───────────────────────┐
│     ROL CIUDADANO     │                             │       ROL SEGAT       │
└───────────┬───────────┘                             └───────────┬───────────┘
            │                                                     │
 ┌──────────┴─────────────────────┐                    ┌──────────┴─────────────────────┐
 │ 1. Flujo Ultrarápido (3 clics) │                    │ 1. Login Institucional SEGAT   │
 │    • Clic 1: Cámara + GPS vivo │                    │ 2. Hoja de Ruta Diaria (Lista) │
 │    • Clic 2: Categoría y Guía  │                    │ 3. Mapa de Cuadrante Asignado  │
 │    • Clic 3: Enviar (PostGIS)  │                    │ 4. "Cómo llegar" (Waze/G.Maps) │
 │ 2. Rastreo por Código de Ticket│                    │ 5. Botón "Iniciar Limpieza"    │
 │ 3. Casos Resueltos (Antes/Dsp) │                    │ 6. Cierre con Cámara in situ   │
 │ 4. Calificación (1 a 5★)       │                    │    + Validación Antifraude <50m│
 └────────────────────────────────┘                    └────────────────────────────────┘
```

---

## 6. Credenciales y Entornos de Prueba Inmediata

Todas las cuentas se encuentran verificadas y activas en `https://ecoreporta.juanangel.me/`:

| Rol en App Móvil | Correo Electrónico | Contraseña | Jurisdicción / Entorno |
|---|---|---|---|
| **SEGAT (Supervisor Cuadrilla Alfa)** | `supervisor.alfa@segat.gob.pe` | `EcoReportes2026!` | Municipalidad Distrital de Víctor Larco Herrera (Turno Mañana, Camión T1K-892) |
| **MUNICIPALIDAD (Gestor Víctor Larco)** | `medioambiente@munivictorlarco.gob.pe` | `EcoReportes2026!` | Víctor Larco Herrera (10 tickets activos/resueltos para probar) |
| **MUNICIPALIDAD (Gestor Trujillo)** | `atencion@munitrujillo.gob.pe` | `EcoReportes2026!` | Trujillo Centro y Norte (8 tickets activos/resueltos para probar) |
| **SUPER_ADMIN (Auditoría Central)** | `superadmin@ecoreportes.pe` | `EcoReportes2026!` | Consola Nacional |
| **CIUDADANO (Modo Anónimo)** | *(No requiere login)* | *(Ninguna)* | Envío directo a `POST /api/v1/mobile/citizen/tickets` con `is_anonymous: true` |

---
*EcoReportes SaaS B2G Perú &copy; 2026 • Plataforma de Gestión Territorial y Participación Ciudadana*
