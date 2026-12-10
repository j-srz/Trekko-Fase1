import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type {
  AdvertenciaItinerario,
  DesgloseCostos,
  ItinerarioPropuesta,
} from '@trekko/contracts';
import type { GestorTransaccional } from '../../../common/sync/sync-handler.interface';

export interface FilaItinerario {
  id: string;
  titulo: string | null;
  created_at: Date;
  origen_ruta_id: string | null;
  parametros: ItinerarioPropuesta;
  /** Columnas de Ola 3 (pueden faltar en filas anteriores). */
  distancia_total_m: number | null;
  modo_transporte: string | null;
  hora_inicio: string | null;
}

export interface DatosNuevoItinerario {
  usuarioId: string;
  titulo: string | null;
  municipioId: number;
  fechaViaje: string;
  presupuestoMxn: number;
  duracionSolicitadaMin: number;
  intereses: string[];
  propuesta: ItinerarioPropuesta;
  costoTotal: number;
  duracionTotalMin: number;
  desglose: DesgloseCostos;
  advertencias: AdvertenciaItinerario[];
  origenRutaId: string | null;
  opId: string;
  /** Ola 3: columnas normalizadas para consulta y jobs. */
  modoTransporte: string | null;
  horaInicio: string | null;
  distanciaTotalM: number | null;
  numDias: number;
  origen: 'generador' | 'ruta';
  /** `servidor` o `local`, tal como lo reporta la propuesta. */
  generadoPor: string;
}

export interface ResultadoListadoItinerarios {
  filas: FilaItinerario[];
  total: number;
}

export interface FilaItinerarioAdmin {
  id: string;
  titulo: string | null;
  usuario_id: string;
  propietario_nombre: string;
  propietario_correo: string;
  fecha_viaje: string;
  municipio_id: number;
  municipio_nombre: string;
  costo_total: string;
  duracion_total_min: number;
  dias: number;
  created_at: Date;
}

export interface ResultadoListadoItinerariosAdmin {
  filas: FilaItinerarioAdmin[];
  total: number;
}

const COLUMNAS = `
  i.id,
  i.titulo,
  i.created_at,
  i.origen_ruta_id,
  i.parametros,
  i.distancia_total_m,
  i.modo_transporte,
  i.hora_inicio::text AS hora_inicio
`;

/**
 * Acceso a `itinerario` e `itinerario_parada` (DB-04). Único lugar del módulo
 * con SQL de itinerarios guardados.
 */
@Injectable()
export class ItinerarioRepository {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * Alta idempotente a nivel de servicio por `(usuario_id, op_id)`.
   *
   * `manager` permite que la inserción participe en la transacción que abre
   * `SyncService` por operación (BACK-06); sin él, abre la suya como antes.
   */
  async insertar(
    datos: DatosNuevoItinerario,
    managerExterno?: GestorTransaccional,
  ): Promise<FilaItinerario> {
    const ejecutarInsercion = async (manager: GestorTransaccional) => {
      const creados = await manager.query<Array<{ id: string }>>(
        `
          INSERT INTO itinerario (
            usuario_id, titulo, municipio_id, fecha_viaje, presupuesto_mxn,
            duracion_solicitada_min, intereses, parametros, costo_total,
            duracion_total_min, desglose, advertencias, origen_ruta_id, op_id,
            hora_inicio, modo_transporte, origen, distancia_total_m, num_dias,
            generado_por
          )
          VALUES (
            $1::uuid, $2, $3::smallint, $4::date, $5,
            $6, $7::text[], $8::jsonb, $9,
            $10, $11::jsonb, $12::jsonb, $13::uuid, $14::uuid,
            $15::time, $16, $17, $18, $19::smallint,
            $20
          )
          RETURNING id
        `,
        [
          datos.usuarioId,
          datos.titulo,
          datos.municipioId,
          datos.fechaViaje,
          datos.presupuestoMxn,
          datos.duracionSolicitadaMin,
          datos.intereses,
          JSON.stringify(datos.propuesta),
          datos.costoTotal,
          datos.duracionTotalMin,
          JSON.stringify(datos.desglose),
          JSON.stringify(datos.advertencias),
          datos.origenRutaId,
          datos.opId,
          datos.horaInicio,
          datos.modoTransporte,
          datos.origen,
          datos.distanciaTotalM,
          datos.numDias,
          datos.generadoPor,
        ],
      );
      const id = creados[0]?.id;
      if (!id) {
        throw new Error('No se pudo guardar el itinerario.');
      }

      for (const dia of datos.propuesta.dias) {
        for (const parada of dia.paradas) {
          await manager.query(
            `
              INSERT INTO itinerario_parada (
                itinerario_id, dia, orden, poi_id, hora_llegada,
                duracion_visita_min, costo, traslado_km, traslado_min,
                traslado_costo, traslado_m, traslado_polyline, salida
              )
              VALUES (
                $1::uuid, $2::smallint, $3::smallint, $4::uuid, $5::time,
                $6::smallint, $7, $8, $9::smallint, $10,
                $11::integer, $12, ($5::time + make_interval(mins => $6::int))::time
              )
            `,
            [
              id,
              dia.dia,
              parada.orden,
              parada.poiId,
              parada.horaLlegada,
              parada.duracionVisitaMin,
              parada.costoMxn,
              parada.traslado?.km ?? null,
              parada.traslado?.min ?? null,
              parada.traslado?.costoMxn ?? null,
              parada.traslado?.m ??
                (parada.traslado?.km === undefined
                  ? null
                  : Math.round(parada.traslado.km * 1000)),
              parada.traslado?.polyline ?? null,
            ],
          );
        }
      }

      return id;
    };

    const itinerarioId = managerExterno
      ? await ejecutarInsercion(managerExterno)
      : await this.dataSource.transaction((manager) =>
          ejecutarInsercion(manager),
        );

    const fila = await this.buscarPorId(
      itinerarioId,
      datos.usuarioId,
      managerExterno,
    );
    if (!fila) {
      throw new Error('El itinerario recién guardado no se pudo releer.');
    }
    return fila;
  }

  /** Solo el dueño puede leer; los ajenos responden 404 en el servicio. */
  async buscarPorId(
    id: string,
    usuarioId: string,
    manager?: GestorTransaccional,
  ): Promise<FilaItinerario | null> {
    const filas = await this.consultar<FilaItinerario[]>(
      manager,
      `
        SELECT ${COLUMNAS}
        FROM itinerario i
        WHERE i.id = $1::uuid
          AND i.usuario_id = $2::uuid
          AND i.deleted_at IS NULL
      `,
      [id, usuarioId],
    );
    return filas[0] ?? null;
  }

  /** Idempotencia de E-13: mismo `(usuario, opId)` devuelve el mismo recurso. */
  async buscarPorOp(
    usuarioId: string,
    opId: string,
    manager?: GestorTransaccional,
  ): Promise<FilaItinerario | null> {
    const filas = await this.consultar<FilaItinerario[]>(
      manager,
      `
        SELECT ${COLUMNAS}
        FROM itinerario i
        WHERE i.usuario_id = $1::uuid
          AND i.op_id = $2::uuid
        LIMIT 1
      `,
      [usuarioId, opId],
    );
    return filas[0] ?? null;
  }

  async listar(
    usuarioId: string,
    page: number,
    limit: number,
  ): Promise<ResultadoListadoItinerarios> {
    const totales = await this.dataSource.query<Array<{ total: number }>>(
      `
        SELECT count(*)::int AS total
        FROM itinerario i
        WHERE i.usuario_id = $1::uuid AND i.deleted_at IS NULL
      `,
      [usuarioId],
    );

    const filas = await this.dataSource.query<FilaItinerario[]>(
      `
        SELECT ${COLUMNAS}
        FROM itinerario i
        WHERE i.usuario_id = $1::uuid AND i.deleted_at IS NULL
        ORDER BY i.created_at DESC, i.id DESC
        LIMIT $2 OFFSET $3
      `,
      [usuarioId, limit, (page - 1) * limit],
    );

    return { filas, total: totales[0]?.total ?? 0 };
  }

  async listarAdmin(
    page: number,
    limit: number,
  ): Promise<ResultadoListadoItinerariosAdmin> {
    const totales = await this.dataSource.query<Array<{ total: number }>>(
      'SELECT count(*)::int AS total FROM itinerario WHERE deleted_at IS NULL',
    );
    const filas = await this.dataSource.query<FilaItinerarioAdmin[]>(
      `
        SELECT
          i.id, i.titulo, i.usuario_id,
          u.nombre AS propietario_nombre,
          u.correo AS propietario_correo,
          i.fecha_viaje::text AS fecha_viaje,
          i.municipio_id,
          m.nombre AS municipio_nombre,
          i.costo_total,
          i.duracion_total_min,
          jsonb_array_length(i.parametros->'dias')::int AS dias,
          i.created_at
        FROM itinerario i
        JOIN usuario u ON u.id = i.usuario_id
        JOIN municipio m ON m.id = i.municipio_id
        WHERE i.deleted_at IS NULL
        ORDER BY i.created_at DESC, i.id DESC
        LIMIT $1 OFFSET $2
      `,
      [limit, (page - 1) * limit],
    );
    return { filas, total: totales[0]?.total ?? 0 };
  }

  /** Baja lógica idempotente; devuelve `false` si ya estaba borrado. */
  async eliminarLogico(
    id: string,
    usuarioId: string,
    manager?: GestorTransaccional,
  ): Promise<boolean> {
    const [filas] = await this.consultar<[Array<{ id: string }>, number]>(
      manager,
      `
        UPDATE itinerario
        SET deleted_at = COALESCE(deleted_at, now())
        WHERE id = $1::uuid
          AND usuario_id = $2::uuid
          AND deleted_at IS NULL
        RETURNING id
      `,
      [id, usuarioId],
    );
    return filas.length > 0;
  }

  /** Distingue "ajeno/inexistente" (404) de "ya borrado" (204 idempotente). */
  async existePropio(
    id: string,
    usuarioId: string,
    manager?: GestorTransaccional,
  ): Promise<boolean> {
    const filas = await this.consultar<Array<{ existe: boolean }>>(
      manager,
      `
        SELECT EXISTS(
          SELECT 1 FROM itinerario
          WHERE id = $1::uuid AND usuario_id = $2::uuid
        ) AS existe
      `,
      [id, usuarioId],
    );
    return filas[0]?.existe ?? false;
  }

  /** E-19: ¿el usuario ya usó esta ruta alguna vez? (incluye borrados) */
  async existePorRutaDeUsuario(
    usuarioId: string,
    rutaId: string,
  ): Promise<boolean> {
    const filas = await this.dataSource.query<Array<{ existe: boolean }>>(
      `
        SELECT EXISTS(
          SELECT 1 FROM itinerario
          WHERE usuario_id = $1::uuid AND origen_ruta_id = $2::uuid
        ) AS existe
      `,
      [usuarioId, rutaId],
    );
    return filas[0]?.existe ?? false;
  }

  /**
   * Ejecuta el SQL en el gestor recibido (transacción de `POST /sync`) o en
   * el `DataSource` normal (E-13/E-14 por REST).
   */
  private consultar<T>(
    manager: GestorTransaccional | undefined,
    sql: string,
    parametros: unknown[],
  ): Promise<T> {
    return manager
      ? manager.query<T>(sql, parametros)
      : this.dataSource.query<T>(sql, parametros);
  }
}
