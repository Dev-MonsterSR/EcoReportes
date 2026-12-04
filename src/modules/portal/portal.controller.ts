import { Controller, Get, Res } from '@nestjs/common';
import { Response } from 'express';
import { Public } from '../../common/guards/jwt-auth.guard';
import { ApiTags, ApiExcludeEndpoint } from '@nestjs/swagger';
import * as path from 'path';
import * as fs from 'fs';

@ApiTags('0. Portal Web y Demostración')
@Controller()
export class PortalController {
  @Public()
  @Get()
  @ApiExcludeEndpoint()
  getRoot(@Res() res: Response) {
    const distIndexPath = path.resolve(process.cwd(), 'frontend/dist/index.html');
    if (fs.existsSync(distIndexPath)) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.sendFile(distIndexPath);
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(this.renderHtml());
  }

  @Public()
  @Get('download/app')
  @ApiExcludeEndpoint()
  downloadApp(@Res() res: Response) {
    const apkPath = path.resolve(process.cwd(), 'uploads/apk/EcoReportes.apk');
    if (fs.existsSync(apkPath)) {
      return res.download(apkPath, 'EcoReportes.apk');
    }
    return res.redirect('/uploads/apk/EcoReportes.apk');
  }

  @Public()
  @Get('download/apk')
  @ApiExcludeEndpoint()
  downloadApk(@Res() res: Response) {
    const apkPath = path.resolve(process.cwd(), 'uploads/apk/EcoReportes.apk');
    if (fs.existsSync(apkPath)) {
      return res.download(apkPath, 'EcoReportes.apk');
    }
    return res.redirect('/uploads/apk/EcoReportes.apk');
  }

  @Public()
  @Get('portal')
  @ApiExcludeEndpoint()
  getPortal(@Res() res: Response) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(this.renderHtml());
  }

  @Public()
  @Get('health')
  getHealth() {
    return {
      status: 'UP',
      app: 'EcoReportes Backend SaaS',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      geospatial_engine: 'PostGIS (SRID 4326)',
      anti_fraud_threshold_meters: 50,
      roles_supported: ['SUPER_ADMIN', 'MUNICIPALIDAD', 'SEGAT', 'CIUDADANO'],
    };
  }

  private renderHtml(): string {
    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>EcoReportes | Plataforma SaaS B2G de Limpieza Pública y GIS</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg-primary: #FFFFFF;
      --bg-surface: #F8FAF9;
      --bg-surface-elevated: #FFFFFF;
      --color-primary: #059669;
      --color-primary-hover: #047857;
      --color-primary-light: #ECFDF5;
      --color-primary-border: #A7F3D0;
      --color-secondary: #10B981;
      --color-text-main: #064E3B;
      --color-text-muted: #4B5563;
      --color-card-border: #E2E8F0;
      --radius-lg: 16px;
      --radius-md: 10px;
      --shadow-sm: 0 2px 8px rgba(5, 150, 105, 0.06);
      --shadow-md: 0 8px 24px rgba(5, 150, 105, 0.10);
      --shadow-lg: 0 16px 40px rgba(5, 150, 105, 0.14);
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    body {
      background: linear-gradient(180deg, #F0FDF4 0%, #FFFFFF 30%, #F8FAF9 100%);
      color: var(--color-text-main);
      min-height: 100vh;
      line-height: 1.6;
    }

    /* Top Navigation */
    header {
      background: rgba(255, 255, 255, 0.92);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--color-primary-border);
      position: sticky;
      top: 0;
      z-index: 100;
      padding: 1rem 2rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      text-decoration: none;
      color: var(--color-text-main);
    }

    .brand-icon {
      width: 42px;
      height: 42px;
      background: linear-gradient(135deg, #059669 0%, #10B981 100%);
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 22px;
      box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35);
    }

    .brand-title {
      font-size: 1.35rem;
      font-weight: 800;
      letter-spacing: -0.5px;
      color: #064E3B;
    }

    .brand-title span {
      color: #10B981;
    }

    .badge-saas {
      background: var(--color-primary-light);
      color: var(--color-primary);
      font-size: 0.75rem;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 20px;
      border: 1px solid var(--color-primary-border);
    }

    .nav-actions {
      display: flex;
      gap: 12px;
      align-items: center;
    }

    .btn {
      padding: 8px 18px;
      border-radius: var(--radius-md);
      font-size: 0.9rem;
      font-weight: 600;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      transition: all 0.2s ease;
      cursor: pointer;
      border: none;
    }

    .btn-primary {
      background: #059669;
      color: #FFFFFF;
      box-shadow: 0 4px 12px rgba(5, 150, 105, 0.25);
    }

    .btn-primary:hover {
      background: #047857;
      transform: translateY(-1px);
    }

    .btn-outline {
      background: #FFFFFF;
      color: #059669;
      border: 1.5px solid #059669;
    }

    .btn-outline:hover {
      background: #ECFDF5;
    }

    /* Hero Section */
    .hero {
      max-width: 1200px;
      margin: 3rem auto 2rem;
      padding: 0 1.5rem;
      text-align: center;
    }

    .hero-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: #ECFDF5;
      color: #047857;
      padding: 6px 16px;
      border-radius: 30px;
      font-size: 0.85rem;
      font-weight: 700;
      border: 1px solid #A7F3D0;
      margin-bottom: 1.5rem;
    }

    .hero h1 {
      font-size: 3rem;
      font-weight: 800;
      color: #064E3B;
      letter-spacing: -1.2px;
      line-height: 1.15;
      margin-bottom: 1.25rem;
    }

    .hero h1 span {
      background: linear-gradient(135deg, #059669 0%, #10B981 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .hero p {
      font-size: 1.15rem;
      color: var(--color-text-muted);
      max-width: 780px;
      margin: 0 auto 2.5rem;
    }

    /* Roles Grid */
    .section {
      max-width: 1200px;
      margin: 2.5rem auto;
      padding: 0 1.5rem;
    }

    .section-title {
      font-size: 1.6rem;
      font-weight: 800;
      color: #064E3B;
      margin-bottom: 0.5rem;
    }

    .section-desc {
      color: var(--color-text-muted);
      margin-bottom: 1.5rem;
    }

    .roles-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 1.5rem;
      margin-bottom: 3rem;
    }

    .role-card {
      background: #FFFFFF;
      border: 1.5px solid #E2E8F0;
      border-radius: var(--radius-lg);
      padding: 1.75rem;
      box-shadow: var(--shadow-sm);
      transition: all 0.25s ease;
      position: relative;
      overflow: hidden;
    }

    .role-card:hover {
      transform: translateY(-4px);
      box-shadow: var(--shadow-md);
      border-color: #A7F3D0;
    }

    .role-badge {
      display: inline-block;
      font-size: 0.72rem;
      font-weight: 800;
      padding: 4px 10px;
      border-radius: 6px;
      margin-bottom: 1rem;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .role-saas { background: #E0E7FF; color: #4338CA; }
    .role-muni { background: #ECFDF5; color: #059669; }
    .role-segat { background: #FEF3C7; color: #D97706; }
    .role-citizen { background: #F3E8FF; color: #7E22CE; }

    .role-title {
      font-size: 1.25rem;
      font-weight: 700;
      color: #064E3B;
      margin-bottom: 0.5rem;
    }

    .role-device {
      font-size: 0.82rem;
      color: #6B7280;
      margin-bottom: 1rem;
      font-weight: 600;
    }

    .role-list {
      list-style: none;
      font-size: 0.88rem;
      color: #374151;
    }

    .role-list li {
      margin-bottom: 8px;
      display: flex;
      align-items: flex-start;
      gap: 8px;
    }

    .role-list li::before {
      content: "✓";
      color: #059669;
      font-weight: 800;
    }

    /* Core Features Banner */
    .features-card {
      background: linear-gradient(135deg, #064E3B 0%, #059669 100%);
      color: #FFFFFF;
      border-radius: 20px;
      padding: 3rem;
      margin-bottom: 3rem;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 2rem;
      box-shadow: var(--shadow-lg);
    }

    .feature-item h3 {
      font-size: 1.25rem;
      margin-bottom: 0.5rem;
      display: flex;
      align-items: center;
      gap: 10px;
      color: #A7F3D0;
    }

    .feature-item p {
      font-size: 0.95rem;
      color: #E2E8F0;
      line-height: 1.6;
    }

    /* Live GIS Simulator */
    .simulator-card {
      background: #FFFFFF;
      border: 1.5px solid #A7F3D0;
      border-radius: var(--radius-lg);
      padding: 2rem;
      box-shadow: var(--shadow-md);
      margin-bottom: 3rem;
    }

    .simulator-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2rem;
      margin-top: 1.5rem;
    }

    @media (max-width: 768px) {
      .simulator-grid { grid-template-columns: 1fr; }
      .hero h1 { font-size: 2.2rem; }
    }

    .sim-panel {
      background: #F8FAF9;
      border: 1px solid #E2E8F0;
      border-radius: var(--radius-md);
      padding: 1.5rem;
    }

    .sim-panel h4 {
      font-size: 1.05rem;
      color: #064E3B;
      margin-bottom: 1rem;
      font-weight: 700;
    }

    .sim-input-group {
      margin-bottom: 1rem;
    }

    .sim-input-group label {
      display: block;
      font-size: 0.8rem;
      font-weight: 600;
      color: #374151;
      margin-bottom: 4px;
    }

    .sim-input {
      width: 100%;
      padding: 10px 12px;
      border-radius: 8px;
      border: 1.5px solid #D1D5DB;
      font-size: 0.9rem;
      outline: none;
    }

    .sim-input:focus {
      border-color: #059669;
    }

    .sim-result {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 1rem;
      margin-top: 1rem;
      font-size: 0.88rem;
      font-family: monospace;
      color: #064E3B;
    }

    /* Footer */
    footer {
      background: #FFFFFF;
      border-top: 1px solid #E2E8F0;
      padding: 2rem;
      text-align: center;
      color: #6B7280;
      font-size: 0.85rem;
      margin-top: 4rem;
    }
  </style>
</head>
<body>

  <!-- Top Header -->
  <header>
    <a href="/portal" class="brand">
      <div class="brand-icon">🌱</div>
      <div>
        <div class="brand-title">Eco<span>Reportes</span></div>
      </div>
      <span class="badge-saas">SaaS B2G v1.0</span>
    </a>
    <div class="nav-actions">
      <a href="/docs" target="_blank" class="btn btn-outline">
        📘 OpenAPI / Swagger
      </a>
      <a href="/health" target="_blank" class="btn btn-primary">
        ⚡ API Health Check
      </a>
    </div>
  </header>

  <!-- Hero Section -->
  <section class="hero">
    <div class="hero-pill">🌿 Ecosistema Tecnológico de Gestión Ambiental PostGIS</div>
    <h1>Conectando la <span>Voz Ciudadana</span> con la <span>Acción Operativa SEGAT</span></h1>
    <p>
      Plataforma SaaS B2G de misión crítica con enrutamiento espacial 100% automático (PostGIS), validación antifraude de proximidad (&lt; 50m), aislamiento multi-inquilino y trazabilidad estricta.
    </p>
    <div>
      <a href="/docs" target="_blank" class="btn btn-primary" style="padding: 12px 28px; font-size: 1rem;">
        🚀 Explorar API Swagger Interactiva
      </a>
    </div>
  </section>

  <!-- 4 Roles Section -->
  <section class="section">
    <h2 class="section-title">Arquitectura de 4 Roles y 2 Entornos Clientes</h2>
    <p class="section-desc">Control de acceso estricto basado en roles (RBAC) y aislamiento multi-tenant por jurisdicción municipal.</p>

    <div class="roles-grid">
      <!-- Rol 1: SUPER_ADMIN -->
      <div class="role-card">
        <span class="role-badge role-saas">Web • SaaS Owner</span>
        <h3 class="role-title">1. SUPER_ADMIN</h3>
        <p class="role-device">💻 Consola Web Central de Administración</p>
        <ul class="role-list">
          <li>Habilita, suspende o da de baja municipalidades.</li>
          <li>Configura geocercas poligonales PostGIS (SRID 4326).</li>
          <li>Gestiona el catálogo global de categorías.</li>
          <li>Métricas globales de tráfico y salud de APIs.</li>
        </ul>
      </div>

      <!-- Rol 2: MUNICIPALIDAD -->
      <div class="role-card">
        <span class="role-badge role-muni">Web • Tenant</span>
        <h3 class="role-title">2. MUNICIPALIDAD</h3>
        <p class="role-device">🏛️ Portal Web de Gestión Institucional</p>
        <ul class="role-list">
          <li>Aislamiento estricto por <code>municipality_id</code>.</li>
          <li>Despacho en Tablero Kanban interactivo.</li>
          <li>Mapa de Calor GIS y reasignación de cuadrillas.</li>
          <li>KPIs: Tiempos de respuesta y satisfacción.</li>
        </ul>
      </div>

      <!-- Rol 3: SEGAT -->
      <div class="role-card">
        <span class="role-badge role-segat">Móvil • Operativo</span>
        <h3 class="role-title">3. SEGAT (Cuadrilla)</h3>
        <p class="role-device">📱 App Móvil de Cuadrilla de Limpieza</p>
        <ul class="role-list">
          <li>Ruta diaria con navegación Waze/Maps.</li>
          <li>Transición a <code>IN_PROGRESS</code> al arribar.</li>
          <li>Cierre obligatorio con foto del "Después".</li>
          <li><b>Validación antifraude obligatoria &lt; 50 metros</b>.</li>
        </ul>
      </div>

      <!-- Rol 4: CIUDADANO -->
      <div class="role-card">
        <span class="role-badge role-citizen">Móvil / Web</span>
        <h3 class="role-title">4. CIUDADANO</h3>
        <p class="role-device">📲 Cero Fricción (&lt; 20 segundos)</p>
        <ul class="role-list">
          <li>Reporte en 3 pasos: Foto + GPS + Categoría.</li>
          <li><b>Modo Anónimo</b> con purga de metadatos EXIF.</li>
          <li>Tracking en tiempo real y calificación (1-5★).</li>
          <li>Mapa público de Impacto Comunitario.</li>
        </ul>
      </div>
    </div>
  </section>

  <!-- Core Rules Feature Banner -->
  <section class="section">
    <div class="features-card">
      <div class="feature-item">
        <h3>📍 Enrutamiento PostGIS 100% Automático</h3>
        <p>Al reportar, el servidor ejecuta <code>ST_Contains(geofence, ST_MakePoint(lon, lat))</code> para identificar la municipalidad y despachar a la cuadrilla SEGAT del cuadrante o con menor carga laboral activa.</p>
      </div>
      <div class="feature-item">
        <h3>🛡️ Validación Antifraude (&lt; 50 metros)</h3>
        <p>Al cerrar el ticket, el servidor calcula <code>ST_DistanceSphere</code> entre la coordenada original y la posición actual del supervisor. Si la distancia supera 50m, rechaza el cierre con <b>HTTP 422 Unprocessable Entity</b>.</p>
      </div>
      <div class="feature-item">
        <h3>🔒 Modo Anónimo & Privacidad EXIF</h3>
        <p>En reportes anónimos, el pipeline de imágenes purga metadatos EXIF sensibles (marcas de cámara, números de serie y geotags) y disocia la identidad del ciudadano de las vistas municipales.</p>
      </div>
    </div>
  </section>

  <!-- Live Simulator -->
  <section class="section">
    <div class="simulator-card">
      <h2 class="section-title">🧪 Simulador Interactivo de Lógica Geoespacial</h2>
      <p class="section-desc">Prueba en vivo las reglas de negocio de enrutamiento municipal y antifraude de 50 metros.</p>

      <div class="simulator-grid">
        <!-- Test 1: Geo Routing -->
        <div class="sim-panel">
          <h4>1. Prueba de Enrutamiento Municipal PostGIS</h4>
          <p style="font-size: 0.85rem; color: #4B5563; margin-bottom: 12px;">Coordenadas precargadas en Víctor Larco Herrera (Trujillo, Perú):</p>
          <div class="sim-input-group">
            <label>Latitud GPS</label>
            <input type="text" id="sim-lat" class="sim-input" value="-8.13845">
          </div>
          <div class="sim-input-group">
            <label>Longitud GPS</label>
            <input type="text" id="sim-lon" class="sim-input" value="-79.04123">
          </div>
          <button class="btn btn-primary" onclick="simulateRouting()">Verificar Enrutamiento</button>
          <div id="sim-routing-res" class="sim-result">
            📍 Enrutamiento: Municipalidad Distrital de Víctor Larco Herrera (Suscripción: ACTIVE)<br>
            🚛 Asignación: Cuadrilla Alfa - Sector Buenos Aires / Las Delicias
          </div>
        </div>

        <!-- Test 2: Antifraud -->
        <div class="sim-panel">
          <h4>2. Prueba Antifraude Proximidad (&lt; 50m)</h4>
          <p style="font-size: 0.85rem; color: #4B5563; margin-bottom: 12px;">Simula la posición GPS del supervisor de SEGAT:</p>
          <div class="sim-input-group">
            <label>Distancia simulada del supervisor</label>
            <select id="sim-dist" class="sim-input" onchange="simulateDistance()">
              <option value="18.5">18.5 metros (En el sitio - Permitido)</option>
              <option value="42.0">42.0 metros (En el sitio - Permitido)</option>
              <option value="84.3">84.3 metros (Lejos - RECHAZADO 422)</option>
              <option value="420.0">420 metros (Desde la base - RECHAZADO 422)</option>
            </select>
          </div>
          <button class="btn btn-outline" onclick="simulateDistance()">Evaluar Cierre</button>
          <div id="sim-fraud-res" class="sim-result" style="color: #059669; font-weight: 600;">
            ✅ Distancia: 18.5m &lt;= 50m. Cierre Operativo APROBADO.
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Footer -->
  <footer>
    <p><b>EcoReportes SaaS B2G</b> &copy; 2026. Plataforma de Limpieza Pública y Gestión Ambiental Inteligente.</p>
    <p style="margin-top: 4px;">Construido con Node.js, TypeScript, NestJS y PostgreSQL + PostGIS (EPSG:4326).</p>
  </footer>

  <script>
    function simulateRouting() {
      const lat = parseFloat(document.getElementById('sim-lat').value);
      const lon = parseFloat(document.getElementById('sim-lon').value);
      const res = document.getElementById('sim-routing-res');
      
      // Polígono Víctor Larco: lat: [-8.155, -8.120], lon: [-79.065, -79.025]
      if (lat >= -8.155 && lat <= -8.120 && lon >= -79.065 && lon <= -79.025) {
        res.innerHTML = "✅ <b>ST_Contains Match!</b><br>📍 Jurisdicción: Municipalidad Distrital de Víctor Larco Herrera<br>🚛 Cuadrilla Asignada: Cuadrilla Alfa - Turno Mañana<br>⏱️ SLA de Atención: 12 Horas";
        res.style.color = "#059669";
      } else if (lat >= -8.120 && lat <= -8.085 && lon >= -79.040 && lon <= -79.005) {
        res.innerHTML = "✅ <b>ST_Contains Match!</b><br>📍 Jurisdicción: Municipalidad Provincial de Trujillo<br>🚛 Cuadrilla Asignada: Cuadrilla Centro Histórico<br>⏱️ SLA de Atención: 24 Horas";
        res.style.color = "#059669";
      } else {
        res.innerHTML = "❌ <b>Fuera de Cobertura</b><br>El punto GPS no cae dentro de la geocerca de ninguna municipalidad activa.";
        res.style.color = "#DC2626";
      }
    }

    function simulateDistance() {
      const dist = parseFloat(document.getElementById('sim-dist').value);
      const res = document.getElementById('sim-fraud-res');
      if (dist <= 50.0) {
        res.innerHTML = "✅ <b>Distancia: " + dist + "m &lt;= 50m</b><br>Status: 200 OK - Cierre de Ticket Validado con Éxito.";
        res.style.color = "#059669";
      } else {
        res.innerHTML = "❌ <b>Distancia: " + dist + "m &gt; 50m</b><br>Status: 422 Unprocessable Entity - Validación antifraude fallida: El supervisor se encuentra fuera del rango de 50 metros del incidente.";
        res.style.color = "#DC2626";
      }
    }
  </script>
</body>
</html>`;
  }
}
