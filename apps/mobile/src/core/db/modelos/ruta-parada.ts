import { Model } from '@nozbe/watermelondb';
import { field, text } from '@nozbe/watermelondb/decorators';

/** Parada de una ruta en caché local (FRONT-06). */
export class RutaParada extends Model {
  static override table = 'ruta_paradas';

  @text('ruta_id') rutaId!: string;
  @text('poi_id') poiId!: string;
  @field('orden') orden!: number;
  @field('duracion_visita_min') duracionVisitaMin!: number;
  // Datos copiados de E-15 para el detalle offline (FRONT-06).
  @text('nombre') nombre!: string | null;
  @text('categoria_slug') categoriaSlug!: string | null;
  @field('costo_promedio') costoPromedio!: number | null;
}
