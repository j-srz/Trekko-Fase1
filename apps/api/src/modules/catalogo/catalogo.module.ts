import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { AppConfig } from '../../config/configuration';
import { AdminPoiController } from './controllers/admin-poi.controller';
import { CatalogoReferenciasController } from './controllers/catalogo-referencias.controller';
import { PoiController } from './controllers/poi.controller';
import { Categoria } from './entities/categoria.entity';
import { Municipio } from './entities/municipio.entity';
import { Poi } from './entities/poi.entity';
import { SuscripcionListener } from './events/suscripcion.listener';
import { CategoriaRepository } from './repositories/categoria.repository';
import { MunicipioRepository } from './repositories/municipio.repository';
import { PoiRepository } from './repositories/poi.repository';
import {
  AdminCatalogoService,
  CONFIG_POI_BBOX,
} from './services/admin-catalogo.service';
import { CatalogoService } from './services/catalogo.service';
import { EnlacesContactoService } from './services/enlaces-contacto.service';
import { HorarioService } from './services/horario.service';

/** Módulo Catálogo y POIs (BACK-03). */
@Module({
  imports: [TypeOrmModule.forFeature([Poi, Categoria, Municipio])],
  controllers: [
    PoiController,
    CatalogoReferenciasController,
    AdminPoiController,
  ],
  providers: [
    CatalogoService,
    AdminCatalogoService,
    {
      provide: CONFIG_POI_BBOX,
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) =>
        config.get('poiBbox', { infer: true }),
    },
    HorarioService,
    EnlacesContactoService,
    PoiRepository,
    CategoriaRepository,
    MunicipioRepository,
    SuscripcionListener,
  ],
  exports: [CatalogoService],
})
export class CatalogoModule {}
