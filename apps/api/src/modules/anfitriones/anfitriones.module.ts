import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { AppConfig } from '../../config/configuration';
import { AuthModule } from '../auth';
import { CatalogoModule } from '../catalogo';
import { ActividadesOla2Controller } from './controllers/actividades-ola2.controller';
import { AdminNegociosController } from './controllers/admin-negocios.controller';
import { AdminOla2Controller } from './controllers/admin-ola2.controller';
import { FichasOla2Controller } from './controllers/fichas-ola2.controller';
import { MediaOla2Controller } from './controllers/media-ola2.controller';
import { NegociosController } from './controllers/negocios.controller';
import { NegociosOla2Controller } from './controllers/negocios-ola2.controller';
import { PagosWebhookController } from './controllers/pagos-webhook.controller';
import { PrestadoresController } from './controllers/prestadores.controller';
import { ServiciosOla2Controller } from './controllers/servicios-ola2.controller';
import { TarifasOla2Controller } from './controllers/tarifas-ola2.controller';
import { Negocio } from './entities/negocio.entity';
import { Prestador } from './entities/prestador.entity';
import { Suscripcion } from './entities/suscripcion.entity';
import { PASARELA_PAGO } from './pasarela/pasarela-pago.port';
import { crearPasarela } from './pasarela/pasarela.factory';
import { ActividadRepository } from './repositories/actividad.repository';
import { FichaRepository } from './repositories/ficha.repository';
import { LugarRepository } from './repositories/lugar.repository';
import { MediaRepository } from './repositories/media.repository';
import { NegocioRepository } from './repositories/negocio.repository';
import { PrestadorRepository } from './repositories/prestador.repository';
import { ServicioRepository } from './repositories/servicio.repository';
import { SuscripcionRepository } from './repositories/suscripcion.repository';
import { TarifaRepository } from './repositories/tarifa.repository';
import { ActividadesService } from './services/actividades.service';
import { AnfitrionesService } from './services/anfitriones.service';
import { FichasService } from './services/fichas.service';
import { LugaresService } from './services/lugares.service';
import { MediaService } from './services/media.service';
import { NegociosService } from './services/negocios.service';
import { PrestadoresService } from './services/prestadores.service';
import { ServiciosService } from './services/servicios.service';
import { SuscripcionVencimientoJob } from './services/suscripcion-vencimiento.job';
import { SuscripcionesService } from './services/suscripciones.service';
import { TarifasService } from './services/tarifas.service';

/**
 * Portal de anfitriones (BACK-05) y ontología de Ola 2 (OLA-2-B5): negocios
 * propios, lugares, servicios, actividades, tarifas, media y prestadores.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Negocio, Prestador, Suscripcion]),
    AuthModule,
    CatalogoModule,
  ],
  controllers: [
    ActividadesOla2Controller,
    AdminNegociosController,
    AdminOla2Controller,
    FichasOla2Controller,
    MediaOla2Controller,
    NegociosController,
    NegociosOla2Controller,
    PagosWebhookController,
    PrestadoresController,
    ServiciosOla2Controller,
    TarifasOla2Controller,
  ],
  providers: [
    ActividadRepository,
    FichaRepository,
    LugarRepository,
    MediaRepository,
    NegocioRepository,
    PrestadorRepository,
    ServicioRepository,
    SuscripcionRepository,
    TarifaRepository,
    ActividadesService,
    AnfitrionesService,
    FichasService,
    LugaresService,
    MediaService,
    NegociosService,
    PrestadoresService,
    ServiciosService,
    SuscripcionesService,
    SuscripcionVencimientoJob,
    TarifasService,
    {
      provide: PASARELA_PAGO,
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) =>
        crearPasarela(config),
    },
  ],
  exports: [AnfitrionesService, FichasService, PrestadoresService],
})
export class AnfitrionesModule {}
