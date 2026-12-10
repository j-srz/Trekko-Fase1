import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { LoggerModule, type Params } from 'nestjs-pino';
import { AppConfig, crearConfiguracion } from './config/configuration';
import { validarAmbiente } from './config/env.schema';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RequestIdInterceptor } from './common/interceptors/request-id.interceptor';
import { TypeOrmLoggerRedactado } from './common/logging/typeorm-logger';
import { RolesGuard } from './common/guards/roles.guard';
import { HealthModule } from './common/health/health.module';
import { SyncModule } from './common/sync';
import { AnfitrionesModule } from './modules/anfitriones/anfitriones.module';
import { AuthModule } from './modules/auth/auth.module';
import { CatalogoModule } from './modules/catalogo/catalogo.module';
import { GamificacionModule } from './modules/gamificacion';
import { RutasModule } from './modules/rutas/rutas.module';

@Module({
  imports: [
    // Configuración validada con zod; el arranque falla con mensaje claro.
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      // Ruta absoluta al .env del paquete: no depende del CWD de arranque
      // (dist/../.env en build, src/../.env en pruebas).
      envFilePath: join(__dirname, '..', '.env'),
      validate: validarAmbiente,
      load: [crearConfiguracion],
    }),

    // Logging estructurado con Pino + requestId (tarea 5).
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (): Params => ({
        pinoHttp: {
          level: 'info',
          genReqId: (req, res) => {
            const entrante = req.headers['x-request-id'];
            const id =
              typeof entrante === 'string' && entrante.length > 0
                ? entrante
                : randomUUID();
            res.setHeader('x-request-id', id);
            return id;
          },
          redact: {
            paths: [
              'req.headers.authorization',
              'req.headers["x-pasarela-firma"]',
              'req.headers.cookie',
              'req.body.password',
              'req.body.refreshToken',
            ],
            censor: '[REDACTADO]',
          },
          // /health es un sondeo: no ensucia el log de cada request.
          autoLogging: { ignore: (req) => req.url === '/health' },
        },
      }),
    }),

    // Rate limiting global (tarea 6): 429 con DEMASIADAS_PETICIONES.
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => [
        {
          ttl: config.get('throttle.ttlMs', { infer: true }),
          limit: config.get('throttle.limit', { infer: true }),
        },
      ],
    }),

    // TypeORM (tarea 7): sin synchronize, entidades auto-cargadas, logging
    // solo de errores y SIN parámetros (evita filtrar hashes bcrypt, B0107-01).
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => ({
        type: 'postgres' as const,
        url: config.get('databaseUrl', { infer: true }),
        synchronize: false,
        autoLoadEntities: true,
        logging: ['error'],
        logger: new TypeOrmLoggerRedactado(),
      }),
    }),

    // Infraestructura transversal ya cableada (paquetes de la tarea 1).
    EventEmitterModule.forRoot(),
    ScheduleModule.forRoot(),

    // Capa común y módulos de Fase 1 (esqueletos hasta BACK-02…05).
    HealthModule,
    SyncModule,
    AuthModule,
    CatalogoModule,
    RutasModule,
    AnfitrionesModule,
    GamificacionModule,
  ],
  providers: [
    // Orden de guards: limitar peticiones → autenticar → autorizar (B0101-15).
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    HttpExceptionFilter,
    RequestIdInterceptor,
  ],
})
export class AppModule {}
