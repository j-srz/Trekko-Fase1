import { Model } from '@nozbe/watermelondb';
import { field, text } from '@nozbe/watermelondb/decorators';

/** Parada de un itinerario en caché local (poblada por FRONT-06). */
export class ItinerarioParada extends Model {
  static override table = 'itinerario_paradas';

  @text('itinerario_id') itinerarioId!: string;
  @text('poi_id') poiId!: string;
  @field('orden') orden!: number;
  @field('dia') dia!: number;
  @text('fecha') fecha!: string | null;
  @text('hora_llegada') horaLlegada!: string | null;
  @field('duracion_visita_min') duracionVisitaMin!: number;
  @field('costo_mxn') costoMxn!: number | null;
}
