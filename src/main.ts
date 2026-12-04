import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import * as path from 'path';
import * as fs from 'fs';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('EcoReportesBootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const port = process.env.PORT || 3005;
  const apiPrefix = process.env.API_PREFIX || 'api/v1';

  // 1. Seguridad HTTP con Helmet
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false, // Permite cargar CSS/JS en Swagger UI
    }),
  );

  // 2. Habilitación de CORS para Frontend Web y App Móvil
  app.enableCors({
    origin: '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  // 3. Validación estricta de DTOs con class-validator
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // 4. Servir archivos estáticos subidos (Fotografías de tickets y cierres)
  const uploadDir = path.resolve(process.env.UPLOAD_DIR || './uploads');
  app.useStaticAssets(uploadDir, {
    prefix: '/uploads/',
  });

  // 4.1. Servir Frontend Web SPA compilado (Directorio frontend/dist)
  const frontendDist = path.resolve(process.cwd(), 'frontend/dist');
  if (fs.existsSync(frontendDist)) {
    app.useStaticAssets(frontendDist, {
      prefix: '/',
    });
  }

  // 5. Prefijo global para las APIs (excluyendo rutas del portal web, descargas y health)
  app.setGlobalPrefix(apiPrefix, {
    exclude: ['/', 'portal', 'health', 'download/app', 'download/apk'],
  });

  // 6. Configuración de Swagger / OpenAPI con Tema Blanco y Verde
  const customCss = `
    .topbar { background-color: #064E3B !important; }
    .topbar .link { color: #FFFFFF !important; font-weight: bold; }
    .topbar-wrapper img { content: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="%2310B981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a10 10 0 1 0 10 10H12V2z"></path><path d="M12 12 2.1 7.1"></path><path d="m12 12 5.3 8.7"></path></svg>'); }
    .swagger-ui .btn.authorize { background-color: #059669; color: white; border-color: #059669; }
    .swagger-ui .btn.authorize svg { fill: white; }
    .swagger-ui .opblock.opblock-post { border-color: #10B981; background: rgba(16, 185, 129, 0.05); }
    .swagger-ui .opblock.opblock-get { border-color: #059669; background: rgba(5, 150, 105, 0.05); }
    .swagger-ui .opblock-summary-method { background: #059669 !important; border-radius: 6px; }
    .swagger-ui .opblock.opblock-patch .opblock-summary-method { background: #0D9488 !important; }
    .swagger-ui section.models { border-color: #A7F3D0; }
  `;

  const config = new DocumentBuilder()
    .setTitle('🌿 EcoReportes API - Plataforma SaaS B2G')
    .setDescription(
      'Documentación OpenAPI interactiva del Backend Central de EcoReportes.\n\n' +
        '### 4 Roles del Sistema:\n' +
        '- **SUPER_ADMIN**: Dueño del SaaS. Habilita/suspende municipalidades y configura geocercas.\n' +
        '- **MUNICIPALIDAD**: Cliente institucional aislado por `municipality_id`. Tablero Kanban, Mapa de Calor y despacho.\n' +
        '- **SEGAT**: Supervisor de Cuadrilla móvil. Cierre operativo con validación antifraude obligatoria (< 50m).\n' +
        '- **CIUDADANO**: Reporte rápido (< 20s), modo anónimo y tracking de impacto comunitario.\n\n' +
        '### Motor Geoespacial PostGIS:\n' +
        '- Coordenadas espaciales estándar **WGS 84 (SRID 4326)**.\n' +
        '- Enrutamiento automático con `ST_Contains`.\n' +
        '- Validación antifraude con `ST_DistanceSphere`.\n',
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Ingrese su Access Token JWT emitido en /auth/login',
        in: 'header',
      },
      'JWT-auth',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document, {
    customCss,
    customSiteTitle: 'EcoReportes API | Documentación Swagger',
  });

  await app.listen(port);
  logger.log(`=======================================================`);
  logger.log(`🌿 EcoReportes Backend iniciado en puerto: ${port}`);
  logger.log(`🌐 Portal Web & Demostración: http://localhost:${port}/portal`);
  logger.log(`📘 Documentación Swagger:     http://localhost:${port}/docs`);
  logger.log(`⚡ API Health Check:          http://localhost:${port}/health`);
  logger.log(`🚀 Base API URL:              http://localhost:${port}/${apiPrefix}`);
  logger.log(`=======================================================`);
}

bootstrap();
