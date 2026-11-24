/**
 * API pública del módulo catalogo (01 §2.2 R1).
 * Otros módulos usan únicamente estos servicios; nunca repositories,
 * entities ni dto internos.
 */
export { CatalogoModule } from './catalogo.module';
export { CatalogoService } from './services/catalogo.service';
export { crearAdminCatalogoParaCli } from './admin-catalogo.factory';
export {
  AdminCatalogoService,
  type DatosPoiImportado,
  type ErrorImportacionPoi,
  type FilaImportacionPoi,
  type PoiBbox,
  type ResultadoImportacionPoi,
} from './services/admin-catalogo.service';
export { validarHorario } from './dto/horario.dto';
export { HorarioService, ZONA_HORARIA_CATALOGO } from './services/horario.service';
export {
  EVENTO_SUSCRIPCION_ACTIVADA,
  EVENTO_SUSCRIPCION_VENCIDA,
  type SuscripcionEvento,
} from './events/suscripcion.listener';
