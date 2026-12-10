import { Q } from '@nozbe/watermelondb';

import type {
  Actividad,
  FichaDetalle,
  Horario,
  PrestadorDetalle,
  PoiDelta,
  Servicio,
  Tarifa,
} from '@trekko/contracts';

import { database } from '../database';
import {
  ActividadLocal,
  AporteLocal,
  Ficha,
  HorarioLocal,
  LugarLocal,
  MediaLocal,
  PrestadorLocal,
  ResenaLocal,
  ServicioLocal,
  TarifaLocal,
} from '../modelos';
import { NOMBRES_TABLAS } from '../schema';

const DIAS: readonly (['lun' | 'mar' | 'mie' | 'jue' | 'vie' | 'sab' | 'dom', number])[] = [
  ['lun', 1],
  ['mar', 2],
  ['mie', 3],
  ['jue', 4],
  ['vie', 5],
  ['sab', 6],
  ['dom', 7],
];

/**
 * OLA-4-B2 — caché de fichas, subtipos, tarifas, media, horarios y
 * prestadores. Única puerta de entrada a las tablas v4.
 */
export class FichaLocalRepo {
  private get fichas() {
    return database.get<Ficha>(NOMBRES_TABLAS.fichas);
  }

  private get lugares() {
    return database.get<LugarLocal>(NOMBRES_TABLAS.lugares);
  }

  private get servicios() {
    return database.get<ServicioLocal>(NOMBRES_TABLAS.servicios);
  }

  private get actividades() {
    return database.get<ActividadLocal>(NOMBRES_TABLAS.actividades);
  }

  private get tarifas() {
    return database.get<TarifaLocal>(NOMBRES_TABLAS.tarifas);
  }

  private get prestadores() {
    return database.get<PrestadorLocal>(NOMBRES_TABLAS.prestadores);
  }

  private get media() {
    return database.get<MediaLocal>(NOMBRES_TABLAS.media);
  }

  private get horarios() {
    return database.get<HorarioLocal>(NOMBRES_TABLAS.horarios);
  }

  /** Observa todas las fichas locales (la UI filtra por tipo). */
  observarFichas(oyente: (fichas: Ficha[]) => void): () => void {
    const suscripcion = this.fichas.query().observe().subscribe(oyente);
    return () => suscripcion.unsubscribe();
  }

  async listarFichas(): Promise<Ficha[]> {
    return this.fichas.query().fetch();
  }

  async obtenerFicha(id: string): Promise<Ficha | null> {
    return this.fichas.find(id).catch(() => null);
  }

  async obtenerLugar(fichaId: string): Promise<LugarLocal | null> {
    const filas = await this.lugares.query(Q.where('ficha_id', fichaId)).fetch();
    return filas[0] ?? null;
  }

  async obtenerTarifas(fichaId: string): Promise<Tarifa[]> {
    const filas = await this.tarifas
      .query(Q.where('ficha_id', fichaId), Q.sortBy('es_base', Q.desc))
      .fetch();
    return filas.map((fila) => ({
      id: fila.id,
      fichaId: fila.fichaId,
      nombre: fila.nombre,
      tipoPersona: fila.tipoPersona as Tarifa['tipoPersona'],
      precio: fila.precio,
      moneda: fila.moneda,
      unidad: fila.unidad as Tarifa['unidad'],
      condiciones: fila.condiciones ?? null,
      vigenciaInicio: fila.vigenciaInicio ?? null,
      vigenciaFin: fila.vigenciaFin ?? null,
      esBase: fila.esBase,
    }));
  }

  async obtenerPrestador(id: string): Promise<PrestadorLocal | null> {
    return this.prestadores.find(id).catch(() => null);
  }

  /** Horario reconstruido para la UI (misma forma que el contrato). */
  async obtenerHorario(fichaId: string): Promise<Horario | null> {
    const filas = await this.horarios.query(Q.where('ficha_id', fichaId)).fetch();
    if (filas.length === 0) {
      return null;
    }
    const horario = {} as Horario;
    const excepciones: Record<string, [string, string][]> = {};
    for (const [clave, dia] of DIAS) {
      const delDia = filas.filter((fila) => fila.diaSemana === dia && !fila.cerrado);
      horario[clave] = delDia.map((fila) =>
        fila.abierto24h ? (['00:00', '24:00'] as [string, string]) : ([fila.abre, fila.cierra] as [string, string]),
      );
    }
    if (Object.keys(excepciones).length > 0) {
      horario.excepciones = excepciones;
    }
    return horario;
  }

  /**
   * Aplica el delta de POIs (E-10) a las fichas de tipo `lugar`. No borra la
   * caché de fichas cuando el POI se desactiva: marca `eliminado_en`.
   */
  async aplicarLugares(deltas: PoiDelta[]): Promise<void> {
    if (deltas.length === 0) {
      return;
    }
    const unicos = [...new Map(deltas.map((delta) => [delta.id, delta])).values()];
    const ids = unicos.map((delta) => delta.id);
    await database.write(async () => {
      const existentes = await this.fichas.query(Q.where('id', Q.oneOf(ids))).fetch();
      const porId = new Map(existentes.map((ficha) => [ficha.id, ficha]));
      const operaciones = unicos.map((delta) => {
        const existente = porId.get(delta.id);
        if (existente) {
          return existente.prepareUpdate((ficha) => this.aplicarFichaDelta(ficha, delta));
        }
        return this.fichas.prepareCreate((ficha) => {
          ficha._raw.id = delta.id;
          this.aplicarFichaDelta(ficha, delta);
        });
      });
      await database.batch(...operaciones);
    });
  }

  /** Reemplaza la caché de servicios publicados (pull paginado). */
  async reemplazarServicios(servicios: Servicio[]): Promise<void> {
    const existentes = await this.fichas.query(Q.where('tipo', 'servicio')).fetch();
    const ids = new Set(servicios.map((servicio) => servicio.id));
    const lugares = await this.resolverLugares(
      servicios.map((servicio) => servicio.lugarId),
    );
    await database.write(async () => {
      const bajas = existentes
        .filter((ficha) => !ids.has(ficha.id))
        .map((ficha) => ficha.prepareDestroyPermanently());
      const altas = servicios.map((servicio) => {
        const existente = existentes.find((ficha) => ficha.id === servicio.id);
        const aplicar = (ficha: Ficha) => {
          ficha.tipo = 'servicio';
          ficha.nombre = servicio.nombre;
          ficha.categoriaId = servicio.categoriaId;
          ficha.destinoId = servicio.destinoId;
          ficha.esEjemplo = servicio.esEjemplo;
          ficha.precioMin = servicio.precio;
          ficha.duracionMin = servicio.duracionMin;
          ficha.numResenas = 0;
          ficha.estado = servicio.estado;
          const lugar = servicio.lugarId ? lugares.get(servicio.lugarId) : undefined;
          ficha.municipioId = lugar?.municipioId ?? null;
          ficha.ubicacionLat = servicio.puntoEncuentro?.lat ?? lugar?.lat ?? null;
          ficha.ubicacionLng = servicio.puntoEncuentro?.lng ?? lugar?.lng ?? null;
          ficha.actualizadoEn = Date.parse(servicio.actualizadoEn);
          ficha.eliminadoEn = null;
        };
        if (existente) {
          return existente.prepareUpdate(aplicar);
        }
        return this.fichas.prepareCreate((ficha) => {
          ficha._raw.id = servicio.id;
          aplicar(ficha);
        });
      });
      await database.batch(...bajas, ...altas);
    });
    for (const servicio of servicios) {
      await this.guardarServicio(servicio);
    }
  }

  /** Reemplaza la caché de actividades publicadas (pull paginado). */
  async reemplazarActividades(actividades: Actividad[]): Promise<void> {
    const existentes = await this.fichas.query(Q.where('tipo', 'actividad')).fetch();
    const ids = new Set(actividades.map((actividad) => actividad.id));
    const lugares = await this.resolverLugares(
      actividades.map((actividad) => actividad.lugarId),
    );
    await database.write(async () => {
      const bajas = existentes
        .filter((ficha) => !ids.has(ficha.id))
        .map((ficha) => ficha.prepareDestroyPermanently());
      const altas = actividades.map((actividad) => {
        const existente = existentes.find((ficha) => ficha.id === actividad.id);
        const aplicar = (ficha: Ficha) => {
          ficha.tipo = 'actividad';
          ficha.nombre = actividad.nombre;
          ficha.categoriaId = actividad.categoriaId;
          ficha.destinoId = actividad.destinoId;
          ficha.esEjemplo = actividad.esEjemplo;
          ficha.precioMin = actividad.costo;
          ficha.duracionMin = actividad.duracionMin;
          ficha.numResenas = 0;
          ficha.estado = actividad.estado;
          const lugar = actividad.lugarId
            ? lugares.get(actividad.lugarId)
            : undefined;
          ficha.municipioId = lugar?.municipioId ?? null;
          ficha.ubicacionLat = lugar?.lat ?? null;
          ficha.ubicacionLng = lugar?.lng ?? null;
          ficha.actualizadoEn = Date.parse(actividad.actualizadoEn);
          ficha.eliminadoEn = null;
        };
        if (existente) {
          return existente.prepareUpdate(aplicar);
        }
        return this.fichas.prepareCreate((ficha) => {
          ficha._raw.id = actividad.id;
          aplicar(ficha);
        });
      });
      await database.batch(...bajas, ...altas);
    });
    for (const actividad of actividades) {
      await this.guardarActividad(actividad);
    }
  }

  /** Guarda ``GET /fichas/:id`` (detalle genérico) y su subtipo. */
  async guardarDetalle(detalle: FichaDetalle): Promise<void> {
    const existente = await this.fichas.find(detalle.id).catch(() => null);
    const ahora = Date.now();
    const aplicar = (ficha: Ficha) => {
      ficha.tipo = detalle.tipo;
      ficha.nombre = detalle.nombre;
      ficha.estado = detalle.estado;
      ficha.esEjemplo = detalle.esEjemplo;
      ficha.telefono = detalle.contacto.telefono ?? null;
      ficha.whatsapp = detalle.contacto.whatsapp ?? null;
      ficha.sitioWeb = detalle.contacto.sitioWeb ?? null;
      ficha.instagram = detalle.contacto.instagram ?? null;
      ficha.detalleJson = JSON.stringify(detalle);
      ficha.municipioId = detalle.lugar?.municipioId ?? ficha.municipioId;
      ficha.ubicacionLat = detalle.lugar?.ubicacion.lat ?? ficha.ubicacionLat;
      ficha.ubicacionLng = detalle.lugar?.ubicacion.lng ?? ficha.ubicacionLng;
      ficha.actualizadoEn = ahora;
      ficha.eliminadoEn = null;
    };
    await database.write(async () => {
      if (existente) {
        await existente.update(aplicar);
      } else {
        await this.fichas.create((ficha) => {
          ficha._raw.id = detalle.id;
          ficha.numResenas = 0;
          aplicar(ficha);
        });
      }
    });

    if (detalle.lugar) {
      await this.guardarLugar(detalle.id, detalle.lugar);
    }
    if (detalle.servicio) {
      await this.guardarServicio(detalle.servicio);
    }
    if (detalle.actividad) {
      await this.guardarActividad(detalle.actividad);
    }
    await this.reemplazarMedia(detalle.id, detalle.media);
  }

  /** Cachea las tarifas de una ficha (se consultan al abrir el detalle). */
  async guardarTarifas(fichaId: string, tarifas: Tarifa[]): Promise<void> {
    const existentes = await this.tarifas.query(Q.where('ficha_id', fichaId)).fetch();
    await database.write(async () => {
      const borrar = existentes.map((fila) => fila.prepareDestroyPermanently());
      const crear = tarifas.map((tarifa) =>
        this.tarifas.prepareCreate((fila) => {
          fila._raw.id = tarifa.id;
          fila.fichaId = fichaId;
          fila.nombre = tarifa.nombre;
          fila.tipoPersona = tarifa.tipoPersona;
          fila.precio = tarifa.precio;
          fila.moneda = tarifa.moneda;
          fila.unidad = tarifa.unidad;
          fila.condiciones = tarifa.condiciones;
          fila.vigenciaInicio = tarifa.vigenciaInicio;
          fila.vigenciaFin = tarifa.vigenciaFin;
          fila.esBase = tarifa.esBase;
          fila.actualizadoEn = Date.now();
        }),
      );
      await database.batch(...borrar, ...crear);
    });
  }

  /** Cachea el resumen de un prestador. */
  async guardarPrestador(prestador: PrestadorDetalle): Promise<void> {
    const existente = await this.prestadores.find(prestador.id).catch(() => null);
    await database.write(async () => {
      const aplicar = (fila: PrestadorLocal) => {
        fila.usuarioId = null;
        fila.tipo = prestador.tipo;
        fila.nombre = prestador.nombre;
        fila.descripcion = prestador.descripcion;
        fila.telefono = prestador.telefono;
        fila.whatsapp = prestador.whatsapp;
        fila.correoContacto = prestador.correoContacto;
        fila.sitioWeb = prestador.sitioWeb;
        fila.instagram = prestador.instagram;
        fila.idiomasJson = JSON.stringify(prestador.idiomas ?? []);
        fila.verificado = prestador.verificado;
        fila.estado = prestador.estado;
        fila.actualizadoEn = Date.now();
      };
      if (existente) {
        await existente.update(aplicar);
      } else {
        await this.prestadores.create((fila) => {
          fila._raw.id = prestador.id;
          aplicar(fila);
        });
      }
    });
  }

  private async resolverLugares(
    ids: (string | null | undefined)[],
  ): Promise<Map<string, { municipioId: number | null; lat: number | null; lng: number | null }>> {
    const unicos = [...new Set(ids.filter((id): id is string => typeof id === 'string'))];
    const mapa = new Map<
      string,
      { municipioId: number | null; lat: number | null; lng: number | null }
    >();
    if (unicos.length === 0) {
      return mapa;
    }
    const filas = await this.lugares.query(Q.where('ficha_id', Q.oneOf(unicos))).fetch();
    for (const fila of filas) {
      mapa.set(fila.fichaId, {
        municipioId: fila.municipioId,
        lat: fila.ubicacionLat,
        lng: fila.ubicacionLng,
      });
    }
    return mapa;
  }

  private aplicarFichaDelta(ficha: Ficha, delta: PoiDelta): void {
    ficha.tipo = 'lugar';
    ficha.nombre = delta.nombre;
    ficha.categoriaId = delta.categoria.id;
    ficha.categoriaSlug = delta.categoria.slug;
    ficha.categoriaNombre = delta.categoria.nombre;
    ficha.destinoId = delta.destinoId;
    ficha.municipioId = delta.municipioId;
    ficha.ubicacionLat = delta.ubicacion?.lat ?? null;
    ficha.ubicacionLng = delta.ubicacion?.lng ?? null;
    ficha.esEjemplo = delta.esEjemplo;
    ficha.precioMin = delta.costoPromedio;
    ficha.calificacion = delta.puntuacionVisible;
    ficha.numResenas = delta.numResenas;
    ficha.estado = delta.activo ? 'publicado' : 'oculto';
    ficha.actualizadoEn = Date.parse(delta.actualizadoEn);
    ficha.eliminadoEn = delta.activo ? null : Date.parse(delta.actualizadoEn);
  }

  private async guardarLugar(fichaId: string, lugar: NonNullable<FichaDetalle['lugar']>): Promise<void> {
    const existente = await this.obtenerLugar(fichaId);
    const aplicar = (fila: LugarLocal) => {
      fila.fichaId = fichaId;
      fila.negocioId = lugar.negocioId;
      fila.municipioId = lugar.municipioId;
      fila.ubicacionLat = lugar.ubicacion.lat;
      fila.ubicacionLng = lugar.ubicacion.lng;
      fila.direccion = lugar.direccion;
      fila.costoPromedio = lugar.costoPromedio;
      fila.horarioJson = JSON.stringify(lugar.horario);
      fila.fotosJson = JSON.stringify(lugar.fotos);
      fila.puntoSeguro = lugar.puntoSeguro;
      fila.esEjemplo = lugar.esEjemplo;
      fila.actualizadoEn = Date.parse(lugar.actualizadoEn);
    };
    if (existente) {
      await existente.update(aplicar);
    } else {
      await this.lugares.create((fila) => {
        fila._raw.id = fichaId;
        aplicar(fila);
      });
    }
    await this.reemplazarHorario(fichaId, lugar.horario);
  }

  private async guardarServicio(servicio: Servicio): Promise<void> {
    const existentes = await this.servicios.query(Q.where('ficha_id', servicio.id)).fetch();
    const aplicar = (fila: ServicioLocal) => {
      fila.fichaId = servicio.id;
      fila.prestadorId = servicio.prestadorId;
      fila.lugarId = servicio.lugarId;
      fila.clase = servicio.clase;
      fila.modalidad = servicio.modalidad;
      fila.precio = servicio.precio;
      fila.unidadPrecio = servicio.unidadPrecio;
      fila.duracionMin = servicio.duracionMin;
      fila.puntoEncuentroLat = servicio.puntoEncuentro?.lat ?? null;
      fila.puntoEncuentroLng = servicio.puntoEncuentro?.lng ?? null;
      fila.areaJson = servicio.areaCobertura ? JSON.stringify(servicio.areaCobertura) : null;
      fila.estado = servicio.estado;
      fila.esEjemplo = servicio.esEjemplo;
      fila.actualizadoEn = Date.parse(servicio.actualizadoEn);
    };
    const existente = existentes[0];
    if (existente) {
      await existente.update(aplicar);
    } else {
      await this.servicios.create((fila) => {
        fila._raw.id = servicio.id;
        aplicar(fila);
      });
    }
  }

  private async guardarActividad(actividad: Actividad): Promise<void> {
    const existentes = await this.actividades.query(Q.where('ficha_id', actividad.id)).fetch();
    const aplicar = (fila: ActividadLocal) => {
      fila.fichaId = actividad.id;
      fila.lugarId = actividad.lugarId;
      fila.servicioId = actividad.servicioId;
      fila.modo = actividad.modo;
      fila.dificultad = actividad.dificultad;
      fila.duracionMin = actividad.duracionMin;
      fila.costo = actividad.costo;
      fila.senderoJson = actividad.sendero ? JSON.stringify(actividad.sendero) : null;
      fila.estado = actividad.estado;
      fila.esEjemplo = actividad.esEjemplo;
      fila.actualizadoEn = Date.parse(actividad.actualizadoEn);
    };
    const existente = existentes[0];
    if (existente) {
      await existente.update(aplicar);
    } else {
      await this.actividades.create((fila) => {
        fila._raw.id = actividad.id;
        aplicar(fila);
      });
    }
  }

  private async reemplazarMedia(fichaId: string, media: FichaDetalle['media']): Promise<void> {
    const existentes = await this.media.query(Q.where('ficha_id', fichaId)).fetch();
    await database.write(async () => {
      await database.batch(
        ...existentes.map((fila) => fila.prepareDestroyPermanently()),
        ...media.map((item) =>
          this.media.prepareCreate((fila) => {
            fila.fichaId = fichaId;
            fila.poiId = item.poiId;
            fila.url = item.url;
            fila.miniaturaUrl = item.miniaturaUrl;
            fila.alt = item.alt;
            fila.credito = item.credito;
            fila.orden = item.orden;
            fila.esPortada = item.esPortada;
          }),
        ),
      );
    });
  }

  private async reemplazarHorario(fichaId: string, horario: Horario | null): Promise<void> {
    const existentes = await this.horarios.query(Q.where('ficha_id', fichaId)).fetch();
    const filas: { dia: number; orden: number; cerrado: boolean; abierto24h: boolean; abre: string | null; cierra: string | null }[] = [];
    if (horario) {
      for (const [clave, dia] of DIAS) {
        const rangos = horario[clave];
        if (!Array.isArray(rangos) || rangos.length === 0) {
          filas.push({ dia, orden: 1, cerrado: true, abierto24h: false, abre: null, cierra: null });
          continue;
        }
        rangos.forEach((rango, indice) => {
          const abierto24h = rango[0] === '00:00' && rango[1] === '24:00';
          filas.push({
            dia,
            orden: indice + 1,
            cerrado: false,
            abierto24h,
            abre: abierto24h ? null : rango[0],
            cierra: abierto24h ? null : rango[1],
          });
        });
      }
    }
    await database.write(async () => {
      await database.batch(
        ...existentes.map((fila) => fila.prepareDestroyPermanently()),
        ...filas.map((fila) =>
          this.horarios.prepareCreate((registro) => {
            registro.fichaId = fichaId;
            registro.diaSemana = fila.dia;
            registro.orden = fila.orden;
            registro.cerrado = fila.cerrado;
            registro.abierto24h = fila.abierto24h;
            registro.abre = fila.abre;
            registro.cierra = fila.cierra;
          }),
        ),
      );
    });
  }
}

export type { AporteLocal, ResenaLocal };
