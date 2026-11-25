/** Clave de metadata donde `SyncRegistry` busca los tipos de cada handler. */
export const METADATA_SYNC_HANDLER = 'trekko:sync:handler';

/**
 * Marca una clase `@Injectable()` como handler de una o más operaciones de
 * `POST /sync` (BACK-06 tarea 2).
 *
 * Es variádico para que un mismo handler cubra varios tipos del contrato
 * (p. ej. `itinerario.guardar` e `itinerario.eliminar`) sin obligar a crear
 * clases envoltorio ni a tocar `common/sync` al añadir un módulo nuevo.
 */
export function SyncHandler(...tipos: string[]): ClassDecorator {
  if (tipos.length === 0) {
    throw new Error('@SyncHandler requiere al menos un tipo de operación.');
  }
  if (tipos.some((tipo) => tipo.trim().length === 0)) {
    throw new Error('@SyncHandler no admite tipos vacíos.');
  }

  return (destino) => {
    Reflect.defineMetadata(METADATA_SYNC_HANDLER, [...tipos], destino);
  };
}
