import { Model } from '@nozbe/watermelondb';
import { field, json, text } from '@nozbe/watermelondb/decorators';

import type { ContactoPoi, EnlacesPoi, Horario, NegocioRef } from '@trekko/contracts';

import { identidadJson } from './comunes';

/**
 * POI en caché local (resumen + delta de E-10, más los campos de ficha que
 * FRONT-04 rellena al consultar `GET /pois/:id`).
 */
export class Poi extends Model {
  static override table = 'pois';

  @text('nombre') nombre!: string;
  @field('categoria_id') categoriaId!: number;
  @text('categoria_slug') categoriaSlug!: string;
  @text('categoria_nombre') categoriaNombre!: string;
  @field('municipio_id') municipioId!: number;
  /** OLA-1: true = dato de demostración. */
  @field('es_ejemplo') esEjemplo!: boolean | null;
  /** OLA-1: destino turístico al que pertenece. */
  @field('destino_id') destinoId!: number | null;
  @field('ubicacion_lat') ubicacionLat!: number;
  @field('ubicacion_lng') ubicacionLng!: number;
  @field('costo_promedio') costoPromedio!: number;
  @field('destacado') destacado!: boolean;
  @field('puntuacion_visible') puntuacionVisible!: number | null;
  @field('num_resenas') numResenas!: number;
  @json('enlaces_json', identidadJson) enlacesJson!: EnlacesPoi;
  @field('activo') activo!: boolean;
  @field('actualizado_en') actualizadoEn!: number;
  @text('descripcion') descripcion!: string | null;
  @text('direccion') direccion!: string | null;
  @json('horario_json', identidadJson) horarioJson!: Horario | null;
  @json('contacto_json', identidadJson) contactoJson!: ContactoPoi | null;
  @text('contacto_origen') contactoOrigen!: 'lugar' | 'negocio' | null;
  @json('fotos_json', identidadJson) fotosJson!: string[] | null;
  @field('duracion_visita_min') duracionVisitaMin!: number | null;
  @field('punto_seguro') puntoSeguro!: boolean | null;
  @json('negocio_json', identidadJson) negocioJson!: NegocioRef | null;
}
