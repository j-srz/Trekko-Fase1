import { Model } from '@nozbe/watermelondb';
import { field, json, text } from '@nozbe/watermelondb/decorators';

import type { AutorRutaLocal } from './ruta.types';

import { identidadJson } from './comunes';

/** Ruta en caché local (poblada por FRONT-04/06). */
export class Ruta extends Model {
  static override table = 'rutas';

  @text('tipo') tipo!: string;
  @text('estado') estado!: string;
  @text('titulo') titulo!: string;
  @text('descripcion') descripcion!: string | null;
  @field('municipio_id') municipioId!: number;
  @field('costo_estimado') costoEstimado!: number | null;
  @field('duracion_min') duracionMin!: number | null;
  @field('usos') usos!: number | null;
  @json('autor_json', identidadJson) autorJson!: AutorRutaLocal | null;
  @field('publicada_en') publicadaEn!: number | null;
}
