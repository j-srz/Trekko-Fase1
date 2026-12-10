import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface FilaCheckIn {
  id: string;
  usuario_id: string;
  ficha_id: string;
  lat: number | null;
  lng: number | null;
  precision_m: number | null;
  distancia_m: number | null;
  metodo: string;
  op_id: string;
  fecha: Date;
  sincronizado: boolean;
  duracion_min: number | null;
}

export interface DatosNuevoCheckIn {
  usuarioId: string;
  fichaId: string;
  opId: string;
  metodo: string;
  lat: number | null;
  lng: number | null;
  precisionM: number | null;
  distanciaM: number | null;
  duracionMin: number | null;
  fecha: string | null;
}

const SELECT_CHECK_IN = `
  SELECT
    id, usuario_id, ficha_id,
    ST_Y(ubicacion) AS lat,
    ST_X(ubicacion) AS lng,
    precision_m, distancia_m, metodo, op_id, fecha, sincronizado, duracion_min
  FROM check_in
`;

/** Acceso a `check_in` (E-31). SQL parametrizado, solo aquí. */
@Injectable()
export class CheckInRepository {
  constructor(private readonly dataSource: DataSource) {}

  async insertarIdempotente(
    datos: DatosNuevoCheckIn,
  ): Promise<{ fila: FilaCheckIn; creado: boolean }> {
    const filas = await this.dataSource.query<FilaCheckIn[]>(
      `
        INSERT INTO check_in (
          usuario_id, ficha_id, ubicacion, precision_m, distancia_m,
          metodo, op_id, fecha, sincronizado, duracion_min
        )
        VALUES (
          $1::uuid, $2::uuid,
          CASE WHEN $3::double precision IS NULL OR $4::double precision IS NULL
               THEN NULL
               ELSE ST_SetSRID(ST_MakePoint($4, $3), 4326) END,
          $5::smallint, $6::integer,
          $7, $8::uuid, COALESCE($9::timestamptz, now()), true, $10::smallint
        )
        ON CONFLICT (op_id) DO NOTHING
        RETURNING
          id, usuario_id, ficha_id,
          ST_Y(ubicacion) AS lat,
          ST_X(ubicacion) AS lng,
          precision_m, distancia_m, metodo, op_id, fecha, sincronizado,
          duracion_min
      `,
      [
        datos.usuarioId,
        datos.fichaId,
        datos.lat,
        datos.lng,
        datos.precisionM,
        datos.distanciaM,
        datos.metodo,
        datos.opId,
        datos.fecha,
        datos.duracionMin,
      ],
    );

    if (filas[0]) {
      return { fila: filas[0], creado: true };
    }

    const existente = await this.buscarPorOpId(datos.opId);
    return { fila: existente as FilaCheckIn, creado: false };
  }

  async buscarPorOpId(opId: string): Promise<FilaCheckIn | null> {
    const filas = await this.dataSource.query<FilaCheckIn[]>(
      `${SELECT_CHECK_IN} WHERE op_id = $1::uuid`,
      [opId],
    );
    return filas[0] ?? null;
  }

  async buscarPorId(id: string): Promise<FilaCheckIn | null> {
    const filas = await this.dataSource.query<FilaCheckIn[]>(
      `${SELECT_CHECK_IN} WHERE id = $1::uuid`,
      [id],
    );
    return filas[0] ?? null;
  }

  /** `true` si el usuario tiene un check-in en la ficha. */
  async existePropio(usuarioId: string, fichaId: string): Promise<boolean> {
    const filas = await this.dataSource.query<Array<{ existe: boolean }>>(
      `
        SELECT EXISTS (
          SELECT 1 FROM check_in
          WHERE usuario_id = $1::uuid AND ficha_id = $2::uuid
        ) AS existe
      `,
      [usuarioId, fichaId],
    );
    return filas[0]?.existe === true;
  }
}
