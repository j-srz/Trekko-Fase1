import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * OLA-3-B3 — columnas de ruteo en itinerarios.
 *
 * Aditivo: no toca `poi`, `ficha` ni `ruta_poi`, no renombra nada y no borra
 * datos. `traslado_km` se conserva (la retirada es de Ola 4); `traslado_m` se
 * agrega como unidad canónica y se rellena desde la columna existente.
 *
 * - `itinerario.destino_id` referencia `destino(id)` y se infiere por el
 *   municipio del itinerario; si no se puede, queda NULL.
 * - `modo_transporte` acepta los perfiles de Ola 3 y `publico` (legacy, sin
 *   matriz). En filas previas se mapea desde `parametros->>'medioTransporte'`
 *   (`a_pie` → `caminando`); sin dato queda NULL.
 * - `distancia_total_m` sale de `parametros->>'distanciaTotalM'` o de la suma
 *   de `traslado_km` de las paradas.
 * - `num_dias` = máximo `dia` de las paradas.
 * - `hora_inicio` solo se rellena si `parametros->>'horaInicio'` tiene forma
 *   `HH:mm` (nunca se inventa).
 * - `origen` distingue `generador`/`ruta`; `generado_por` conserva
 *   `servidor`/`local` de la propuesta.
 * - `itinerario_parada.traslado_m` rellena desde `traslado_km`; `salida` =
 *   llegada + duración de la visita; `traslado_polyline`/`nota` quedan NULL
 *   (los llena el guardado nuevo).
 *
 * Decisiones OLA3B3-03…05 en `docs/DECISIONES.md`.
 */
export class ItinerariosRuteo1796890000000 implements MigrationInterface {
  name = 'ItinerariosRuteo1796890000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE itinerario
        ADD COLUMN destino_id smallint
          REFERENCES destino(id) ON DELETE RESTRICT,
        ADD COLUMN personas smallint
          CHECK (personas IS NULL OR personas > 0),
        ADD COLUMN hora_inicio time,
        ADD COLUMN modo_transporte text
          CHECK (
            modo_transporte IS NULL
            OR modo_transporte IN ('auto','caminando','bicicleta','publico')
          ),
        ADD COLUMN origen text,
        ADD COLUMN distancia_total_m integer
          CHECK (distancia_total_m IS NULL OR distancia_total_m >= 0),
        ADD COLUMN num_dias smallint
          CHECK (num_dias IS NULL OR num_dias > 0),
        ADD COLUMN generado_por text;

      ALTER TABLE itinerario_parada
        ADD COLUMN traslado_m integer
          CHECK (traslado_m IS NULL OR traslado_m >= 0),
        ADD COLUMN traslado_polyline text,
        ADD COLUMN salida time,
        ADD COLUMN nota text;

      -- =====================================================================
      -- Backfill (solo lo inferible; el resto queda NULL)
      -- =====================================================================
      UPDATE itinerario i
      SET destino_id = (
        SELECT min(d.id)
        FROM destino d
        WHERE d.municipio_id = i.municipio_id
      )
      WHERE i.destino_id IS NULL;

      UPDATE itinerario i
      SET modo_transporte = CASE
        WHEN i.parametros->>'modoTransporte' IN
          ('auto','caminando','bicicleta') THEN i.parametros->>'modoTransporte'
        WHEN i.parametros->>'medioTransporte' = 'auto' THEN 'auto'
        WHEN i.parametros->>'medioTransporte' = 'a_pie' THEN 'caminando'
        WHEN i.parametros->>'medioTransporte' = 'publico' THEN 'publico'
        ELSE NULL
      END
      WHERE i.modo_transporte IS NULL;

      UPDATE itinerario i
      SET hora_inicio = (i.parametros->>'horaInicio')::time
      WHERE i.hora_inicio IS NULL
        AND i.parametros->>'horaInicio'
          ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$';

      UPDATE itinerario i
      SET distancia_total_m = COALESCE(
        CASE
          WHEN i.parametros->>'distanciaTotalM'
            ~ '^[0-9]+([.][0-9]+)?$'
          THEN round((i.parametros->>'distanciaTotalM')::numeric)::integer
          ELSE NULL
        END,
        (
          SELECT round(sum(ip.traslado_km) * 1000)::integer
          FROM itinerario_parada ip
          WHERE ip.itinerario_id = i.id
            AND ip.traslado_km IS NOT NULL
        )
      )
      WHERE i.distancia_total_m IS NULL;

      UPDATE itinerario i
      SET num_dias = (
        SELECT max(ip.dia)::smallint
        FROM itinerario_parada ip
        WHERE ip.itinerario_id = i.id
      )
      WHERE i.num_dias IS NULL;

      UPDATE itinerario i
      SET origen = CASE
            WHEN i.origen_ruta_id IS NULL THEN 'generador'
            ELSE 'ruta'
          END,
          generado_por = COALESCE(i.parametros->>'origen', 'servidor')
      WHERE i.origen IS NULL;

      UPDATE itinerario_parada ip
      SET traslado_m = round(ip.traslado_km * 1000)::integer
      WHERE ip.traslado_m IS NULL
        AND ip.traslado_km IS NOT NULL;

      UPDATE itinerario_parada ip
      SET salida = (
        ip.hora_llegada + make_interval(mins => ip.duracion_visita_min)
      )::time
      WHERE ip.salida IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE itinerario_parada
        DROP COLUMN IF EXISTS nota,
        DROP COLUMN IF EXISTS salida,
        DROP COLUMN IF EXISTS traslado_polyline,
        DROP COLUMN IF EXISTS traslado_m;

      ALTER TABLE itinerario
        DROP COLUMN IF EXISTS generado_por,
        DROP COLUMN IF EXISTS num_dias,
        DROP COLUMN IF EXISTS distancia_total_m,
        DROP COLUMN IF EXISTS origen,
        DROP COLUMN IF EXISTS modo_transporte,
        DROP COLUMN IF EXISTS hora_inicio,
        DROP COLUMN IF EXISTS personas,
        DROP COLUMN IF EXISTS destino_id;
    `);
  }
}
