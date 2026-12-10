/**
 * Favoritos, check-in, reseñas y aportes (E-31/E-52) desde el móvil.
 *
 * El check-in es idempotente por `opId`: el flujo reutiliza el mismo UUID al
 * reintentar para que la API devuelva el existente en lugar de duplicarlo. La
 * generación del UUID se inyecta como dependencia para poder probarla.
 *
 * Estas mutaciones son online-only en Ola 2. No se encolan en `cola_sync`
 * (pendiente documentado); la UI avisa cuando no hay conexión.
 */
import type {
  Aporte,
  CheckIn,
  CriterioResena,
  EstadoFavorito,
  EstadoFavoritoConsulta,
  PuntoGeo,
  Resena,
} from '@trekko/contracts';
import * as Crypto from 'expo-crypto';

import { clienteApi } from '@/core/api';
import { ContenidoLocalRepo } from '@/core/db/repositorios';
import { syncService } from '@/core/sync';

import { METODO_CHECKIN_MANUAL } from '../types';

export interface PuertoClienteExperiencia {
  get<T>(ruta: string): Promise<T>;
  post<T>(ruta: string, cuerpo?: unknown): Promise<T>;
  delete<T>(ruta: string): Promise<T>;
}

/** Cola local de contenido (OLA-4-B2). Opcional para pruebas antiguas. */
export interface PuertoContenidoLocal {
  guardarResenaPendiente(datos: {
    opId: string;
    fichaId: string;
    usuarioId: string | null;
    checkInId: string | null;
    calificacion: number;
    texto: string | null;
    origen: string;
  }): Promise<void>;
  guardarAportePendiente(datos: {
    opId: string;
    fichaId: string;
    usuarioId: string | null;
    tipo: string;
    texto: string | null;
    duracionMin: number | null;
    fotos: string[];
  }): Promise<void>;
}

export interface DependenciasExperiencia {
  cliente: PuertoClienteExperiencia;
  generarOpId: () => string;
  contenido?: PuertoContenidoLocal;
  encolar?: (tipo: string, datos: Record<string, unknown>, opId: string) => Promise<string>;
}

/** Contrato que consumen los hooks (sustituible por un doble). */
export interface ServicioExperiencia {
  /** Genera un `opId` nuevo; el flujo lo crea antes de pedir el check-in. */
  nuevoOpId(): string;
  consultarFavorito(fichaId: string): Promise<EstadoFavoritoConsulta>;
  marcarFavorito(fichaId: string, favorito: boolean): Promise<EstadoFavorito>;
  crearCheckIn(
    fichaId: string,
    opId?: string,
    duracionMin?: number | null,
    ubicacion?: PuntoGeo | null,
  ): Promise<CheckIn>;
  crearResena(
    fichaId: string,
    checkInId: string,
    calificacion: number,
    texto: string,
    criterios: CriterioResena[],
  ): Promise<Resena>;
  crearAporte(
    fichaId: string,
    tipo: string,
    texto: string,
    duracionMin?: number | null,
  ): Promise<Aporte>;
  /** Guarda una reseña sin red y la deja en `cola_sync` (OLA-4-B2). */
  guardarResenaOffline?(
    fichaId: string,
    checkInId: string,
    calificacion: number,
    texto: string,
    criterios: CriterioResena[],
  ): Promise<Resena>;
  /** Guarda un aporte sin red y lo deja en `cola_sync` (OLA-4-B2). */
  guardarAporteOffline?(
    fichaId: string,
    tipo: string,
    texto: string,
    duracionMin: number | null,
  ): Promise<Aporte>;
}

export const RUTAS_API_EXPERIENCIA = {
  favorito: (fichaId: string) =>
    `/fichas/${encodeURIComponent(fichaId)}/favorito`,
  checkIns: '/check-ins',
  resenas: '/resenas',
  aportes: '/aportes',
} as const;

function duracionValida(valor: number | null | undefined): number | undefined {
  return typeof valor === 'number' && Number.isFinite(valor) && valor > 0
    ? Math.round(valor)
    : undefined;
}

export class ExperienciaService implements ServicioExperiencia {
  constructor(
    private readonly deps: DependenciasExperiencia = dependenciasPorDefecto,
  ) {}

  nuevoOpId(): string {
    return this.deps.generarOpId();
  }

  consultarFavorito(fichaId: string): Promise<EstadoFavoritoConsulta> {
    return this.deps.cliente.get<EstadoFavoritoConsulta>(
      RUTAS_API_EXPERIENCIA.favorito(fichaId),
    );
  }

  marcarFavorito(fichaId: string, favorito: boolean): Promise<EstadoFavorito> {
    const ruta = RUTAS_API_EXPERIENCIA.favorito(fichaId);
    return favorito
      ? this.deps.cliente.post<EstadoFavorito>(ruta)
      : this.deps.cliente.delete<EstadoFavorito>(ruta);
  }

  crearCheckIn(
    fichaId: string,
    opId?: string,
    duracionMin?: number | null,
    ubicacion?: PuntoGeo | null,
  ): Promise<CheckIn> {
    const cuerpo: Record<string, unknown> = {
      opId: opId ?? this.nuevoOpId(),
      fichaId,
      metodo: METODO_CHECKIN_MANUAL,
    };
    const duracion = duracionValida(duracionMin);
    if (duracion !== undefined) {
      cuerpo.duracionMin = duracion;
    }
    if (ubicacion !== undefined && ubicacion !== null) {
      cuerpo.ubicacion = ubicacion;
    }
    return this.deps.cliente.post<CheckIn>(RUTAS_API_EXPERIENCIA.checkIns, cuerpo);
  }

  crearResena(
    fichaId: string,
    checkInId: string,
    calificacion: number,
    texto: string,
    criterios: CriterioResena[],
  ): Promise<Resena> {
    const cuerpo: Record<string, unknown> = {
      fichaId,
      checkInId,
      calificacion,
      origen: 'verificada',
    };
    const limpio = texto.trim();
    if (limpio.length > 0) {
      cuerpo.texto = limpio;
    }
    if (criterios.length > 0) {
      cuerpo.criterios = criterios;
    }
    return this.deps.cliente.post<Resena>(RUTAS_API_EXPERIENCIA.resenas, cuerpo);
  }

  crearAporte(
    fichaId: string,
    tipo: string,
    texto: string,
    duracionMin?: number | null,
  ): Promise<Aporte> {
    const cuerpo: Record<string, unknown> = { fichaId, tipo };
    const limpio = texto.trim();
    if (limpio.length > 0) {
      cuerpo.texto = limpio;
    }
    const duracion = duracionValida(duracionMin);
    if (duracion !== undefined) {
      cuerpo.duracionMin = duracion;
    }
    return this.deps.cliente.post<Aporte>(RUTAS_API_EXPERIENCIA.aportes, cuerpo);
  }

  async guardarResenaOffline(
    fichaId: string,
    checkInId: string,
    calificacion: number,
    texto: string,
    criterios: CriterioResena[],
  ): Promise<Resena> {
    const opId = this.nuevoOpId();
    const limpio = texto.trim();
    const cuerpo: Record<string, unknown> = {
      fichaId,
      checkInId,
      calificacion,
      origen: 'verificada',
    };
    if (limpio.length > 0) {
      cuerpo.texto = limpio;
    }
    if (criterios.length > 0) {
      cuerpo.criterios = criterios;
    }
    await this.deps.contenido?.guardarResenaPendiente({
      opId,
      fichaId,
      usuarioId: null,
      checkInId,
      calificacion,
      texto: limpio.length > 0 ? limpio : null,
      origen: 'verificada',
    });
    if (this.deps.encolar) {
      await this.deps.encolar('resena.crear', cuerpo, opId);
    }
    return {
      id: opId,
      usuarioId: '',
      fichaId,
      checkInId,
      calificacion,
      texto: limpio.length > 0 ? limpio : null,
      origen: 'verificada',
      oculta: false,
      creadoEn: new Date().toISOString(),
    };
  }

  async guardarAporteOffline(
    fichaId: string,
    tipo: string,
    texto: string,
    duracionMin: number | null,
  ): Promise<Aporte> {
    const opId = this.nuevoOpId();
    const limpio = texto.trim();
    const cuerpo: Record<string, unknown> = { fichaId, tipo };
    if (limpio.length > 0) {
      cuerpo.texto = limpio;
    }
    const duracion = duracionValida(duracionMin);
    if (duracion !== undefined) {
      cuerpo.duracionMin = duracion;
    }
    await this.deps.contenido?.guardarAportePendiente({
      opId,
      fichaId,
      usuarioId: null,
      tipo,
      texto: limpio.length > 0 ? limpio : null,
      duracionMin: duracion ?? null,
      fotos: [],
    });
    if (this.deps.encolar) {
      await this.deps.encolar('aporte.crear', cuerpo, opId);
    }
    return {
      id: opId,
      fichaId,
      usuarioId: '',
      tipo,
      texto: limpio.length > 0 ? limpio : null,
      duracionMin: duracion ?? null,
      fotos: [],
      estado: 'pendiente',
      creadoEn: new Date().toISOString(),
    };
  }
}

const dependenciasPorDefecto: DependenciasExperiencia = {
  cliente: clienteApi,
  generarOpId: () => Crypto.randomUUID(),
  contenido: new ContenidoLocalRepo(),
  encolar: (tipo, datos, opId) => syncService.encolar(tipo, datos, opId),
};

export const experienciaService = new ExperienciaService();
