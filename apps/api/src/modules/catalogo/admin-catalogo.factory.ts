import type { DataSource } from 'typeorm';
import { CategoriaRepository } from './repositories/categoria.repository';
import { MunicipioRepository } from './repositories/municipio.repository';
import { PoiRepository } from './repositories/poi.repository';
import {
  AdminCatalogoService,
  type PoiBbox,
} from './services/admin-catalogo.service';

/**
 * Construye el servicio sin el contenedor de Nest para la CLI (`tsx` no emite
 * la metadata de decoradores que necesita la inyección de dependencias).
 * Vive fuera de `services/` porque importa `typeorm`, prohibido ahí por la
 * regla sql-only-in-repositories (decisión B0105-15).
 */
export function crearAdminCatalogoParaCli(
  dataSource: DataSource,
  bbox: PoiBbox,
): AdminCatalogoService {
  return new AdminCatalogoService(
    new PoiRepository(dataSource),
    new CategoriaRepository(dataSource),
    new MunicipioRepository(dataSource),
    bbox,
  );
}
