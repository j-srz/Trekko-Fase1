/**
 * Servicio de rutas públicas (FRONT-06 tarea 6).
 *
 * Lee la caché poblada por el pull de `GET /rutas` y crea itinerarios:
 * con red usa E-19; offline construye la propuesta desde la ruta y la encola
 * como `itinerario.guardar` (decisión F0606-04).
 */
import type {
  CategoriaPublica,
  ItinerarioGuardado,
  Ruta as RutaContrato,
  RutaDerivada,
} from '@trekko/contracts';
import * as Crypto from 'expo-crypto';

import { clienteApi } from '@/core/api';
import { esErrorDeRed } from '@/core/api/error-api';
import { CONFIG_ITINERARIO } from '@/core/config/itinerario';
import {
  CatalogoLocalRepo,
  MetaSyncRepo,
  PoiLocalRepo,
  RutaLocalRepo,
} from '@/core/db/repositorios';
import type { Ruta } from '@/core/db/modelos';
import { CLAVE_META_ULTIMO_SYNC, syncService } from '@/core/sync';

import {
  ErrorRutaIncompleta,
  generarDesdeRuta,
  type PoiLocalCandidato,
} from './generador-local.service';
import {
  itinerariosService,
  type ServicioItinerarios,
} from './itinerarios.service';
import type {
  ItinerarioVista,
  ParadaRutaVista,
  RutaResumen,
  RutaVista,
} from '../types';

export interface PuertoClienteRutas {
  get<T>(ruta: string): Promise<T>;
  post<T>(ruta: string, cuerpo?: unknown): Promise<T>;
}

export interface PuertoPoiLocalRutas {
  obtenerPoisActivos(): Promise<PoiLocalCandidato[]>;
}

export interface PuertoCatalogoRutas {
  obtenerCategorias(): Promise<CategoriaPublica[]>;
}

export interface PuertoRutaLocal {
  observarRutas(oyente: (rutas: Ruta[]) => void): () => void;
  obtenerRutas(): Promise<Ruta[]>;
  obtenerRuta(id: string): Promise<{ ruta: Ruta; paradas: import('@/core/db/modelos').RutaParada[] } | null>;
}

export interface PuertoMetaRutas {
  obtener(clave: string): Promise<string | null>;
}

export interface DependenciasRutas {
  cliente: PuertoClienteRutas;
  rutaRepo: PuertoRutaLocal;
  poiRepo: PuertoPoiLocalRutas;
  catalogoRepo: PuertoCatalogoRutas;
  metaRepo: PuertoMetaRutas;
  itinerarios: ServicioItinerarios;
  sincronizar: () => Promise<void>;
}

/** Contrato que consumen los hooks de rutas. */
export interface ServicioRutas {
  observarRutas(oyente: (rutas: RutaResumen[]) => void): () => void;
  obtenerRutas(): Promise<RutaResumen[]>;
  /**
   * Detalle de la ruta. Con `remoto: true` intenta `GET /rutas/:id` para traer
   * las polylines de Ola 3; si falla, conserva la copia local.
   */
  obtenerRuta(
    id: string,
    opciones?: { remoto?: boolean },
  ): Promise<RutaVista | null>;
  usarRuta(
    id: string,
    fecha: string,
    horaInicio: string,
    conectado: boolean | null,
  ): Promise<ItinerarioVista>;
  derivarRuta(id: string, titulo?: string): Promise<RutaDerivada>;
  sincronizar: () => Promise<void>;
}

/** La ruta no está en la caché y no hay red para consultarla. */
export class ErrorRutaNoEncontrada extends Error {
  readonly codigo = 'RUTA_NO_ENCONTRADA';

  constructor() {
    super('La ruta no está disponible sin conexión.');
    this.name = 'ErrorRutaNoEncontrada';
  }
}

/** Errores que la UI sabe traducir; cualquier otro se muestra genérico. */
export function esErrorRutaSinDatos(error: unknown): boolean {
  return error instanceof ErrorRutaIncompleta || error instanceof ErrorRutaNoEncontrada;
}

function normalizarTipo(tipo: string): RutaResumen['tipo'] {
  return tipo === 'original' ? 'original' : 'comunitaria';
}

function normalizarEstado(estado: string): RutaResumen['estado'] {
  if (estado === 'borrador' || estado === 'validada') {
    return estado;
  }
  return 'publicada';
}

function aResumen(ruta: Ruta): RutaResumen {
  return {
    id: ruta.id,
    tipo: normalizarTipo(ruta.tipo),
    estado: normalizarEstado(ruta.estado),
    titulo: ruta.titulo,
    descripcion: ruta.descripcion,
    municipioId: ruta.municipioId,
    autor: ruta.autorJson ?? { id: '', nombre: '' },
    costoEstimado: ruta.costoEstimado ?? 0,
    duracionMin: ruta.duracionMin ?? 0,
    usos: ruta.usos ?? 0,
    publicadaEn:
      ruta.publicadaEn === null
        ? undefined
        : new Date(ruta.publicadaEn).toISOString(),
  };
}

type Coordenadas = Record<string, { lat: number; lng: number }>;

function coordenadasDe(pois: readonly PoiLocalCandidato[]): Coordenadas {
  const coordenadas: Coordenadas = {};
  for (const poi of pois) {
    if (
      Number.isFinite(poi.ubicacionLat) &&
      Number.isFinite(poi.ubicacionLng)
    ) {
      coordenadas[poi.id] = {
        lat: poi.ubicacionLat,
        lng: poi.ubicacionLng,
      };
    }
  }
  return coordenadas;
}

function aParadaVista(
  parada: import('@/core/db/modelos').RutaParada,
  coordenadas: Coordenadas,
): ParadaRutaVista {
  const punto = coordenadas[parada.poiId];
  return {
    poiId: parada.poiId,
    orden: parada.orden,
    duracionVisitaMin: parada.duracionVisitaMin,
    nombre: parada.nombre ?? parada.poiId,
    categoriaSlug: parada.categoriaSlug ?? 'otro',
    costoPromedio: parada.costoPromedio ?? 0,
    ...(punto === undefined ? {} : { lat: punto.lat, lng: punto.lng }),
  };
}

function aVistaDesdeContrato(
  ruta: RutaContrato,
  coordenadas: Coordenadas,
): RutaVista {
  return {
    id: ruta.id,
    tipo: normalizarTipo(ruta.tipo),
    estado: normalizarEstado(ruta.estado),
    titulo: ruta.titulo,
    descripcion: ruta.descripcion ?? null,
    municipioId: ruta.municipioId,
    autor: ruta.autor,
    costoEstimado: Number.isFinite(ruta.costoEstimado) ? ruta.costoEstimado : 0,
    duracionMin: Number.isFinite(ruta.duracionMin) ? ruta.duracionMin : 0,
    usos: Number.isFinite(ruta.usos) ? ruta.usos : 0,
    publicadaEn: ruta.publicadaEn,
    paradas: ruta.paradas.map((parada) => {
      const punto = coordenadas[parada.poiId];
      return {
        poiId: parada.poiId,
        orden: parada.orden,
        duracionVisitaMin: parada.duracionVisitaMin,
        nombre: parada.nombre,
        categoriaSlug: parada.categoriaSlug,
        costoPromedio: parada.costoPromedio,
        polyline: parada.polyline ?? null,
        ...(punto === undefined ? {} : { lat: punto.lat, lng: punto.lng }),
      };
    }),
  };
}

export class RutasService implements ServicioRutas {
  constructor(private readonly deps: DependenciasRutas = dependenciasPorDefecto) {}

  sincronizar: () => Promise<void> = () => this.deps.sincronizar();

  observarRutas(oyente: (rutas: RutaResumen[]) => void): () => void {
    return this.deps.rutaRepo.observarRutas((rutas) => {
      oyente(rutas.map(aResumen));
    });
  }

  async obtenerRutas(): Promise<RutaResumen[]> {
    const rutas = await this.deps.rutaRepo.obtenerRutas();
    return rutas.map(aResumen);
  }

  async obtenerRuta(
    id: string,
    opciones: { remoto?: boolean } = {},
  ): Promise<RutaVista | null> {
    const local = await this.deps.rutaRepo.obtenerRuta(id);
    const base =
      local === null ? null : await this.aVistaLocal(local);

    if (opciones.remoto === true) {
      const remota = await this.obtenerRutaRemota(id);
      if (remota !== null) {
        return remota;
      }
    }

    if (base !== null) {
      return base;
    }
    // Una ruta recién derivada es un borrador propio que el pull de E-15 no
    // publica. `GET /rutas/:id` la devuelve para el dueño autenticado.
    return this.obtenerRutaRemota(id);
  }

  private async aVistaLocal(
    local: import('@/core/db/repositorios').RutaLocalConParadas,
  ): Promise<RutaVista> {
    const pois = await this.deps.poiRepo.obtenerPoisActivos();
    const coordenadas = coordenadasDe(pois);
    return {
      ...aResumen(local.ruta),
      paradas: local.paradas.map((parada) =>
        aParadaVista(parada, coordenadas),
      ),
    };
  }

  private async obtenerRutaRemota(id: string): Promise<RutaVista | null> {
    try {
      const [remota, pois] = await Promise.all([
        this.deps.cliente.get<RutaContrato>(
          `/rutas/${encodeURIComponent(id)}`,
        ),
        this.deps.poiRepo.obtenerPoisActivos(),
      ]);
      return aVistaDesdeContrato(remota, coordenadasDe(pois));
    } catch {
      // Sin red, 401 o 404: la pantalla muestra «no encontrada»/sin conexión.
      return null;
    }
  }

  async usarRuta(
    id: string,
    fecha: string,
    horaInicio: string,
    conectado: boolean | null,
  ): Promise<ItinerarioVista> {
    if (conectado !== false) {
      try {
        return await this.usarRutaOnline(id, fecha, horaInicio);
      } catch (error) {
        if (!esErrorDeRed(error)) {
          throw error;
        }
      }
    }
    return this.usarRutaOffline(id, fecha, horaInicio);
  }

  /** `POST /rutas/:id/derivar`: copia con atribución; la original no cambia. */
  derivarRuta(id: string, titulo?: string): Promise<RutaDerivada> {
    const cuerpo = titulo === undefined ? {} : { titulo };
    return this.deps.cliente.post<RutaDerivada>(
      `/rutas/${encodeURIComponent(id)}/derivar`,
      cuerpo,
    );
  }

  private async usarRutaOnline(
    id: string,
    fecha: string,
    horaInicio: string,
  ): Promise<ItinerarioVista> {
    const opId = Crypto.randomUUID();
    const guardado = await this.deps.cliente.post<ItinerarioGuardado>(
      `/rutas/${encodeURIComponent(id)}/copiar`,
      { opId, fecha, horaInicio },
    );

    return this.deps.itinerarios.registrarLocal({
      id: opId,
      opId,
      servidorId: guardado.id,
      titulo: guardado.titulo ?? null,
      propuesta: guardado,
      creadoEn: Date.parse(guardado.creadoEn) || Date.now(),
      estadoSync: 'ok',
      motivoRechazo: null,
    });
  }

  private async usarRutaOffline(
    id: string,
    fecha: string,
    horaInicio: string,
  ): Promise<ItinerarioVista> {
    const [local, pois, categorias, datosActualizadosA] = await Promise.all([
      this.deps.rutaRepo.obtenerRuta(id),
      this.deps.poiRepo.obtenerPoisActivos(),
      this.deps.catalogoRepo.obtenerCategorias(),
      this.deps.metaRepo.obtener(CLAVE_META_ULTIMO_SYNC),
    ]);

    if (local === null) {
      throw new ErrorRutaNoEncontrada();
    }

    const coordenadas = coordenadasDe(pois);
    const ruta: RutaVista = {
      ...aResumen(local.ruta),
      paradas: local.paradas.map((parada) =>
        aParadaVista(parada, coordenadas),
      ),
    };
    const propuesta = generarDesdeRuta({
      ruta,
      pois,
      categorias,
      fecha,
      horaInicio,
      datosActualizadosA,
      config: CONFIG_ITINERARIO,
    });

    return this.deps.itinerarios.guardar(propuesta, ruta.titulo, false);
  }
}

const dependenciasPorDefecto: DependenciasRutas = {
  cliente: clienteApi,
  rutaRepo: new RutaLocalRepo(),
  poiRepo: new PoiLocalRepo(),
  catalogoRepo: new CatalogoLocalRepo(),
  metaRepo: new MetaSyncRepo(),
  itinerarios: itinerariosService,
  sincronizar: () => syncService.sincronizar(),
};

export const rutasService = new RutasService();
