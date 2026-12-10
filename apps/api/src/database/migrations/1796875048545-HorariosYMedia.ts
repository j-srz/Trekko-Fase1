import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * OLA-1-B2 — Horarios normalizados y media.
 *
 * Conserva `poi.horario` y `poi.fotos` durante esta ola: la migración copia el
 * JSON a tablas consultables y el `down` solo elimina las tablas nuevas.
 * Días ISO 1–7 (1 = lunes). Un día con `[]` se guarda como `cerrado`; el rango
 * único `[["00:00","24:00"]]` se guarda como `abierto_24h`.
 */
export class HorariosYMedia1796875048545 implements MigrationInterface {
  name = 'HorariosYMedia1796875048545';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE poi_horario (
        poi_id uuid NOT NULL REFERENCES poi(id) ON DELETE CASCADE,
        dia_semana smallint NOT NULL,
        orden smallint NOT NULL,
        cerrado boolean NOT NULL DEFAULT false,
        abierto_24h boolean NOT NULL DEFAULT false,
        abre time,
        cierra time,
        PRIMARY KEY (poi_id, dia_semana, orden),
        CONSTRAINT ck_poi_horario_dia CHECK (dia_semana BETWEEN 1 AND 7),
        CONSTRAINT ck_poi_horario_orden CHECK (orden >= 1),
        CONSTRAINT ck_poi_horario_estado CHECK (
          (cerrado AND NOT abierto_24h AND abre IS NULL AND cierra IS NULL)
          OR (NOT cerrado AND abierto_24h AND abre IS NULL AND cierra IS NULL)
          OR (NOT cerrado AND NOT abierto_24h AND abre IS NOT NULL AND cierra IS NOT NULL)
        )
      );

      CREATE TABLE poi_horario_excepcion (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        poi_id uuid NOT NULL REFERENCES poi(id) ON DELETE CASCADE,
        fecha date NOT NULL,
        cerrado boolean NOT NULL DEFAULT false,
        abierto_24h boolean NOT NULL DEFAULT false,
        abre time,
        cierra time,
        motivo text,
        CONSTRAINT uq_poi_horario_excepcion UNIQUE (poi_id, fecha),
        CONSTRAINT ck_poi_horario_excepcion_estado CHECK (
          (cerrado AND NOT abierto_24h AND abre IS NULL AND cierra IS NULL)
          OR (NOT cerrado AND abierto_24h AND abre IS NULL AND cierra IS NULL)
          OR (NOT cerrado AND NOT abierto_24h AND abre IS NOT NULL AND cierra IS NOT NULL)
        )
      );
      CREATE INDEX idx_poi_horario_excepcion_poi ON poi_horario_excepcion (poi_id);

      CREATE TABLE media (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        poi_id uuid REFERENCES poi(id) ON DELETE CASCADE,
        ficha_id uuid,
        url text NOT NULL,
        miniatura_url text,
        alt text,
        credito text,
        orden smallint NOT NULL DEFAULT 0,
        es_portada boolean NOT NULL DEFAULT false,
        creado_en timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT ck_media_origen CHECK (poi_id IS NOT NULL OR ficha_id IS NOT NULL)
      );
      CREATE INDEX idx_media_poi ON media (poi_id, orden);
      CREATE INDEX idx_media_ficha ON media (ficha_id, orden);

      -- Días cerrados: [] explícito.
      INSERT INTO poi_horario (poi_id, dia_semana, orden, cerrado, abierto_24h)
      SELECT p.id, d.dia, 1, true, false
      FROM poi p
      CROSS JOIN (VALUES
        ('lun', 1), ('mar', 2), ('mie', 3), ('jue', 4),
        ('vie', 5), ('sab', 6), ('dom', 7)
      ) AS d(clave, dia)
      WHERE jsonb_typeof(p.horario -> d.clave) = 'array'
        AND jsonb_array_length(p.horario -> d.clave) = 0;

      -- Días abiertos 24 h.
      INSERT INTO poi_horario (poi_id, dia_semana, orden, cerrado, abierto_24h)
      SELECT p.id, d.dia, 1, false, true
      FROM poi p
      CROSS JOIN (VALUES
        ('lun', 1), ('mar', 2), ('mie', 3), ('jue', 4),
        ('vie', 5), ('sab', 6), ('dom', 7)
      ) AS d(clave, dia)
      WHERE (p.horario -> d.clave) = '[["00:00","24:00"]]'::jsonb;

      -- Días con uno o varios rangos.
      INSERT INTO poi_horario (
        poi_id, dia_semana, orden, cerrado, abierto_24h, abre, cierra
      )
      SELECT
        p.id,
        d.dia,
        r.orden::smallint,
        false,
        false,
        (r.rango ->> 0)::time,
        (r.rango ->> 1)::time
      FROM poi p
      CROSS JOIN (VALUES
        ('lun', 1), ('mar', 2), ('mie', 3), ('jue', 4),
        ('vie', 5), ('sab', 6), ('dom', 7)
      ) AS d(clave, dia)
      CROSS JOIN LATERAL jsonb_array_elements(p.horario -> d.clave)
        WITH ORDINALITY AS r(rango, orden)
      WHERE jsonb_typeof(p.horario -> d.clave) = 'array'
        AND jsonb_array_length(p.horario -> d.clave) > 0
        AND (p.horario -> d.clave) <> '[["00:00","24:00"]]'::jsonb;

      -- Excepciones por fecha (misma semántica que el JSON).
      INSERT INTO poi_horario_excepcion (
        poi_id, fecha, cerrado, abierto_24h, abre, cierra
      )
      SELECT
        p.id,
        (e.clave)::date,
        true,
        false,
        NULL,
        NULL
      FROM poi p
      CROSS JOIN LATERAL jsonb_each(p.horario -> 'excepciones') AS e(clave, valor)
      WHERE jsonb_typeof(p.horario -> 'excepciones') = 'object'
        AND jsonb_typeof(e.valor) = 'array'
        AND jsonb_array_length(e.valor) = 0;

      INSERT INTO poi_horario_excepcion (
        poi_id, fecha, cerrado, abierto_24h, abre, cierra
      )
      SELECT
        p.id,
        (e.clave)::date,
        false,
        true,
        NULL,
        NULL
      FROM poi p
      CROSS JOIN LATERAL jsonb_each(p.horario -> 'excepciones') AS e(clave, valor)
      WHERE jsonb_typeof(p.horario -> 'excepciones') = 'object'
        AND e.valor = '[["00:00","24:00"]]'::jsonb;

      INSERT INTO poi_horario_excepcion (
        poi_id, fecha, cerrado, abierto_24h, abre, cierra
      )
      SELECT
        p.id,
        (e.clave)::date,
        false,
        false,
        (r.rango ->> 0)::time,
        (r.rango ->> 1)::time
      FROM poi p
      CROSS JOIN LATERAL jsonb_each(p.horario -> 'excepciones') AS e(clave, valor)
      CROSS JOIN LATERAL jsonb_array_elements(e.valor) AS r(rango)
      WHERE jsonb_typeof(p.horario -> 'excepciones') = 'object'
        AND jsonb_typeof(e.valor) = 'array'
        AND jsonb_array_length(e.valor) > 0
        AND e.valor <> '[["00:00","24:00"]]'::jsonb;

      -- Una fila de media por foto; la primera es portada.
      INSERT INTO media (poi_id, url, orden, es_portada)
      SELECT
        p.id,
        f.url,
        (f.orden - 1)::smallint,
        f.orden = 1
      FROM poi p
      CROSS JOIN LATERAL unnest(p.fotos) WITH ORDINALITY AS f(url, orden)
      WHERE btrim(f.url) <> '';
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // `poi.horario` y `poi.fotos` se conservan intactos.
    await queryRunner.query(`
      DROP TABLE media;
      DROP TABLE poi_horario_excepcion;
      DROP TABLE poi_horario;
    `);
  }
}
