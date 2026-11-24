import { Model } from '@nozbe/watermelondb';
import { field, json, text } from '@nozbe/watermelondb/decorators';

import { identidadJson } from './comunes';

/** Estado de una operación de la cola de sync. */
export type EstadoColaSync = 'pendiente' | 'enviando' | 'ok' | 'rechazada';

/**
 * Operación pendiente de push. El `id` local ES el `opId` (UUID v4 generado
 * una sola vez por el cliente, FRONT-02 tarea 7).
 */
export class ColaSync extends Model {
  static override table = 'cola_sync';

  @text('tipo') tipo!: string;
  @json('datos_json', identidadJson) datosJson!: Record<string, unknown>;
  @field('ocurrido_en') ocurridoEn!: number;
  @text('estado') estado!: EstadoColaSync;
  @field('intentos') intentos!: number;
  @text('ultimo_error') ultimoError!: string | null;
  @field('creado_en') creadoEn!: number;
}
