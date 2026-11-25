import { Model } from '@nozbe/watermelondb';
import { field, json, text } from '@nozbe/watermelondb/decorators';

import type { ItinerarioPropuesta } from '@trekko/contracts';

import { identidadJson } from './comunes';

/**
 * Itinerario guardado en caché local (FRONT-06).
 *
 * `op_id` es el identificador idempotente de la operación en `cola_sync`
 * (también es el `id` local); `servidor_id` es el UUID que devuelve E-13/E-19 y
 * se usa para encolar `itinerario.eliminar`.
 */
export class Itinerario extends Model {
  static override table = 'itinerarios';

  @text('titulo') titulo!: string | null;
  @json('propuesta_json', identidadJson) propuestaJson!: ItinerarioPropuesta;
  @field('creado_en') creadoEn!: number;
  @text('op_id') opId!: string | null;
  @text('servidor_id') servidorId!: string | null;
  @text('estado_sync') estadoSync!: string | null;
  @text('motivo_rechazo') motivoRechazo!: string | null;
}
