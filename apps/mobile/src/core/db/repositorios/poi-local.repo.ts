import { Q } from '@nozbe/watermelondb';

import type { PoiDelta } from '@trekko/contracts';

import { database } from '../database';
import { Poi } from '../modelos';
import { NOMBRES_TABLAS } from '../schema';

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
