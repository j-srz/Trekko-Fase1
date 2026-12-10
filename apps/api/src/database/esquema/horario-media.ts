import type { Horario } from '@trekko/contracts';

/**
 * Utilidades de escritura de horario y media (OLA-4-B3).
 *
 * Con la retirada de `poi.horario` y `poi.fotos`, toda escritura debe ir a
 * `poi_horario`, `poi_horario_excepcion` y `media`. El ejecutor es estructural
 * (`query`) para servir tanto a `DataSource` como al gestor de una transacción.
 */
export interface EjecutorSql {
  query<T = unknown>(sql: string, parametros?: unknown[]): Promise<T>;
}

const DIAS: readonly (['lun' | 'mar' | 'mie' | 'jue' | 'vie' | 'sab' | 'dom', number])[] = [
  ['lun', 1],
  ['mar', 2],
  ['mie', 3],
  ['jue', 4],
  ['vie', 5],
  ['sab', 6],
  ['dom', 7],
];

/** Reemplaza el horario normalizado de un lugar. `{}` = sin datos. */
export async function reemplazarHorario(
  ejecutor: EjecutorSql,
  poiId: string,
  horario: Horario | null | undefined,
): Promise<void> {
  await ejecutor.query('DELETE FROM poi_horario WHERE poi_id = $1::uuid', [poiId]);
  await ejecutor.query(
    'DELETE FROM poi_horario_excepcion WHERE poi_id = $1::uuid',
    [poiId],
  );

  if (!horario || typeof horario !== 'object') {
    return;
  }

  for (const [clave, dia] of DIAS) {
    const rangos = horario[clave];
    // Un día ausente significa «sin dato», no «cerrado». Solo se guarda una
    // fila si el día existe en el objeto (aunque sea un arreglo vacío).
    if (!Array.isArray(rangos)) {
      continue;
    }
    if (rangos.length === 0) {
      await ejecutor.query(
        `
          INSERT INTO poi_horario (poi_id, dia_semana, orden, cerrado, abierto_24h)
          VALUES ($1::uuid, $2::smallint, 1, true, false)
        `,
        [poiId, dia],
      );
      continue;
    }

    let orden = 1;
    for (const rango of rangos) {
      const abierto24h = rango[0] === '00:00' && rango[1] === '24:00';
      await ejecutor.query(
        `
          INSERT INTO poi_horario (
            poi_id, dia_semana, orden, cerrado, abierto_24h, abre, cierra
          )
          VALUES (
            $1::uuid, $2::smallint, $3::smallint, false, $4,
            CASE WHEN $4 THEN NULL ELSE $5::time END,
            CASE WHEN $4 THEN NULL ELSE $6::time END
          )
        `,
        [poiId, dia, orden, abierto24h, rango[0], rango[1]],
      );
      orden += 1;
    }
  }

  const excepciones = horario.excepciones;
  if (excepciones && typeof excepciones === 'object') {
    for (const [fecha, rangos] of Object.entries(excepciones)) {
      if (!Array.isArray(rangos) || rangos.length === 0) {
        await ejecutor.query(
          `
            INSERT INTO poi_horario_excepcion (poi_id, fecha, cerrado, abierto_24h)
            VALUES ($1::uuid, $2::date, true, false)
          `,
          [poiId, fecha],
        );
        continue;
      }
      const abierto24h =
        rangos.length === 1 && rangos[0]?.[0] === '00:00' && rangos[0]?.[1] === '24:00';
      if (abierto24h) {
        await ejecutor.query(
          `
            INSERT INTO poi_horario_excepcion (poi_id, fecha, cerrado, abierto_24h)
            VALUES ($1::uuid, $2::date, false, true)
          `,
          [poiId, fecha],
        );
        continue;
      }
      for (const rango of rangos) {
        await ejecutor.query(
          `
            INSERT INTO poi_horario_excepcion (
              poi_id, fecha, cerrado, abierto_24h, abre, cierra
            )
            VALUES ($1::uuid, $2::date, false, false, $3::time, $4::time)
          `,
          [poiId, fecha, rango[0], rango[1]],
        );
      }
    }
  }
}

/**
 * Reemplaza las fotos de un lugar. `poiId` y `fichaId` son el mismo UUID en el
 * modelo final; se borran las filas de `media` de ambos para no duplicar.
 */
export async function reemplazarFotos(
  ejecutor: EjecutorSql,
  poiId: string,
  fichaId: string,
  fotos: readonly string[] | null | undefined,
): Promise<void> {
  await ejecutor.query(
    'DELETE FROM media WHERE poi_id = $1::uuid OR ficha_id = $2::uuid',
    [poiId, fichaId],
  );
  const urls = (fotos ?? []).map((url) => url.trim()).filter((url) => url.length > 0);
  let orden = 0;
  for (const url of urls) {
    await ejecutor.query(
      `
        INSERT INTO media (poi_id, ficha_id, url, orden, es_portada)
        VALUES ($1::uuid, $2::uuid, $3, $4::smallint, $5)
      `,
      [poiId, fichaId, url, orden, orden === 0],
    );
    orden += 1;
  }
}
