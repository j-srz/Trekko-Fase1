import { Model } from '@nozbe/watermelondb';
import { field, json, text } from '@nozbe/watermelondb/decorators';

import type { ItinerarioPropuesta } from '@trekko/contracts';

import { identidadJson } from './comunes';

/** Itinerario guardado en caché local (poblado por FRONT-06). */
export class Itinerario extends Model {
  static override table = 'itinerarios';

  @text('titulo') titulo!: string | null;
  @json('propuesta_json', identidadJson) propuestaJson!: ItinerarioPropuesta;
  @field('creado_en') creadoEn!: number;
}
