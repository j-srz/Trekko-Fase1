import { Q } from '@nozbe/watermelondb';

import type { Ruta as RutaApi } from '@trekko/contracts';

import { database } from '../database';
import { Ruta, RutaParada } from '../modelos';
import { NOMBRES_TABLAS } from '../schema';

/** Ruta local con sus paradas ordenadas (FRONT-06). */
export interface RutaLocalConParadas {
  ruta: Ruta;
  paradas: RutaParada[];
}

/** Columnas que usa la tarjeta de "Trekko Originals". */
const COLUMNAS_RUTA = [
  'tipo',
  'estado',
  'titulo',
  'descripcion',
  'municipio_id',
  'costo_estimado',
  'duracion_min',
  'usos',
  'autor_json',
  'publicada_en',
];

/**
 * Caché local de rutas publicadas (`GET /rutas`, E-15) para que el detalle y
 * "Usar esta ruta" funcionen sin conexión (FRONT-06 tarea 6).
 *
 * El pull reemplaza la lista completa; las paradas se guardan junto con los
 * datos que E-15 ya devuelve (nombre, categoría y costo) para no depender de la
 * caché de POIs al pintar el detalle.
 */
export class RutaLocalRepo {
  private get coleccionRutas() {
    return database.get<Ruta>(NOMBRES_TABLAS.rutas);
  }

  private get coleccionParadas() {
    return database.get<RutaParada>(NOMBRES_TABLAS.rutaParadas);
  }

  async reemplazarRutas(rutas: RutaApi[]): Promise<void> {
    const existentesRutas = await this.coleccionRutas.query().fetch();
    const existentesParadas = await this.coleccionParadas.query().fetch();

    await database.write(async () => {
      await database.batch(
        ...existentesParadas.map((parada) => parada.prepareDestroyPermanently()),
        ...existentesRutas.map((ruta) => ruta.prepareDestroyPermanently()),
        ...rutas.map((ruta) =>
          this.coleccionRutas.prepareCreate((m) => {
            m._raw.id = ruta.id;
            m.tipo = ruta.tipo;
            m.estado = ruta.estado;
            m.titulo = ruta.titulo;
            m.descripcion = ruta.descripcion ?? null;
            m.municipioId = ruta.municipioId;
            m.costoEstimado = Number.isFinite(ruta.costoEstimado)
              ? ruta.costoEstimado
              : null;
            m.duracionMin = Number.isFinite(ruta.duracionMin)
              ? ruta.duracionMin
              : null;
            m.usos = Number.isFinite(ruta.usos) ? ruta.usos : null;
            m.autorJson = ruta.autor;
            m.publicadaEn = ruta.publicadaEn
              ? Date.parse(ruta.publicadaEn)
              : null;
          }),
        ),
        ...rutas.flatMap((ruta) =>
          ruta.paradas.map((parada) =>
            this.coleccionParadas.prepareCreate((m) => {
              m.rutaId = ruta.id;
              m.poiId = parada.poiId;
              m.orden = parada.orden;
              m.duracionVisitaMin = parada.duracionVisitaMin;
              m.nombre = parada.nombre;
              m.categoriaSlug = parada.categoriaSlug;
              m.costoPromedio = Number.isFinite(parada.costoPromedio)
                ? parada.costoPromedio
                : null;
            }),
          ),
        ),
      );
    });
  }

  async obtenerRutas(): Promise<Ruta[]> {
    return this.coleccionRutas
      .query(Q.sortBy('titulo', Q.asc))
      .fetch();
  }

  /** Suscripción observable de la lista de rutas (emite al cambiar el pull). */
  observarRutas(oyente: (rutas: Ruta[]) => void): () => void {
    return this.coleccionRutas
      .query(Q.sortBy('titulo', Q.asc))
      .experimentalSubscribeWithColumns(COLUMNAS_RUTA, oyente);
  }

  async obtenerRuta(id: string): Promise<RutaLocalConParadas | null> {
    const ruta = await this.coleccionRutas.find(id).catch(() => null);
    if (!ruta) {
      return null;
    }
    const paradas = await this.coleccionParadas
      .query(Q.where('ruta_id', id), Q.sortBy('orden', Q.asc))
      .fetch();
    return { ruta, paradas };
  }
}
