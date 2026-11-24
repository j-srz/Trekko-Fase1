import { Model } from '@nozbe/watermelondb';
import { field, text } from '@nozbe/watermelondb/decorators';

/** Parada de una ruta en caché local. */
export class RutaParada extends Model {
  static override table = 'ruta_paradas';

  @text('ruta_id') rutaId!: string;
  @text('poi_id') poiId!: string;
  @field('orden') orden!: number;
  @field('duracion_visita_min') duracionVisitaMin!: number;
}
