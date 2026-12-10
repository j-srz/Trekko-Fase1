import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { AppConfig } from '../../config/configuration';
import { AuthModule } from '../auth';
import { CatalogoModule } from '../catalogo';
import { AdminNegociosController } from './controllers/admin-negocios.controller';
import { NegociosController } from './controllers/negocios.controller';
import { PagosWebhookController } from './controllers/pagos-webhook.controller';
import { Negocio } from './entities/negocio.entity';
import { Prestador } from './entities/prestador.entity';
import { Suscripcion } from './entities/suscripcion.entity';
import { PASARELA_PAGO } from './pasarela/pasarela-pago.port';
import { crearPasarela } from './pasarela/pasarela.factory';
import { NegocioRepository } from './repositories/negocio.repository';
import { PrestadorRepository } from './repositories/prestador.repository';
import { SuscripcionRepository } from './repositories/suscripcion.repository';
import { AnfitrionesService } from './services/anfitriones.service';
import { NegociosService } from './services/negocios.service';
import { PrestadoresService } from './services/prestadores.service';
import { SuscripcionVencimientoJob } from './services/suscripcion-vencimiento.job';
import { SuscripcionesService } from './services/suscripciones.service';

/**
 * Portal de anfitriones (BACK-05): panel interno de negocios, POIs
 * administrables, suscripción Premium y webhook de la pasarela.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Negocio, Prestador, Suscripcion]),
    AuthModule,
    CatalogoModule,
  ],
  controllers: [
    AdminNegociosController,
    NegociosController,
    PagosWebhookController,
  ],
  providers: [
    NegocioRepository,
    PrestadorRepository,
    SuscripcionRepository,
    AnfitrionesService,
    NegociosService,
    PrestadoresService,
    SuscripcionesService,
    SuscripcionVencimientoJob,
    {
      provide: PASARELA_PAGO,
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) =>
        crearPasarela(config),
    },
  ],
  exports: [AnfitrionesService, PrestadoresService],
})
export class AnfitrionesModule {}
