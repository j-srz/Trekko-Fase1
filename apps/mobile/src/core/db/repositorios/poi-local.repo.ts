import { Q } from '@nozbe/watermelondb';

import type { PoiDelta, PoiDetalle, PoiResumen } from '@trekko/contracts';

import { database } from '../database';
import { Poi } from '../modelos';
import { NOMBRES_TABLAS } from '../schema';

export function actualizarFotosResumen(
  fotosActuales: string[] | null,
  imagenUrl: string | null | undefined,
): string[] | null {
  if (imagenUrl === undefined) {
    return fotosActuales;
  }
  if (imagenUrl === null) {
    return [];
  }
  return [imagenUrl, ...(fotosActuales ?? []).filter((foto) => foto !== imagenUrl)];
}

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
  'es_ejemplo',
  'destino_id',
  'puntuacion_visible',
  'num_resenas',
  'fotos_json',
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
    await database.write(async () => {
      if (existente) {
        await existente.update((p) => this.aplicarDelta(p, delta));
      } else {
        await this.coleccion.create((p) => {
          p._raw.id = delta.id;
          this.aplicarDelta(p, delta);
        });
      }
    });
  }

  /** Aplica una página E-10 con una sola transacción local. */
  async aplicarDeltas(deltas: PoiDelta[]): Promise<void> {
    if (deltas.length === 0) {
      return;
    }

    const coleccion = this.coleccion;
    const unicos = [...new Map(deltas.map((delta) => [delta.id, delta])).values()];
    const ids = unicos.map((delta) => delta.id);
    await database.write(async () => {
      const existentes = await coleccion.query(Q.where('id', Q.oneOf(ids))).fetch();
      const existentesPorId = new Map(existentes.map((poi) => [poi.id, poi]));
      const operaciones = unicos.flatMap((delta) => {
        const existente = existentesPorId.get(delta.id);
        if (!delta.activo) {
          return existente ? [existente.prepareDestroyPermanently()] : [];
        }
        if (existente) {
          return [existente.prepareUpdate((poi) => this.aplicarDelta(poi, delta))];
        }
        return [
          coleccion.prepareCreate((poi) => {
            poi._raw.id = delta.id;
            this.aplicarDelta(poi, delta);
          }),
        ];
      });

      if (operaciones.length > 0) {
        await database.batch(...operaciones);
      }
    });
  }

  /** Borra permanentemente un POI de la caché (usado con `activo: false`). */
  async eliminar(id: string): Promise<void> {
    const existente = await this.coleccion.find(id).catch(() => null);
    if (existente) {
      await database.write(async () => {
        await existente.destroyPermanently();
      });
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
    await database.write(async () => {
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
    });
  }

  /**
   * Guarda un resumen de E-08 (`GET /pois/cercanos`) sin tocar `actualizado_en`:
   * esa marca pertenece al delta de E-10 y adelantarla haría que el sync se
   * saltara cambios. Si el POI no existía, se crea activo (FRONT-05, decisión
   * F0505-03).
   */
  async guardarResumen(resumen: PoiResumen): Promise<void> {
    const existente = await this.coleccion.find(resumen.id).catch(() => null);
    await database.write(async () => {
      if (existente) {
        await existente.update((p) => {
          p.activo = true;
          this.aplicarResumen(p, resumen);
        });
        return;
      }

      await this.coleccion.create((p) => {
        p._raw.id = resumen.id;
        p.activo = true;
        p.actualizadoEn = Date.now();
        this.aplicarResumen(p, resumen);
      });
    });
  }

  private aplicarDetalle(p: Poi, detalle: PoiDetalle): void {
    p.nombre = detalle.nombre;
    p.categoriaId = detalle.categoria.id;
    p.categoriaSlug = detalle.categoria.slug;
    p.categoriaNombre = detalle.categoria.nombre;
    p.municipioId = detalle.municipioId;
    p.esEjemplo = detalle.esEjemplo;
    p.destinoId = detalle.destinoId;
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
    p.contactoOrigen = detalle.contactoOrigen;
    p.fotosJson = detalle.fotos;
    p.duracionVisitaMin = detalle.duracionVisitaMin;
    p.puntoSeguro = detalle.puntoSeguro;
    p.negocioJson = detalle.negocio;
  }

  private aplicarDelta(p: Poi, delta: PoiDelta): void {
    this.aplicarResumen(p, delta);
    if (delta.horario !== undefined) {
      p.horarioJson = delta.horario;
    }
    if (delta.duracionVisitaMin !== undefined) {
      p.duracionVisitaMin = delta.duracionVisitaMin;
    }
    p.activo = delta.activo;
    p.actualizadoEn = Date.parse(delta.actualizadoEn);
  }

  private aplicarResumen(p: Poi, resumen: PoiResumen): void {
    p.nombre = resumen.nombre;
    p.categoriaId = resumen.categoria.id;
    p.categoriaSlug = resumen.categoria.slug;
    p.categoriaNombre = resumen.categoria.nombre;
    p.municipioId = resumen.municipioId;
    p.esEjemplo = resumen.esEjemplo;
    p.destinoId = resumen.destinoId;
    p.ubicacionLat = resumen.ubicacion.lat;
    p.ubicacionLng = resumen.ubicacion.lng;
    p.costoPromedio = resumen.costoPromedio;
    p.destacado = resumen.destacado;
    p.puntuacionVisible = resumen.puntuacionVisible;
    p.numResenas = resumen.numResenas;
    p.fotosJson = actualizarFotosResumen(p.fotosJson, resumen.imagenUrl);
    p.enlacesJson = resumen.enlaces;
  }
}
