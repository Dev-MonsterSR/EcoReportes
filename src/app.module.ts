import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD, APP_FILTER } from '@nestjs/core';
import configuration from './config/configuration';

// Entidades
import { Municipality } from './database/entities/municipality.entity';
import { User } from './database/entities/user.entity';
import { SegatSquad } from './database/entities/segat-squad.entity';
import { Category } from './database/entities/category.entity';
import { Ticket } from './database/entities/ticket.entity';
import { TicketResolution } from './database/entities/ticket-resolution.entity';
import { TicketStatusLog } from './database/entities/ticket-status-log.entity';
import { AuditLog } from './database/entities/audit-log.entity';

// Módulos de Dominio
import { StorageModule } from './modules/storage/storage.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AuthModule } from './modules/auth/auth.module';
import { MunicipalitiesModule } from './modules/municipalities/municipalities.module';
import { SquadsModule } from './modules/squads/squads.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { TicketsModule } from './modules/tickets/tickets.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { PortalModule } from './modules/portal/portal.module';
import { MobileModule } from './modules/mobile/mobile.module';

// Filtros y Guards Globales
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';

@Module({
  imports: [
    // Variables de Entorno Globales
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),

    // Conexión Base de Datos PostgreSQL con Extensión PostGIS
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('database.host', 'localhost'),
        port: configService.get<number>('database.port', 5435),
        username: configService.get<string>('database.username', 'ecoreportes_user'),
        password: configService.get<string>('database.password', 'ecoreportes_secret_2026'),
        database: configService.get<string>('database.database', 'ecoreportes_db'),
        ssl: configService.get<boolean>('database.ssl', false),
        entities: [
          Municipality,
          User,
          SegatSquad,
          Category,
          Ticket,
          TicketResolution,
          TicketStatusLog,
          AuditLog,
        ],
        synchronize: false, // Las migraciones controlan la estructura SQL con PostGIS
        logging: configService.get<string>('nodeEnv') === 'development',
      }),
    }),

    // Protección Rate Limiting contra abuso y spam
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: config.get<number>('throttle.ttl', 60),
          limit: config.get<number>('throttle.limit', 120),
        },
      ],
    }),

    // Módulos del Sistema
    StorageModule,
    NotificationsModule,
    AuthModule,
    MunicipalitiesModule,
    SquadsModule,
    CategoriesModule,
    TicketsModule,
    AnalyticsModule,
    PortalModule,
    MobileModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
