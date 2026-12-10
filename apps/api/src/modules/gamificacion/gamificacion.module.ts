import { Module } from '@nestjs/common';
import { AnfitrionesModule } from '../anfitriones';
import { AuthModule } from '../auth';
import { AdminModeracionController } from './controllers/admin-moderacion.controller';
import { AportesController } from './controllers/aportes.controller';
import { CheckInsController } from './controllers/check-ins.controller';
import { DuracionController } from './controllers/duracion.controller';
import { FavoritosController } from './controllers/favoritos.controller';
import { ResenasController } from './controllers/resenas.controller';
import { ResenasFichaController } from './controllers/resenas-ficha.controller';
import { AporteRepository } from './repositories/aporte.repository';
import { CheckInRepository } from './repositories/check-in.repository';
import { DuracionRepository } from './repositories/duracion.repository';
import { FavoritoRepository } from './repositories/favorito.repository';
import { ResenaRepository } from './repositories/resena.repository';
import { AportesService } from './services/aportes.service';
import { CheckInsService } from './services/check-ins.service';
import { DuracionService } from './services/duracion.service';
import { FavoritosService } from './services/favoritos.service';
import { ResenasService } from './services/resenas.service';

/**
 * Reputación y aportes de Ola 2 (E-31, E-52, E-55, E-57).
 * Depende de `anfitriones` solo por su API pública (`FichasService`).
 */
@Module({
  imports: [AuthModule, AnfitrionesModule],
  controllers: [
    AdminModeracionController,
    AportesController,
    CheckInsController,
    DuracionController,
    FavoritosController,
    ResenasController,
    ResenasFichaController,
  ],
  providers: [
    AporteRepository,
    CheckInRepository,
    DuracionRepository,
    FavoritoRepository,
    ResenaRepository,
    AportesService,
    CheckInsService,
    DuracionService,
    FavoritosService,
    ResenasService,
  ],
})
export class GamificacionModule {}
