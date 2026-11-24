import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { CatalogoModule } from '../catalogo/catalogo.module';
import { Negocio } from './entities/negocio.entity';
import { Suscripcion } from './entities/suscripcion.entity';
import { NegocioRepository } from './repositories/negocio.repository';
import { SuscripcionRepository } from './repositories/suscripcion.repository';
import { AnfitrionesService } from './services/anfitriones.service';

/**
 * Portal de anfitriones (BACK-05): panel interno de negocios, POIs
 * administrables, suscripción Premium y webhook de la pasarela.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Negocio, Suscripcion]),
    AuthModule,
    CatalogoModule,
  ],
  controllers: [],
  providers: [
    NegocioRepository,
    SuscripcionRepository,
    AnfitrionesService,
  ],
  exports: [AnfitrionesService],
})
export class AnfitrionesModule {}
