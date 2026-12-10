/**
 * Lectura pública de fichas, tarifas, duración, reseñas y ofertas del lugar
 * (E-49…E-56). Única puerta de la UI a `/fichas`, `/servicios`,
 * `/actividades`, `/prestadores` y `/rutas/:id/derivar`.
 *
 * El detalle se lee de red (no hay caché nueva en esta ola): si no hay
 * conexión el hook lo informa y la pantalla muestra un estado explícito.
 */
import type {
  Actividad,
  DuracionObservada,
  FichaDetalle,
  PrestadorDetalle,
  ResenaFicha,
  RespuestaPaginada,
  RutaDerivada,
  Servicio,
  Tarifa,
} from '@trekko/contracts';

import { clienteApi } from '@/core/api';
import { esErrorDeRed } from '@/core/api/error-api';
import { FichaLocalRepo } from '@/core/db/repositorios';

import type { FichaVista, OfertaLugar } from '../types';
import { TIPO_OFERTA } from '../types';
import { esNoEncontrado } from './errores-fichas';

/** Límite de la API para listas (01 §4: limit 1–50). */
const LIMITE_LISTA = 50;

export interface PuertoClienteFichas {
  get<T>(ruta: string): Promise<T>;
  post<T>(ruta: string, cuerpo?: unknown): Promise<T>;
}

/** Caché v4 de fichas (OLA-4-B2). Opcional para las pruebas antiguas. */
export interface PuertoCacheFichas {
  guardarDetalle(detalle: FichaDetalle): Promise<void>;
  guardarTarifas(fichaId: string, tarifas: Tarifa[]): Promise<void>;
  guardarPrestador(prestador: PrestadorDetalle): Promise<void>;
  obtenerTarifas(fichaId: string): Promise<Tarifa[]>;
  obtenerFicha(id: string): Promise<{ detalleJson: string | null } | null>;
  obtenerPrestador(
    id: string,
  ): Promise<{
    id: string;
    tipo: string;
    nombre: string;
    descripcion: string | null;
    telefono: string | null;
    whatsapp: string | null;
    correoContacto: string | null;
    sitioWeb: string | null;
    instagram: string | null;
    idiomasJson: string | null;
    verificado: boolean;
    estado: string;
    actualizadoEn: number;
  } | null>;
}

export interface DependenciasFichas {
  cliente: PuertoClienteFichas;
  cache?: PuertoCacheFichas;
}

/** Contrato que consumen los hooks (sustituible por un doble). */
export interface ServicioFichas {
  obtener(id: string): Promise<FichaVista | null>;
  listarTarifas(fichaId: string): Promise<Tarifa[]>;
  obtenerDuracion(fichaId: string): Promise<DuracionObservada | null>;
  listarResenas(fichaId: string): Promise<ResenaFicha[]>;
  listarOfertasLugar(lugarId: string): Promise<OfertaLugar[]>;
  obtenerPrestador(prestadorId: string): Promise<PrestadorDetalle | null>;
  derivarRuta(rutaId: string, titulo?: string): Promise<RutaDerivada>;
}

export const RUTAS_API_FICHAS = {
  ficha: (id: string) => `/fichas/${encodeURIComponent(id)}`,
  tarifas: (id: string) => `/fichas/${encodeURIComponent(id)}/tarifas`,
  duracion: (id: string) => `/fichas/${encodeURIComponent(id)}/duracion`,
  resenas: (id: string) =>
    `/fichas/${encodeURIComponent(id)}/resenas?page=1&limit=${LIMITE_LISTA}`,
  serviciosDeLugar: (lugarId: string) =>
    `/servicios?lugarId=${encodeURIComponent(lugarId)}&page=1&limit=${LIMITE_LISTA}`,
  actividadesDeLugar: (lugarId: string) =>
    `/actividades?lugarId=${encodeURIComponent(lugarId)}&page=1&limit=${LIMITE_LISTA}`,
  prestador: (id: string) => `/prestadores/${encodeURIComponent(id)}`,
  derivar: (id: string) => `/rutas/${encodeURIComponent(id)}/derivar`,
} as const;

/**
 * Aplana `FichaDetalle` al modelo de UI. El subtipo presente decide de dónde
 * salen descripción, duración, ubicación y precio (no se inventa ninguno).
 */
export function aFichaVista(ficha: FichaDetalle): FichaVista {
  const servicio = ficha.servicio ?? null;
  const actividad = ficha.actividad ?? null;
  const lugar = ficha.lugar ?? null;

  const descripcion = servicio?.descripcion ?? actividad?.descripcion ?? lugar?.descripcion ?? null;

  return {
    id: ficha.id,
    tipo: ficha.tipo,
    nombre: ficha.nombre,
    estado: ficha.estado,
    esEjemplo: ficha.esEjemplo,
    descripcion,
    media: ficha.media.map((item) => item.url),
    contacto: ficha.contacto,
    contactoOrigen: ficha.contactoOrigen,
    prestadorId: servicio?.prestadorId ?? null,
    lugarId:
      servicio?.lugarId ??
      actividad?.lugarId ??
      (ficha.tipo === 'lugar' ? ficha.id : null),
    puntoEncuentro: servicio?.puntoEncuentro ?? null,
    areaCobertura: servicio?.areaCobertura ?? null,
    duracionMin:
      servicio?.duracionMin ??
      actividad?.duracionMin ??
      lugar?.duracionVisitaMin ??
      null,
    duracionMax: servicio?.duracionMax ?? actividad?.duracionMax ?? null,
    clase: servicio?.clase ?? null,
    modalidad: servicio?.modalidad ?? null,
    unidadPrecio: servicio?.unidadPrecio ?? null,
    precio: servicio?.precio ?? actividad?.costo ?? lugar?.costoPromedio ?? null,
    capacidad: servicio?.capacidad ?? null,
    idiomas: servicio?.idiomas ?? [],
    incluye: servicio?.incluye ?? [],
    requiereReserva: servicio?.requiereReserva ?? false,
    modo: actividad?.modo ?? null,
    dificultad: actividad?.dificultad ?? null,
    requiereEquipo: actividad?.requiereEquipo ?? false,
    edadMin: actividad?.edadMin ?? null,
    puntoSeguro: lugar?.puntoSeguro ?? false,
  };
}

function aOfertaServicio(servicio: Servicio): OfertaLugar {
  return {
    id: servicio.id,
    nombre: servicio.nombre,
    tipo: TIPO_OFERTA.servicio,
    clase: servicio.clase,
    modo: null,
    duracionMin: servicio.duracionMin,
    precio: servicio.precio,
    esEjemplo: servicio.esEjemplo,
  };
}

function aOfertaActividad(actividad: Actividad): OfertaLugar {
  return {
    id: actividad.id,
    nombre: actividad.nombre,
    tipo: TIPO_OFERTA.actividad,
    clase: null,
    modo: actividad.modo,
    duracionMin: actividad.duracionMin,
    precio: actividad.costo,
    esEjemplo: actividad.esEjemplo,
  };
}

export class FichasService implements ServicioFichas {
  constructor(
    private readonly deps: DependenciasFichas = dependenciasPorDefecto,
  ) {}

  async obtener(id: string): Promise<FichaVista | null> {
    try {
      const detalle = await this.deps.cliente.get<FichaDetalle>(
        RUTAS_API_FICHAS.ficha(id),
      );
      await this.deps.cache?.guardarDetalle(detalle);
      return aFichaVista(detalle);
    } catch (error) {
      if (esNoEncontrado(error)) {
        return null;
      }
      if (!esErrorDeRed(error)) {
        throw error;
      }
      const cache = await this.deps.cache?.obtenerFicha(id);
      if (!cache?.detalleJson) {
        throw error;
      }
      return aFichaVista(JSON.parse(cache.detalleJson) as FichaDetalle);
    }
  }

  async listarTarifas(fichaId: string): Promise<Tarifa[]> {
    try {
      const tarifas = await this.deps.cliente.get<Tarifa[]>(
        RUTAS_API_FICHAS.tarifas(fichaId),
      );
      await this.deps.cache?.guardarTarifas(fichaId, tarifas);
      return tarifas;
    } catch (error) {
      if (!esErrorDeRed(error)) {
        throw error;
      }
      return (await this.deps.cache?.obtenerTarifas(fichaId)) ?? [];
    }
  }

  async obtenerDuracion(fichaId: string): Promise<DuracionObservada | null> {
    try {
      return await this.deps.cliente.get<DuracionObservada>(
        RUTAS_API_FICHAS.duracion(fichaId),
      );
    } catch (error) {
      if (esNoEncontrado(error)) {
        return null;
      }
      throw error;
    }
  }

  async listarResenas(fichaId: string): Promise<ResenaFicha[]> {
    const pagina = await this.deps.cliente.get<RespuestaPaginada<ResenaFicha>>(
      RUTAS_API_FICHAS.resenas(fichaId),
    );
    return pagina.data;
  }

  async listarOfertasLugar(lugarId: string): Promise<OfertaLugar[]> {
    if (lugarId.length === 0) {
      return [];
    }
    const [servicios, actividades] = await Promise.all([
      this.deps.cliente.get<RespuestaPaginada<Servicio>>(
        RUTAS_API_FICHAS.serviciosDeLugar(lugarId),
      ),
      this.deps.cliente.get<RespuestaPaginada<Actividad>>(
        RUTAS_API_FICHAS.actividadesDeLugar(lugarId),
      ),
    ]);
    return [...servicios.data.map(aOfertaServicio), ...actividades.data.map(aOfertaActividad)];
  }

  async obtenerPrestador(prestadorId: string): Promise<PrestadorDetalle | null> {
    try {
      const prestador = await this.deps.cliente.get<PrestadorDetalle>(
        RUTAS_API_FICHAS.prestador(prestadorId),
      );
      await this.deps.cache?.guardarPrestador(prestador);
      return prestador;
    } catch (error) {
      if (esNoEncontrado(error)) {
        return null;
      }
      if (!esErrorDeRed(error)) {
        throw error;
      }
      const cache = await this.deps.cache?.obtenerPrestador(prestadorId);
      if (!cache) {
        throw error;
      }
      return {
        id: cache.id,
        tipo: cache.tipo as PrestadorDetalle['tipo'],
        nombre: cache.nombre,
        descripcion: cache.descripcion,
        telefono: cache.telefono,
        whatsapp: cache.whatsapp,
        correoContacto: cache.correoContacto,
        sitioWeb: cache.sitioWeb,
        instagram: cache.instagram,
        idiomas: JSON.parse(cache.idiomasJson ?? '[]') as string[],
        verificado: cache.verificado,
        estado: cache.estado as PrestadorDetalle['estado'],
        servicios: [],
        creadoEn: new Date(cache.actualizadoEn).toISOString(),
        actualizadoEn: new Date(cache.actualizadoEn).toISOString(),
      };
    }
  }

  derivarRuta(rutaId: string, titulo?: string): Promise<RutaDerivada> {
    const cuerpo = titulo === undefined ? {} : { titulo };
    return this.deps.cliente.post<RutaDerivada>(
      RUTAS_API_FICHAS.derivar(rutaId),
      cuerpo,
    );
  }
}

const dependenciasPorDefecto: DependenciasFichas = {
  cliente: clienteApi,
  cache: new FichaLocalRepo(),
};

export const fichasService = new FichasService();
