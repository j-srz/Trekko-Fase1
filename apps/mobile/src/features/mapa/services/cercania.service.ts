/**
 * Cercanía del mapa (FRONT-05 tarea 4).
 *
 * La distancia local usa haversine con las MISMAS constantes que
 * `apps/api/src/common/utils/geo.ts` (misma fórmula que el servidor). Cuando
 * BACK-04 cree `packages/itinerario-core`, esta función debe moverse allí para
 * que API y móvil compartan una sola implementación (decisión F0505-01).
 */
import type {
  PoiResumen,
  PuntoGeo,
  RespuestaPaginada,
} from '@trekko/contracts';

import { clienteApi } from '@/core/api';
import { PoiLocalRepo } from '@/core/db/repositorios';
import { estaAbierto } from '@/features/catalogo/services/horario';
import type { PoiVista } from '@/features/catalogo/types';

import type { FiltrosMapa, OrigenMapa, PoiMapa } from '../types';

/** Radio medio terrestre en metros (IUGG), idéntico al del API. */
export const RADIO_TIERRA_M = 6_371_008.8;
const A_RADIANES = Math.PI / 180;

/** Distancia haversine en metros entre dos puntos. */
export function haversineMetros(desde: PuntoGeo, hasta: PuntoGeo): number {
  const dLat = (hasta.lat - desde.lat) * A_RADIANES;
  const dLng = (hasta.lng - desde.lng) * A_RADIANES;
  const lat1 = desde.lat * A_RADIANES;
  const lat2 = hasta.lat * A_RADIANES;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 2 * RADIO_TIERRA_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Municipio cuyo centroide está más cerca de `punto`. */
export function municipioMasCercano<T extends { centroide: PuntoGeo }>(
  municipios: readonly T[],
  punto: PuntoGeo,
): T | null {
  let mejor: T | null = null;
  let mejorDistancia = Number.POSITIVE_INFINITY;

  for (const municipio of municipios) {
    const distancia = haversineMetros(punto, municipio.centroide);
    if (distancia < mejorDistancia) {
      mejor = municipio;
      mejorDistancia = distancia;
    }
  }

  return mejor;
}

/**
 * Aplica radio, categorías, «Abierto ahora» y municipio sobre la caché local.
 * La distancia se calcula siempre desde `origen` para filtrar; solo se expone
 * cuando el origen es la ubicación real del usuario (decisión F0505-06).
 */
export function filtrarPoisMapa(
  pois: readonly PoiVista[],
  filtros: FiltrosMapa,
  origen: OrigenMapa | null,
  ahora: Date = new Date(),
): PoiMapa[] {
  const categorias = new Set(filtros.categorias);

  const resultado: PoiMapa[] = [];

  for (const poi of pois) {
    if (categorias.size > 0 && !categorias.has(poi.categoria.slug)) {
      continue;
    }

    if (filtros.municipioId !== null && poi.municipioId !== filtros.municipioId) {
      continue;
    }

    // Horario desconocido se conserva: igual que E-08 (B0103-03).
    if (filtros.soloAbiertos && estaAbierto(poi.horario, ahora) === false) {
      continue;
    }

    let distancia: number | null = null;
    if (origen !== null) {
      distancia = haversineMetros(origen, poi.ubicacion);
      if (distancia > filtros.radioM) {
        continue;
      }
    }

    resultado.push({
      ...poi,
      distanciaM: origen?.tipo === 'usuario' ? distancia : null,
    });
  }

  return resultado.sort((a, b) => {
    if (a.distanciaM !== null && b.distanciaM !== null) {
      return a.distanciaM - b.distanciaM;
    }
    if (a.destacado !== b.destacado) {
      return a.destacado ? -1 : 1;
    }
    return a.nombre.localeCompare(b.nombre);
  });
}

/** Consulta que se envía a `GET /pois/cercanos` (E-08). */
export interface ConsultaCercanos {
  origen: PuntoGeo;
  radioM: number;
  categorias: string[];
  municipioId: number | null;
  soloAbiertos: boolean;
  ahora: Date;
}

export interface ResultadoCercanos {
  /** Total real del servidor dentro del radio. */
  total: number;
  /** POIs descargados y guardados en la caché local. */
  descargados: number;
}

/** Puerto mínimo del cliente HTTP (facilita las pruebas). */
export interface PuertoCliente {
  get<T>(ruta: string): Promise<T>;
}

/** Puerto del repositorio local que usa la cercanía. */
export interface PuertoPoiLocalCercania {
  guardarResumen(resumen: PoiResumen): Promise<void>;
}

export interface DependenciasCercania {
  cliente: PuertoCliente;
  poiRepo: PuertoPoiLocalCercania;
}

/** `limit` máximo que acepta el API (PaginacionDto). */
export const LIMITE_PAGINA = 50;

/** Tope de seguridad: 10 × 50 = 500 POIs por consulta (decisión F0505-07). */
export const MAX_PAGINAS = 10;

/** Ruta de E-08. */
export const RUTA_CERCANOS = '/pois/cercanos';

/**
 * Servicio de cercanía: pinta primero la caché (lo hace el hook) y después
 * refresca desde E-08 paginando y guardando cada resumen en local.
 */
export class CercaniaService {
  constructor(private readonly deps: DependenciasCercania = dependenciasPorDefecto) {}

  async buscarCercanos(consulta: ConsultaCercanos): Promise<ResultadoCercanos> {
    let total = 0;
    let descargados = 0;

    for (let pagina = 1; pagina <= MAX_PAGINAS; pagina += 1) {
      const respuesta = await this.deps.cliente.get<RespuestaPaginada<PoiResumen>>(
        construirRuta(consulta, pagina),
      );

      for (const resumen of respuesta.data) {
        await this.deps.poiRepo.guardarResumen(resumen);
        descargados += 1;
      }

      total = respuesta.meta.total;

      if (respuesta.data.length === 0) {
        break;
      }
      if (pagina * respuesta.meta.limit >= total) {
        break;
      }
    }

    return { total, descargados };
  }
}

/** Construye la query de E-08 sin interpolar valores sin codificar. */
export function construirRuta(consulta: ConsultaCercanos, pagina: number): string {
  const parametros = [
    `lat=${consulta.origen.lat}`,
    `lng=${consulta.origen.lng}`,
    `radioM=${consulta.radioM}`,
    `limit=${LIMITE_PAGINA}`,
    `page=${pagina}`,
    'orden=distancia',
  ];

  if (consulta.categorias.length > 0) {
    parametros.push(`categoria=${encodeURIComponent(consulta.categorias.join(','))}`);
  }
  if (consulta.municipioId !== null) {
    parametros.push(`municipioId=${consulta.municipioId}`);
  }
  if (consulta.soloAbiertos) {
    parametros.push(`abiertoEn=${encodeURIComponent(consulta.ahora.toISOString())}`);
  }

  return `${RUTA_CERCANOS}?${parametros.join('&')}`;
}

const dependenciasPorDefecto: DependenciasCercania = {
  cliente: clienteApi,
  poiRepo: new PoiLocalRepo(),
};

export const cercaniaService = new CercaniaService();
