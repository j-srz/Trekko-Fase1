import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type {
  CoberturaPerfil,
  Coordenada,
  FilaMatriz,
  FilaTramo,
  ParTraslado,
  PerfilTraslado,
} from '../tipos';
import { PERFILES_TRASLADO } from '../tipos';

/**
 * Acceso a `config_generador`, `traslado`, `v_traslados_faltantes` y las
 * tablas de paradas (solo lectura). Único lugar del módulo con SQL (01 §2.2 R3).
 *
 * Las consultas de faltantes y de trazos pendientes pagan con `LIMIT`; con
 * 300 POIs la vista devuelve ~269 100 pares y el worker nunca la materializa
 * completa.
 */

export interface ResultadoUpsertMatriz {
  insertados: number;
  actualizados: number;
}

export interface FilaTrazo {
  origenId: string;
  destinoId: string;
}

/** Agrupación de paradas consecutivas usada por el worker de trazos. */
const CTE_PARES_USADOS = `
  WITH pares AS (
    SELECT
      rp.ruta_id::text AS grupo,
      rp.ficha_id,
      rp.orden
    FROM ruta_poi rp
    WHERE rp.ficha_id IS NOT NULL

    UNION ALL

    SELECT
      ip.itinerario_id::text || ':' || ip.dia::text AS grupo,
      ip.ficha_id,
      ip.orden
    FROM itinerario_parada ip
    WHERE ip.ficha_id IS NOT NULL
  ),
  consecutivos AS (
    SELECT
      grupo,
      ficha_id AS origen_id,
      lead(ficha_id) OVER (
        PARTITION BY grupo
        ORDER BY orden, ficha_id
      ) AS destino_id
    FROM pares
  ),
  usados AS (
    SELECT DISTINCT origen_id, destino_id
    FROM consecutivos
    WHERE destino_id IS NOT NULL
      AND origen_id <> destino_id
  )
`;

@Injectable()
export class TrasladoRepository {
  constructor(private readonly dataSource: DataSource) {}

  /** Cobertura por perfil: esperados, vigentes y pendientes de la vista. */
  async cobertura(): Promise<CoberturaPerfil[]> {
    const filas = await this.dataSource.query<
      Array<{ perfil: PerfilTraslado; esperados: number; calculados: number }>
    >(
      `
        SELECT
          p.perfil,
          (SELECT count(*)::int FROM poi)
            * ((SELECT count(*)::int FROM poi) - 1) AS esperados,
          (
            SELECT count(*)::int
            FROM traslado t
            WHERE t.perfil = p.perfil
              AND NOT t.obsoleto
              AND t.distancia_m IS NOT NULL
          ) AS calculados
        FROM (VALUES ('auto'::text), ('caminando'::text), ('bicicleta'::text))
          AS p(perfil)
      `,
    );
    const faltantes = await this.dataSource.query<
      Array<{ perfil: PerfilTraslado; pendientes: number }>
    >(
      `
        SELECT perfil, count(*)::int AS pendientes
        FROM v_traslados_faltantes
        GROUP BY perfil
      `,
    );
    const pendientesPorPerfil = new Map(
      faltantes.map((fila) => [fila.perfil, fila.pendientes]),
    );

    return PERFILES_TRASLADO.map((perfil) => {
      const fila = filas.find((candidata) => candidata.perfil === perfil);
      return {
        perfil,
        esperados: Math.max(0, fila?.esperados ?? 0),
        calculados: fila?.calculados ?? 0,
        pendientes: pendientesPorPerfil.get(perfil) ?? 0,
      };
    });
  }

  /** Pares de la cola del worker, en orden estable para reanudar. */
  async listarFaltantes(
    perfil: PerfilTraslado,
    limite: number,
  ): Promise<ParTraslado[]> {
    const filas = await this.dataSource.query<
      Array<{ origen_id: string; destino_id: string }>
    >(
      `
        SELECT origen_id, destino_id
        FROM v_traslados_faltantes
        WHERE perfil = $1
        ORDER BY origen_id, destino_id
        LIMIT $2
      `,
      [perfil, limite],
    );
    return filas.map((fila) => ({
      origenId: fila.origen_id,
      destinoId: fila.destino_id,
    }));
  }

  /**
   * Puntos de ruteo de los POIs pedidos: `punto_ruteo` si existe, si no
   * `ubicacion`. Devuelve solo los que tienen fila (los borrados desaparecen
   * por la FK, pero el worker no asume que el id siga vivo).
   */
  async obtenerPuntosRuteo(
    fichaIds: readonly string[],
  ): Promise<Map<string, Coordenada>> {
    if (fichaIds.length === 0) {
      return new Map();
    }
    const filas = await this.dataSource.query<
      Array<{ id: string; lat: number; lng: number }>
    >(
      `
        SELECT
          ficha_id AS id,
          ST_Y(COALESCE(punto_ruteo, ubicacion)) AS lat,
          ST_X(COALESCE(punto_ruteo, ubicacion)) AS lng
        FROM poi
        WHERE ficha_id = ANY($1::uuid[])
      `,
      [fichaIds],
    );
    return new Map(
      filas.map((fila) => [
        fila.id,
        { lat: Number(fila.lat), lng: Number(fila.lng) },
      ]),
    );
  }

  /**
   * Upsert idempotente de una matriz. `ON CONFLICT` solo actualiza la fila si
   * estaba obsoleta o si cambió `version_red`; una fila vigente con la misma
   * versión de red no se recalcula ni se reescribe. `polyline`/`ruta` no se
   * tocan aquí (los llena el worker de trazos).
   *
   * `RETURNING (xmax = 0)` distingue insertados de actualizados.
   */
  async upsertMatriz(
    filas: readonly FilaMatriz[],
    versionRed: string,
  ): Promise<ResultadoUpsertMatriz> {
    if (filas.length === 0) {
      return { insertados: 0, actualizados: 0 };
    }

    const calculadoEn = new Date();
    const resultado = await this.dataSource.query<
      Array<{ insertado: boolean }>
    >(
      `
        INSERT INTO traslado (
          origen_id, destino_id, perfil, distancia_m, duracion_s,
          proveedor, version_red, obsoleto, calculado_en
        )
        SELECT * FROM unnest(
          $1::uuid[], $2::uuid[], $3::text[], $4::int[], $5::int[],
          $6::text[], $7::text[], $8::boolean[], $9::timestamptz[]
        )
        ON CONFLICT (origen_id, destino_id, perfil) DO UPDATE
        SET distancia_m = EXCLUDED.distancia_m,
            duracion_s = EXCLUDED.duracion_s,
            proveedor = EXCLUDED.proveedor,
            version_red = EXCLUDED.version_red,
            obsoleto = false,
            calculado_en = EXCLUDED.calculado_en
        WHERE traslado.obsoleto
           OR traslado.version_red IS DISTINCT FROM EXCLUDED.version_red
        RETURNING (xmax = 0) AS insertado
      `,
      [
        filas.map((fila) => fila.origenId),
        filas.map((fila) => fila.destinoId),
        filas.map((fila) => fila.perfil),
        filas.map((fila) => fila.distanciaM),
        filas.map((fila) => fila.duracionS),
        filas.map(() => 'valhalla'),
        filas.map(() => versionRed),
        filas.map(() => false),
        filas.map(() => calculadoEn),
      ],
    );

    const insertados = resultado.filter((fila) => fila.insertado).length;
    return {
      insertados,
      actualizados: resultado.length - insertados,
    };
  }

  /**
   * Pares consecutivos usados por rutas e itinerarios que ya tienen traslado
   * vigente y todavía no tienen trazo. El worker de polylines nunca recorre
   * los ~269 100 pares: solo estos.
   */
  async listarParesSinTrazo(
    perfil: PerfilTraslado,
    limite: number,
  ): Promise<FilaTrazo[]> {
    const filas = await this.dataSource.query<
      Array<{ origen_id: string; destino_id: string }>
    >(
      `
        ${CTE_PARES_USADOS}
        SELECT u.origen_id, u.destino_id
        FROM usados u
        JOIN traslado t
          ON t.origen_id = u.origen_id
         AND t.destino_id = u.destino_id
         AND t.perfil = $1
         AND NOT t.obsoleto
        WHERE t.polyline IS NULL
        ORDER BY u.origen_id, u.destino_id
        LIMIT $2
      `,
      [perfil, limite],
    );
    return filas.map((fila) => ({
      origenId: fila.origen_id,
      destinoId: fila.destino_id,
    }));
  }

  /** Trazos pendientes de los pares usados (para reportar cobertura). */
  async contarParesSinTrazo(perfil: PerfilTraslado): Promise<number> {
    const filas = await this.dataSource.query<Array<{ total: number }>>(
      `
        ${CTE_PARES_USADOS}
        SELECT count(*)::int AS total
        FROM usados u
        JOIN traslado t
          ON t.origen_id = u.origen_id
         AND t.destino_id = u.destino_id
         AND t.perfil = $1
         AND NOT t.obsoleto
        WHERE t.polyline IS NULL
      `,
      [perfil],
    );
    return filas[0]?.total ?? 0;
  }

  /**
   * Guarda el trazo de un par. No toca distancia ni duración: la matriz es la
   * fuente de esos números.
   */
  async guardarTrazo(datos: {
    origenId: string;
    destinoId: string;
    perfil: PerfilTraslado;
    polyline: string;
    wkt: string;
  }): Promise<boolean> {
    const [filas] = await this.dataSource.query<
      [Array<{ origen_id: string }>, number]
    >(
      `
        UPDATE traslado
        SET polyline = $4,
            ruta = ST_GeomFromText($5, 4326)
        WHERE origen_id = $1::uuid
          AND destino_id = $2::uuid
          AND perfil = $3
        RETURNING origen_id
      `,
      [
        datos.origenId,
        datos.destinoId,
        datos.perfil,
        datos.polyline,
        datos.wkt,
      ],
    );
    return filas.length > 0;
  }

  /** Lectura puntual para el generador (B3): fila vigente o `null`. */
  async obtener(
    origenId: string,
    destinoId: string,
    perfil: PerfilTraslado,
  ): Promise<FilaMatriz | null> {
    const filas = await this.dataSource.query<
      Array<{
        origen_id: string;
        destino_id: string;
        perfil: PerfilTraslado;
        distancia_m: number;
        duracion_s: number;
      }>
    >(
      `
        SELECT origen_id, destino_id, perfil, distancia_m, duracion_s
        FROM traslado
        WHERE origen_id = $1::uuid
          AND destino_id = $2::uuid
          AND perfil = $3
          AND NOT obsoleto
          AND distancia_m IS NOT NULL
          AND duracion_s IS NOT NULL
      `,
      [origenId, destinoId, perfil],
    );
    const fila = filas[0];
    if (!fila) {
      return null;
    }
    return {
      origenId: fila.origen_id,
      destinoId: fila.destino_id,
      perfil: fila.perfil,
      distanciaM: Number(fila.distancia_m),
      duracionS: Number(fila.duracion_s),
    };
  }

  /**
   * Configuración editable del generador. Devuelve solo las claves numéricas
   * vigentes; el llamador decide el respaldo de cada una.
   */
  async obtenerConfiguracion(): Promise<Record<string, number>> {
    const filas = await this.dataSource.query<
      Array<{ clave: string; valor: string }>
    >('SELECT clave, valor FROM config_generador');
    return Object.fromEntries(
      filas.map((fila) => [fila.clave, Number(fila.valor)]),
    );
  }

  /**
   * Matriz vigente entre los candidatos de una generación, en UNA consulta
   * indexada por `(perfil, origen, destino)`. El generador nunca consulta par
   * por par ni llama a Valhalla.
   */
  async listarMatriz(
    ids: readonly string[],
    perfil: PerfilTraslado,
  ): Promise<FilaTramo[]> {
    if (ids.length === 0) {
      return [];
    }
    const filas = await this.dataSource.query<
      Array<{
        origen_id: string;
        destino_id: string;
        perfil: PerfilTraslado;
        distancia_m: number;
        duracion_s: number;
        polyline: string | null;
      }>
    >(
      `
        SELECT
          origen_id, destino_id, perfil, distancia_m, duracion_s, polyline
        FROM traslado
        WHERE perfil = $1
          AND origen_id = ANY($2::uuid[])
          AND destino_id = ANY($2::uuid[])
          AND NOT obsoleto
          AND distancia_m IS NOT NULL
          AND duracion_s IS NOT NULL
      `,
      [perfil, ids],
    );
    return filas.map(aFilaTramo);
  }

  /**
   * Trazos de pares concretos (paradas consecutivas de una ruta). El perfil
   * por defecto es `auto` (comportamiento previo de los itinerarios).
   */
  async listarTramosDePares(
    pares: readonly { origenId: string; destinoId: string }[],
    perfil: PerfilTraslado,
  ): Promise<FilaTramo[]> {
    if (pares.length === 0) {
      return [];
    }
    const filas = await this.dataSource.query<
      Array<{
        origen_id: string;
        destino_id: string;
        perfil: PerfilTraslado;
        distancia_m: number;
        duracion_s: number;
        polyline: string | null;
      }>
    >(
      `
        SELECT
          t.origen_id, t.destino_id, t.perfil, t.distancia_m, t.duracion_s,
          t.polyline
        FROM unnest($1::uuid[], $2::uuid[]) AS p(origen_id, destino_id)
        JOIN traslado t
          ON t.origen_id = p.origen_id
         AND t.destino_id = p.destino_id
         AND t.perfil = $3
         AND NOT t.obsoleto
      `,
      [
        pares.map((par) => par.origenId),
        pares.map((par) => par.destinoId),
        perfil,
      ],
    );
    return filas.map(aFilaTramo);
  }
}

function aFilaTramo(fila: {
  origen_id: string;
  destino_id: string;
  perfil: PerfilTraslado;
  distancia_m: number;
  duracion_s: number;
  polyline: string | null;
}): FilaTramo {
  return {
    origenId: fila.origen_id,
    destinoId: fila.destino_id,
    perfil: fila.perfil,
    distanciaM: Number(fila.distancia_m),
    duracionS: Number(fila.duracion_s),
    polyline: fila.polyline,
  };
}
