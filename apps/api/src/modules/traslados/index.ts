/**
 * API pública del módulo traslados (01 §2.2 R1).
 * B3 y los jobs usan únicamente lo exportado aquí; repositories, tokens y
 * clientes son internos.
 */
export { TrasladosModule } from './traslados.module';
export {
  TrasladosService,
  claveTramo,
  TAMANO_LOTE_POR_DEFECTO,
  LADO_MAXIMO_MATRIZ,
  type OpcionesTraslados,
  type OpcionesMatriz,
  type OpcionesPolylines,
} from './services/traslados.service';
export { ValhallaClient, ErrorValhalla } from './services/valhalla.client';
export {
  PERFILES_TRASLADO,
  PERFIL_POLYLINE_POR_DEFECTO,
  type CoberturaPerfil,
  type Coordenada,
  type ErrorTraslado,
  type FilaMatriz,
  type FilaTramo,
  type ParTraslado,
  type PerfilTraslado,
  type ResultadoMatriz,
  type ResultadoPolylines,
} from './tipos';
