import {
  INestApplication,
  Type,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { json, urlencoded, type Request } from 'express';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { AppConfig } from '../src/config/configuration';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { RequestIdInterceptor } from '../src/common/interceptors/request-id.interceptor';
/**
 * Crea la aplicación con la MISMA configuración que `src/main.ts`
 * (pipes, filtro, interceptor, CORS). Mantener sincronizado a mano
 * (decisión B0101-12).
 */
export async function crearAppPruebas(
  controladoresExtra: Type<unknown>[] = [],
): Promise<INestApplication> {
  const modulo = await Test.createTestingModule({
    imports: [AppModule],
    controllers: controladoresExtra,
  }).compile();

  const app = modulo.createNestApplication({ bodyParser: false });
  app.use(
    json({
      limit: '1mb',
      verify: (peticion, _respuesta, cuerpo) => {
        (peticion as Request & { rawBody?: Buffer }).rawBody = cuerpo;
      },
    }),
  );
  app.use(urlencoded({ extended: true, limit: '1mb' }));
  const config = app.get(ConfigService<AppConfig, true>);

  app.enableCors({
    origin: config.get('corsOrigenes', { infer: true }),
    methods: 'GET,POST,PATCH,DELETE,OPTIONS',
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(app.get(HttpExceptionFilter));
  app.useGlobalInterceptors(app.get(RequestIdInterceptor));

  await app.init();
  return app;
}

/** Cliente supertest listo contra la app (claridad en las specs). */
export function cliente(app: INestApplication) {
  return request(app.getHttpServer());
}
