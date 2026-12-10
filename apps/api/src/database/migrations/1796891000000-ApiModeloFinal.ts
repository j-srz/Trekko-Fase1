import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * OLA-4-B1 — lecturas del modelo final sin columnas legadas.
 *
 * Aditivo: no retira todavía `poi.horario`, `poi.fotos`, `poi.contacto`,
 * `v_poi_api` ni `itinerario_parada.traslado_km` (eso es OLA-4-B3). Lo que
 * hace esta migración es:
 *
 * 1. Crear una función de lectura por lugar que reconstruye el `Horario` del
 *    contrato desde `poi_horario` / `poi_horario_excepcion`.
 * 2. Crear funciones de lectura de fotos (media) por lugar y portada.
 * 3. Mantener las tablas normalizadas al día cuando una escritura de
 *    transición toca `poi.horario` o `poi.fotos` (seeds, importador y pruebas
 *    existentes). En B3, al retirar las columnas, también se retiran estos
 *    triggers y las escrituras pasan a las tablas normalizadas.
 * 4. Completar el contacto de `ficha` desde `poi.contacto` cuando las columnas
 *    `telefono`/`whatsapp`/`sitio_web` están vacías, para no perder el respaldo
 *    que usaba la API mientras `poi` siga siendo la fuente de escritura.
 *
 * El `down` elimina solo lo creado aquí; los datos de `poi` y `media` quedan
 * intactos.
 */
export class ApiModeloFinal1796891000000 implements MigrationInterface {
  name = 'ApiModeloFinal1796891000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      -- =====================================================================
      -- Lectura del horario semanal y las excepciones como JSON del contrato
      -- =====================================================================
      CREATE OR REPLACE FUNCTION horario_de_lugar(p_poi_id uuid)
      RETURNS jsonb AS $$
      DECLARE
        v_horario jsonb;
        v_excepciones jsonb;
        v_tiene boolean;
      BEGIN
        SELECT
          EXISTS (SELECT 1 FROM poi_horario WHERE poi_id = p_poi_id)
          OR EXISTS (
            SELECT 1 FROM poi_horario_excepcion WHERE poi_id = p_poi_id
          )
        INTO v_tiene;

        -- Sin filas = horario desconocido ({}), no "cerrado todos los dias".
        IF NOT v_tiene THEN
          RETURN '{}'::jsonb;
        END IF;

        SELECT COALESCE(jsonb_object_agg(d.clave, d.rangos), '{}'::jsonb)
        INTO v_horario
        FROM (
          SELECT
            dc.clave,
            COALESCE(
              jsonb_agg(
                CASE
                  WHEN h.abierto_24h THEN '["00:00","24:00"]'::jsonb
                  ELSE jsonb_build_array(
                    to_char(h.abre, 'HH24:MI'),
                    to_char(h.cierra, 'HH24:MI')
                  )
                END
                ORDER BY h.orden
              ) FILTER (WHERE h.poi_id IS NOT NULL AND NOT h.cerrado),
              '[]'::jsonb
            ) AS rangos
          FROM (
            VALUES
              ('lun', 1), ('mar', 2), ('mie', 3), ('jue', 4),
              ('vie', 5), ('sab', 6), ('dom', 7)
          ) AS dc(clave, dia)
          LEFT JOIN poi_horario h
            ON h.poi_id = p_poi_id AND h.dia_semana = dc.dia
          GROUP BY dc.clave, dc.dia
        ) d;

        SELECT jsonb_object_agg(
          to_char(x.fecha, 'YYYY-MM-DD'),
          CASE
            WHEN x.cerrado THEN '[]'::jsonb
            WHEN x.abierto_24h THEN '[["00:00","24:00"]]'::jsonb
            ELSE jsonb_build_array(
              jsonb_build_array(
                to_char(x.abre, 'HH24:MI'),
                to_char(x.cierra, 'HH24:MI')
              )
            )
          END
        )
        INTO v_excepciones
        FROM poi_horario_excepcion x
        WHERE x.poi_id = p_poi_id;

        IF v_excepciones IS NOT NULL THEN
          v_horario := v_horario || jsonb_build_object('excepciones', v_excepciones);
        END IF;

        RETURN v_horario;
      END;
      $$ LANGUAGE plpgsql STABLE;

      -- =====================================================================
      -- Lectura de fotos desde media (con o sin ficha_id)
      -- =====================================================================
      CREATE OR REPLACE FUNCTION fotos_de_lugar(p_poi_id uuid)
      RETURNS text[] AS $$
        SELECT COALESCE(
          array_agg(m.url ORDER BY m.es_portada DESC, m.orden ASC, m.url),
          '{}'::text[]
        )
        FROM (
          SELECT DISTINCT ON (url) url, es_portada, orden
          FROM media
          WHERE poi_id = p_poi_id
             OR ficha_id = (SELECT ficha_id FROM poi WHERE id = p_poi_id)
          ORDER BY url, es_portada DESC, orden ASC
        ) m;
      $$ LANGUAGE sql STABLE;

      CREATE OR REPLACE FUNCTION imagen_de_lugar(p_poi_id uuid)
      RETURNS text AS $$
        SELECT (fotos_de_lugar(p_poi_id))[1];
      $$ LANGUAGE sql STABLE;

      -- =====================================================================
      -- Sincronización de transición poi.horario/poi.fotos -> normalizadas
      -- =====================================================================
      CREATE OR REPLACE FUNCTION sincronizar_horario_media_lugar()
      RETURNS trigger AS $$
      BEGIN
        IF TG_OP = 'INSERT' OR NEW.horario IS DISTINCT FROM OLD.horario THEN
          DELETE FROM poi_horario WHERE poi_id = NEW.id;
          DELETE FROM poi_horario_excepcion WHERE poi_id = NEW.id;

          INSERT INTO poi_horario (poi_id, dia_semana, orden, cerrado, abierto_24h)
          SELECT NEW.id, d.dia, 1, true, false
          FROM (VALUES
            ('lun', 1), ('mar', 2), ('mie', 3), ('jue', 4),
            ('vie', 5), ('sab', 6), ('dom', 7)
          ) AS d(clave, dia)
          WHERE jsonb_typeof(NEW.horario -> d.clave) = 'array'
            AND jsonb_array_length(NEW.horario -> d.clave) = 0;

          INSERT INTO poi_horario (poi_id, dia_semana, orden, cerrado, abierto_24h)
          SELECT NEW.id, d.dia, 1, false, true
          FROM (VALUES
            ('lun', 1), ('mar', 2), ('mie', 3), ('jue', 4),
            ('vie', 5), ('sab', 6), ('dom', 7)
          ) AS d(clave, dia)
          WHERE (NEW.horario -> d.clave) = '[["00:00","24:00"]]'::jsonb;

          INSERT INTO poi_horario (
            poi_id, dia_semana, orden, cerrado, abierto_24h, abre, cierra
          )
          SELECT
            NEW.id,
            d.dia,
            r.orden::smallint,
            false,
            false,
            (r.rango ->> 0)::time,
            (r.rango ->> 1)::time
          FROM (VALUES
            ('lun', 1), ('mar', 2), ('mie', 3), ('jue', 4),
            ('vie', 5), ('sab', 6), ('dom', 7)
          ) AS d(clave, dia)
          CROSS JOIN LATERAL jsonb_array_elements(NEW.horario -> d.clave)
            WITH ORDINALITY AS r(rango, orden)
          WHERE jsonb_typeof(NEW.horario -> d.clave) = 'array'
            AND jsonb_array_length(NEW.horario -> d.clave) > 0
            AND (NEW.horario -> d.clave) <> '[["00:00","24:00"]]'::jsonb;

          INSERT INTO poi_horario_excepcion (
            poi_id, fecha, cerrado, abierto_24h, abre, cierra
          )
          SELECT NEW.id, (e.clave)::date, true, false, NULL, NULL
          FROM jsonb_each(NEW.horario -> 'excepciones') AS e(clave, valor)
          WHERE jsonb_typeof(NEW.horario -> 'excepciones') = 'object'
            AND jsonb_typeof(e.valor) = 'array'
            AND jsonb_array_length(e.valor) = 0;

          INSERT INTO poi_horario_excepcion (
            poi_id, fecha, cerrado, abierto_24h, abre, cierra
          )
          SELECT NEW.id, (e.clave)::date, false, true, NULL, NULL
          FROM jsonb_each(NEW.horario -> 'excepciones') AS e(clave, valor)
          WHERE jsonb_typeof(NEW.horario -> 'excepciones') = 'object'
            AND e.valor = '[["00:00","24:00"]]'::jsonb;

          INSERT INTO poi_horario_excepcion (
            poi_id, fecha, cerrado, abierto_24h, abre, cierra
          )
          SELECT
            NEW.id,
            (e.clave)::date,
            false,
            false,
            (r.rango ->> 0)::time,
            (r.rango ->> 1)::time
          FROM jsonb_each(NEW.horario -> 'excepciones') AS e(clave, valor)
          CROSS JOIN LATERAL jsonb_array_elements(e.valor) AS r(rango)
          WHERE jsonb_typeof(NEW.horario -> 'excepciones') = 'object'
            AND jsonb_typeof(e.valor) = 'array'
            AND jsonb_array_length(e.valor) > 0
            AND e.valor <> '[["00:00","24:00"]]'::jsonb;
        END IF;

        IF TG_OP = 'INSERT' OR NEW.fotos IS DISTINCT FROM OLD.fotos THEN
          INSERT INTO media (poi_id, ficha_id, url, orden, es_portada)
          SELECT
            NEW.id,
            NEW.ficha_id,
            f.url,
            (f.orden - 1)::smallint,
            f.orden = 1
          FROM unnest(NEW.fotos) WITH ORDINALITY AS f(url, orden)
          WHERE btrim(f.url) <> ''
            AND NOT EXISTS (
              SELECT 1
              FROM media m
              WHERE m.url = f.url
                AND (m.poi_id = NEW.id OR m.ficha_id = NEW.ficha_id)
            );
        END IF;

        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      CREATE TRIGGER trg_poi_horario_media_upsert
      AFTER INSERT OR UPDATE OF horario, fotos ON poi
      FOR EACH ROW EXECUTE FUNCTION sincronizar_horario_media_lugar();

      -- =====================================================================
      -- Contacto de ficha con respaldo desde poi.contacto (transición)
      -- =====================================================================
      CREATE OR REPLACE FUNCTION sincronizar_ficha_desde_lugar()
      RETURNS trigger AS $$
      BEGIN
        IF TG_OP = 'DELETE' THEN
          DELETE FROM ficha WHERE id = OLD.id;
          RETURN OLD;
        END IF;

        NEW.ficha_id := NEW.id;

        INSERT INTO ficha (
          id, tipo, nombre, descripcion, categoria_id, destino_id,
          es_gratis, precio_min, precio_max, duracion_visita_min,
          telefono, whatsapp, sitio_web, instagram,
          calificacion, calificacion_ponderada, num_resenas,
          estado, es_ejemplo, eliminado_en, creado_en, actualizado_en
        )
        VALUES (
          NEW.id,
          'lugar',
          NEW.nombre,
          NEW.descripcion,
          NEW.categoria_id,
          NEW.destino_id,
          false,
          CASE WHEN NEW.costo_promedio >= 0 THEN NEW.costo_promedio END,
          CASE WHEN NEW.costo_promedio >= 0 THEN NEW.costo_promedio END,
          CASE WHEN NEW.duracion_visita_min > 0 THEN NEW.duracion_visita_min END,
          COALESCE(
            NULLIF(btrim(NEW.telefono), ''),
            NULLIF(btrim(NEW.contacto ->> 'telefono'), '')
          ),
          COALESCE(
            NULLIF(btrim(NEW.whatsapp), ''),
            NULLIF(btrim(NEW.contacto ->> 'whatsapp'), '')
          ),
          COALESCE(
            NULLIF(btrim(NEW.sitio_web), ''),
            NULLIF(btrim(NEW.contacto ->> 'sitioWeb'), ''),
            NULLIF(btrim(NEW.contacto ->> 'sitio_web'), '')
          ),
          NULLIF(btrim(NEW.contacto ->> 'instagram'), ''),
          NEW.calificacion_promedio,
          NEW.puntuacion_visible,
          CASE WHEN NEW.num_resenas >= 0 THEN NEW.num_resenas ELSE 0 END,
          CASE WHEN NEW.activo THEN 'publicado' ELSE 'oculto' END,
          NEW.es_ejemplo,
          CASE WHEN NEW.activo THEN NULL ELSE NEW.updated_at END,
          NEW.created_at,
          NEW.updated_at
        )
        ON CONFLICT (id) DO UPDATE SET
          nombre = EXCLUDED.nombre,
          descripcion = EXCLUDED.descripcion,
          categoria_id = EXCLUDED.categoria_id,
          destino_id = EXCLUDED.destino_id,
          precio_min = EXCLUDED.precio_min,
          precio_max = EXCLUDED.precio_max,
          duracion_visita_min = EXCLUDED.duracion_visita_min,
          telefono = EXCLUDED.telefono,
          whatsapp = EXCLUDED.whatsapp,
          sitio_web = EXCLUDED.sitio_web,
          instagram = COALESCE(EXCLUDED.instagram, ficha.instagram),
          calificacion = EXCLUDED.calificacion,
          calificacion_ponderada = EXCLUDED.calificacion_ponderada,
          num_resenas = EXCLUDED.num_resenas,
          estado = CASE WHEN NEW.activo THEN 'publicado' ELSE 'oculto' END,
          es_ejemplo = EXCLUDED.es_ejemplo,
          eliminado_en = CASE
            WHEN NEW.activo THEN NULL
            ELSE COALESCE(ficha.eliminado_en, NEW.updated_at)
          END,
          actualizado_en = now();

        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Se restaura la versión anterior de la función de sincronización de ficha
    // (sin el respaldo de poi.contacto) y se eliminan las funciones/trigger
    // nuevas. Ninguna tabla ni dato de negocio se toca.
    await queryRunner.query(`
      DROP TRIGGER IF EXISTS trg_poi_horario_media_upsert ON poi;
      DROP FUNCTION IF EXISTS sincronizar_horario_media_lugar();

      CREATE OR REPLACE FUNCTION sincronizar_ficha_desde_lugar()
      RETURNS trigger AS $$
      BEGIN
        IF TG_OP = 'DELETE' THEN
          DELETE FROM ficha WHERE id = OLD.id;
          RETURN OLD;
        END IF;

        NEW.ficha_id := NEW.id;

        INSERT INTO ficha (
          id, tipo, nombre, descripcion, categoria_id, destino_id,
          es_gratis, precio_min, precio_max, duracion_visita_min,
          telefono, whatsapp, sitio_web, instagram,
          calificacion, calificacion_ponderada, num_resenas,
          estado, es_ejemplo, eliminado_en, creado_en, actualizado_en
        )
        VALUES (
          NEW.id,
          'lugar',
          NEW.nombre,
          NEW.descripcion,
          NEW.categoria_id,
          NEW.destino_id,
          false,
          CASE WHEN NEW.costo_promedio >= 0 THEN NEW.costo_promedio END,
          CASE WHEN NEW.costo_promedio >= 0 THEN NEW.costo_promedio END,
          CASE WHEN NEW.duracion_visita_min > 0 THEN NEW.duracion_visita_min END,
          NULLIF(btrim(NEW.telefono), ''),
          NULLIF(btrim(NEW.whatsapp), ''),
          NULLIF(btrim(NEW.sitio_web), ''),
          NULLIF(btrim(NEW.contacto ->> 'instagram'), ''),
          NEW.calificacion_promedio,
          NEW.puntuacion_visible,
          CASE WHEN NEW.num_resenas >= 0 THEN NEW.num_resenas ELSE 0 END,
          CASE WHEN NEW.activo THEN 'publicado' ELSE 'oculto' END,
          NEW.es_ejemplo,
          CASE WHEN NEW.activo THEN NULL ELSE NEW.updated_at END,
          NEW.created_at,
          NEW.updated_at
        )
        ON CONFLICT (id) DO UPDATE SET
          nombre = EXCLUDED.nombre,
          descripcion = EXCLUDED.descripcion,
          categoria_id = EXCLUDED.categoria_id,
          destino_id = EXCLUDED.destino_id,
          precio_min = EXCLUDED.precio_min,
          precio_max = EXCLUDED.precio_max,
          duracion_visita_min = EXCLUDED.duracion_visita_min,
          telefono = EXCLUDED.telefono,
          whatsapp = EXCLUDED.whatsapp,
          sitio_web = EXCLUDED.sitio_web,
          instagram = COALESCE(EXCLUDED.instagram, ficha.instagram),
          calificacion = EXCLUDED.calificacion,
          calificacion_ponderada = EXCLUDED.calificacion_ponderada,
          num_resenas = EXCLUDED.num_resenas,
          estado = CASE WHEN NEW.activo THEN 'publicado' ELSE 'oculto' END,
          es_ejemplo = EXCLUDED.es_ejemplo,
          eliminado_en = CASE
            WHEN NEW.activo THEN NULL
            ELSE COALESCE(ficha.eliminado_en, NEW.updated_at)
          END,
          actualizado_en = now();

        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      DROP FUNCTION IF EXISTS imagen_de_lugar(uuid);
      DROP FUNCTION IF EXISTS fotos_de_lugar(uuid);
      DROP FUNCTION IF EXISTS horario_de_lugar(uuid);
    `);
  }
}
