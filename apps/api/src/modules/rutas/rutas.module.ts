import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogoModule } from '../catalogo';
import { TrasladosModule } from '../traslados';
import { AdminItinerariosController } from './controllers/admin-itinerarios.controller';
import { ItinerariosController } from './controllers/itinerarios.controller';
import { RutasController } from './controllers/rutas.controller';
import { ItinerarioParada } from './entities/itinerario-parada.entity';
import { Itinerario } from './entities/itinerario.entity';
import { RutaPoi } from './entities/ruta-poi.entity';
import { Ruta } from './entities/ruta.entity';
import { ItinerarioRepository } from './repositories/itinerario.repository';
import { RutaRepository } from './repositories/ruta.repository';
import { CalculoRutaService } from './services/calculo-ruta.service';
import { ItinerarioGenerator } from './services/itinerario-generator.service';
import { ItinerariosService } from './services/itinerarios.service';
import { RutaValidadorService } from './services/ruta-validador.service';
import { RutasService } from './services/rutas.service';
import { ItinerarioSyncHandler } from './sync/itinerario.sync-handler';

/**
 * Módulo Rutas e itinerarios (BACK-04): generador, guardado E-13/E-14,
 * ciclo de vida de rutas E-15…E-19 y handlers de sync para BACK-06.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Ruta, RutaPoi, Itinerario, ItinerarioParada]),
    CatalogoModule,
    TrasladosModule,
  ],
  controllers: [
    RutasController,
    ItinerariosController,
    AdminItinerariosController,
  ],
  providers: [
    RutaRepository,
    ItinerarioRepository,
    CalculoRutaService,
    RutaValidadorService,
    ItinerarioGenerator,
    ItinerariosService,
    RutasService,
    ItinerarioSyncHandler,
  ],
  exports: [RutasService, ItinerariosService, ItinerarioSyncHandler],
})
export class RutasModule {}
