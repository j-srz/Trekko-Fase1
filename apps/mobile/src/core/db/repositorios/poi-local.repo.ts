import { Q } from '@nozbe/watermelondb';

import type { PoiDelta, PoiDetalle } from '@trekko/contracts';

import { database } from '../database';
import { Poi } from '../modelos';
import { NOMBRES_TABLAS } from '../schema';

/**
 * Columnas que afectan a la tarjeta y a los filtros de Inicio. La lista debe
 * volver a emitirse cuando la ficha cachea detalle (horario, duración,
 * descripción), no solo cuando cambia el conjunto de POIs (FRONT-04).
 */
const COLUMNAS_TARJETA = [
  'nombre',
  'categoria_slug',
  'categoria_nombre',
  'municipio_id',
  'costo_promedio',
  'destacado',
  'puntuacion_visible',
  'num_resenas',
  'horario_json',
  'duracion_visita_min',
  'descripcion',
  'activo',
];

/**
 * Acceso local a POIs (FRONT-02 tarea 5). Única puerta de entrada a la tabla
 * `pois` de WatermelonDB.
 */
export class PoiLocalRepo {
  private get coleccion() {
    return database.get<Poi>(NOMBRES_TABLAS.pois);
  }

  /** Crea o actualiza un POI a partir de un delta (E-10). */
  async upsertDelta(delta: PoiDelta): Promise<void> {
    const existente = await this.coleccion.find(delta.id).catch(() => null);
    if (existente) {
      await existente.update((p) => this.aplicarDelta(p, delta));
    } else {
      await this.coleccion.create((p) => {
        p._raw.id = delta.id;
        this.aplicarDelta(p, delta);
      });
    }
  }

  /** Borra permanentemente un POI de la caché (usado con `activo: false`). */
  async eliminar(id: string): Promise<void> {
    const existente = await this.coleccion.find(id).catch(() => null);
    if (existente) {
      await existente.destroyPermanently();
    }
  }

  /** Lista los POIs activos de la caché (la UI lee primero de local). */
  async obtenerPoisActivos(): Promise<Poi[]> {
    return this.coleccion.query(Q.where('activo', true)).fetch();
  }

  async obtenerPoi(id: string): Promise<Poi | null> {
    return this.coleccion.find(id).catch(() => null);
  }

  /**
   * Observa la lista de POIs activos (FRONT-04). Emite de inmediato y de nuevo
   * cuando cambian los campos que usa la tarjeta (incluido el detalle cacheado).
   */
  observarPoisActivos(oyente: (pois: Poi[]) => void): () => void {
    return this.coleccion
      .query(Q.where('activo', true))
      .experimentalSubscribeWithColumns(COLUMNAS_TARJETA, oyente);
  }

  /**
   * Guarda el detalle de E-09 en la caché local (FRONT-04). La ficha lee
   * primero de aquí y se refresca con red cuando está disponible. No modifica
   * `actualizado_en` (lo gobierna el delta de E-10).
   */
  async guardarDetalle(detalle: PoiDetalle): Promise<void> {
    const existente = await this.coleccion.find(detalle.id).catch(() => null);
    if (existente) {
      await existente.update((p) => this.aplicarDetalle(p, detalle));
      return;
    }

    await this.coleccion.create((p) => {
      p._raw.id = detalle.id;
      p.activo = true;
      p.actualizadoEn = Date.now();
      this.aplicarDetalle(p, detalle);
    });
  }

  private aplicarDetalle(p: Poi, detalle: PoiDetalle): void {
    p.nombre = detalle.nombre;
    p.categoriaId = detalle.categoria.id;
    p.categoriaSlug = detalle.categoria.slug;
    p.categoriaNombre = detalle.categoria.nombre;
    p.municipioId = detalle.municipioId;
    p.ubicacionLat = detalle.ubicacion.lat;
    p.ubicacionLng = detalle.ubicacion.lng;
    p.costoPromedio = detalle.costoPromedio;
    p.destacado = detalle.destacado;
    p.puntuacionVisible = detalle.puntuacionVisible;
    p.numResenas = detalle.numResenas;
    p.enlacesJson = detalle.enlaces;
    p.descripcion = detalle.descripcion;
    p.direccion = detalle.direccion;
    p.horarioJson = detalle.horario;
    p.contactoJson = detalle.contacto;
    p.fotosJson = detalle.fotos;
    p.duracionVisitaMin = detalle.duracionVisitaMin;
    p.puntoSeguro = detalle.puntoSeguro;
    p.negocioJson = detalle.negocio;
  }

  private aplicarDelta(p: Poi, delta: PoiDelta): void {
    p.nombre = delta.nombre;
    p.categoriaId = delta.categoria.id;
    p.categoriaSlug = delta.categoria.slug;
    p.categoriaNombre = delta.categoria.nombre;
    p.municipioId = delta.municipioId;
    p.ubicacionLat = delta.ubicacion.lat;
    p.ubicacionLng = delta.ubicacion.lng;
    p.costoPromedio = delta.costoPromedio;
    p.destacado = delta.destacado;
    p.puntuacionVisible = delta.puntuacionVisible;
    p.numResenas = delta.numResenas;
    p.enlacesJson = delta.enlaces;
    p.activo = delta.activo;
    p.actualizadoEn = Date.parse(delta.actualizadoEn);
  }
}
