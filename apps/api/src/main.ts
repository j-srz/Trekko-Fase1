import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { json, urlencoded, type Request } from 'express';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { AppConfig } from './config/configuration';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { AuditoriaInterceptor } from './common/interceptors/auditoria.interceptor';
import { RequestIdInterceptor } from './common/interceptors/request-id.interceptor';

/** Bootstrap de la API (BACK-01 tarea 4). */
async function arranque(): Promise<void> {
  // `bodyParser: false` + parser explícito: el webhook de pagos necesita el
  // cuerpo crudo para verificar la firma HMAC (BACK-05, decisión B0105-05).
  // El límite de 1 MB permite detectar en el controlador el umbral de 100 KB
  // del contrato y responder 400 en lugar de 413.
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
    bodyParser: false,
  });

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

  // Logging estructurado con Pino desde antes del arranque.
  app.useLogger(app.get(Logger));
  app.flushLogs();

  // Apagado ordenado: SIGTERM/SIGINT cierran la conexión a BD.
  app.enableShutdownHooks();

  // Seguridad HTTP. CSP deshabilitada porque Swagger /docs inyecta scripts
  // inline; Nginx refuerza cabeceras (CSP y HSTS) en el borde (BACK-07,
  // decisión B0101-14). HSTS se desactiva aquí para no duplicarlo.
  app.use(
    helmet({ contentSecurityPolicy: false, strictTransportSecurity: false }),
  );

  // Express no anuncia su tecnología (A05 de QA-01).
  app.getHttpAdapter().getInstance().disable('x-powered-by');

  // CORS restringido desde CORS_ORIGINS; el comodín '*' se rechaza en la
  // validación de entorno, no aquí.
  app.enableCors({
    origin: config.get('corsOrigenes', { infer: true }),
    methods: 'GET,POST,PATCH,DELETE,OPTIONS',
  });

  // Un solo salto de proxy: Nginx delante de la API (X-Forwarded-For).
  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  // Validación global de DTOs: whitelist estricta, campo extra → 400.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Filtro de errores, requestId y auditoría de seguridad (BACK-07).
  app.useGlobalFilters(app.get(HttpExceptionFilter));
  app.useGlobalInterceptors(
    app.get(RequestIdInterceptor),
    new AuditoriaInterceptor(),
  );

  // Swagger en /docs; deshabilitado en production salvo SWAGGER_ENABLED=true.
  if (config.get('swaggerHabilitado', { infer: true })) {
    const documento = new DocumentBuilder()
      .setTitle('Trekko API')
      .setDescription('API REST de Trekko — turismo rural comunitario.')
      .setVersion('0.1.0')
      // B0102-18: habilita el candado "Authorize" de Swagger para los
      // controladores con @ApiBearerAuth().
      .addBearerAuth()
      .build();
    SwaggerModule.setup(
      'docs',
      app,
      SwaggerModule.createDocument(app, documento),
    );
  }

  // Sin prefijo global: las rutas del contrato son /auth, /pois, /health…
  const puerto = config.get('puerto', { infer: true });
  await app.listen(puerto);
  app.get(Logger).log(`API de Trekko escuchando en el puerto ${puerto}`);
}

arranque().catch((error: unknown) => {
  // La validación de entorno ya imprimió el detalle por stderr (env.schema).
  process.stderr.write(
    `\nNo se pudo iniciar la API: ${(error as Error).message}\n`,
  );
  process.exitCode = 1;
});
