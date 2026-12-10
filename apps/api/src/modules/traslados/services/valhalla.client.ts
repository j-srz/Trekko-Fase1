import {
  COSTING_VALHALLA,
  type Coordenada,
  type PerfilTraslado,
} from '../tipos';
import { codificarPolyline, decodificarPolyline } from './polyline';

/**
 * Cliente HTTP de Valhalla (autoalojado, OLA-3-B1). Solo lo usa el worker: el
 * generador nunca llama al motor durante la petición del usuario.
 *
 * Endpoints usados:
 * - `POST /sources_to_targets` (matriz; `units=kilometers`).
 * - `POST /route` (trazo completo; `shape` con precisión 6).
 */

export class ErrorValhalla extends Error {
  constructor(
    mensaje: string,
    readonly status?: number,
  ) {
    super(mensaje);
    this.name = 'ErrorValhalla';
  }
}

export interface PeticionMatriz {
  perfil: PerfilTraslado;
  origenes: Coordenada[];
  destinos: Coordenada[];
}

export interface CeldaMatriz {
  /** Índice dentro de `origenes`. */
  desde: number;
  /** Índice dentro de `destinos`. */
  hasta: number;
  distanciaM: number;
  duracionS: number;
}

export interface PeticionRuta {
  perfil: PerfilTraslado;
  origen: Coordenada;
  destino: Coordenada;
}

export interface RespuestaRuta {
  distanciaM: number;
  duracionS: number;
  polyline: string;
  coordenadas: Coordenada[];
}

/** Contrato que consume `TrasladosService`; las pruebas lo sustituyen. */
export interface ClienteValhalla {
  matriz(peticion: PeticionMatriz): Promise<CeldaMatriz[]>;
  ruta(peticion: PeticionRuta): Promise<RespuestaRuta>;
}

export interface OpcionesClienteValhalla {
  baseUrl: string;
  timeoutMs?: number;
}

/** 30 s: una matriz 50×50 en el extracto de Aguascalientes tarda milisegundos. */
export const TIMEOUT_VALHALLA_MS = 30_000;

interface RespuestaMatrizValhalla {
  sources_to_targets?: Array<
    Array<{
      from_index?: number;
      to_index?: number;
      time?: number | null;
      distance?: number | null;
    } | null>
  >;
}

interface RespuestaRutaValhalla {
  trip?: {
    summary?: { length?: number; time?: number };
    legs?: Array<{ shape?: string }>;
  };
}

function validarCoordenada(punto: Coordenada, etiqueta: string): void {
  if (
    !Number.isFinite(punto.lat) ||
    !Number.isFinite(punto.lng) ||
    Math.abs(punto.lat) > 90 ||
    Math.abs(punto.lng) > 180
  ) {
    throw new ErrorValhalla(`${etiqueta} sin coordenadas válidas.`);
  }
}

export class ValhallaClient implements ClienteValhalla {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor(opciones: OpcionesClienteValhalla) {
    this.baseUrl = opciones.baseUrl.replace(/\/+$/, '');
    this.timeoutMs = opciones.timeoutMs ?? TIMEOUT_VALHALLA_MS;
  }

  private ubicaciones(puntos: readonly Coordenada[]) {
    return puntos.map((punto) => ({ lat: punto.lat, lon: punto.lng }));
  }

  private async postear(
    ruta: string,
    cuerpo: Record<string, unknown>,
  ): Promise<unknown> {
    let respuesta: Response;
    try {
      respuesta = await fetch(`${this.baseUrl}${ruta}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cuerpo),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      const motivo = error instanceof Error ? error.message : String(error);
      throw new ErrorValhalla(`No se pudo contactar Valhalla: ${motivo}`);
    }

    if (!respuesta.ok) {
      const detalle = await respuesta.text().catch(() => '');
      throw new ErrorValhalla(
        `Valhalla respondió ${respuesta.status}${
          detalle ? `: ${detalle.slice(0, 500)}` : ''
        }`,
        respuesta.status,
      );
    }

    try {
      return (await respuesta.json()) as unknown;
    } catch {
      throw new ErrorValhalla('Valhalla devolvió una respuesta que no es JSON.');
    }
  }

  async matriz(peticion: PeticionMatriz): Promise<CeldaMatriz[]> {
    if (peticion.origenes.length === 0 || peticion.destinos.length === 0) {
      return [];
    }
    peticion.origenes.forEach((punto, indice) =>
      validarCoordenada(punto, `origen[${indice}]`),
    );
    peticion.destinos.forEach((punto, indice) =>
      validarCoordenada(punto, `destino[${indice}]`),
    );

    const crudo = (await this.postear('/sources_to_targets', {
      sources: this.ubicaciones(peticion.origenes),
      targets: this.ubicaciones(peticion.destinos),
      costing: COSTING_VALHALLA[peticion.perfil],
      units: 'kilometers',
    })) as RespuestaMatrizValhalla;

    if (!Array.isArray(crudo.sources_to_targets)) {
      throw new ErrorValhalla(
        'La matriz de Valhalla no trae sources_to_targets.',
      );
    }

    const celdas: CeldaMatriz[] = [];
    crudo.sources_to_targets.forEach((fila, indiceOrigen) => {
      if (!Array.isArray(fila)) {
        return;
      }
      fila.forEach((celda, indiceDestino) => {
        if (!celda) {
          return;
        }
        const distanciaKm = celda.distance;
        const duracionS = celda.time;
        if (
          typeof distanciaKm !== 'number' ||
          typeof duracionS !== 'number' ||
          !Number.isFinite(distanciaKm) ||
          !Number.isFinite(duracionS)
        ) {
          return;
        }
        celdas.push({
          desde: celda.from_index ?? indiceOrigen,
          hasta: celda.to_index ?? indiceDestino,
          distanciaM: Math.max(0, Math.round(distanciaKm * 1000)),
          duracionS: Math.max(0, Math.round(duracionS)),
        });
      });
    });

    return celdas;
  }

  async ruta(peticion: PeticionRuta): Promise<RespuestaRuta> {
    validarCoordenada(peticion.origen, 'origen');
    validarCoordenada(peticion.destino, 'destino');

    const crudo = (await this.postear('/route', {
      locations: this.ubicaciones([peticion.origen, peticion.destino]),
      costing: COSTING_VALHALLA[peticion.perfil],
      units: 'kilometers',
    })) as RespuestaRutaValhalla;

    const legs = crudo.trip?.legs;
    if (!Array.isArray(legs) || legs.length === 0) {
      throw new ErrorValhalla('La ruta de Valhalla no trae trip.legs.');
    }

    const coordenadas: Coordenada[] = [];
    for (const leg of legs) {
      if (!leg.shape) {
        continue;
      }
      const tramo = decodificarPolyline(leg.shape);
      // El shape de cada leg arranca en cero: se evita duplicar el vértice
      // donde termina el tramo anterior.
      const inicio =
        coordenadas.length > 0 && tramo.length > 0 ? 1 : 0;
      coordenadas.push(...tramo.slice(inicio));
    }
    if (coordenadas.length < 2) {
      throw new ErrorValhalla('La ruta de Valhalla no trajo un trazo utilizable.');
    }

    const distanciaKm = crudo.trip?.summary?.length;
    const duracionS = crudo.trip?.summary?.time;
    if (
      typeof distanciaKm !== 'number' ||
      typeof duracionS !== 'number' ||
      !Number.isFinite(distanciaKm) ||
      !Number.isFinite(duracionS)
    ) {
      throw new ErrorValhalla('La ruta de Valhalla no trae trip.summary.');
    }

    return {
      distanciaM: Math.max(0, Math.round(distanciaKm * 1000)),
      duracionS: Math.max(0, Math.round(duracionS)),
      // Se recodifica la unión de legs para tener una sola polyline coherente.
      polyline: codificarPolyline(coordenadas),
      coordenadas,
    };
  }
}
