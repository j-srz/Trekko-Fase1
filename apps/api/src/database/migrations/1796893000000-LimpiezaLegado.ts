import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * OLA-4-B3 — retirada del legado de Ola 1/2.
 *
 * Elimina `v_poi_api`, `poi.horario`, `poi.fotos`, `poi.contacto` y
 * `itinerario_parada.traslado_km`. Antes de tocar `poi`, reemplaza la función y
 * el trigger que mantenían `ficha` desde `poi` para que no referencien
 * `contacto`, y retira el trigger de transición de horario/fotos.
 *
 * El `down` es real: recrea las columnas con sus defaults, las rellena desde
 * las tablas normalizadas (`horario_de_lugar`, `fotos_de_lugar`, contacto y
 * `ficha.instagram`), recrea la vista, los triggers/funciones y `traslado_km`
 * a partir de `traslado_m`.
 */
export class LimpiezaLegado1796893000000 implements MigrationInterface {
  name = 'LimpiezaLegado1796893000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP VIEW IF EXISTS v_poi_api;

      -- Trigger de transición horario/fotos -> normalizadas (Ola 4-B1).
      DROP TRIGGER IF EXISTS trg_poi_horario_media_upsert ON poi;
      DROP FUNCTION IF EXISTS sincronizar_horario_media_lugar();

      -- La función/trigger de ficha ya no puede referenciar poi.contacto.
      DROP TRIGGER IF EXISTS trg_poi_ficha_upsert ON poi;
      DROP TRIGGER IF EXISTS trg_poi_ficha_delete ON poi;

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
          NULL,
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
          instagram = COALESCE(ficha.instagram, EXCLUDED.instagram),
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

      CREATE TRIGGER trg_poi_ficha_upsert
      BEFORE INSERT OR UPDATE OF
        nombre, descripcion, categoria_id, destino_id, costo_promedio,
        duracion_visita_min, telefono, whatsapp, sitio_web,
        calificacion_promedio, num_resenas, puntuacion_visible, activo,
        es_ejemplo
      ON poi
      FOR EACH ROW EXECUTE FUNCTION sincronizar_ficha_desde_lugar();

      CREATE TRIGGER trg_poi_ficha_delete
      AFTER DELETE ON poi
      FOR EACH ROW EXECUTE FUNCTION sincronizar_ficha_desde_lugar();

      ALTER TABLE poi
        DROP COLUMN IF EXISTS horario,
        DROP COLUMN IF EXISTS fotos,
        DROP COLUMN IF EXISTS contacto;

      ALTER TABLE itinerario_parada
        DROP COLUMN IF EXISTS traslado_km;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE poi
        ADD COLUMN horario jsonb NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN fotos text[] NOT NULL DEFAULT '{}'::text[],
        ADD COLUMN contacto jsonb NOT NULL DEFAULT '{}'::jsonb;

      UPDATE poi p
      SET horario = horario_de_lugar(p.id),
          fotos = fotos_de_lugar(p.id),
          contacto = jsonb_strip_nulls(jsonb_build_object(
            'telefono', p.telefono,
            'whatsapp', p.whatsapp,
            'sitioWeb', p.sitio_web,
            'instagram', (SELECT f.instagram FROM ficha f WHERE f.id = p.ficha_id)
          ));

      CREATE VIEW v_poi_api AS
      SELECT
        p.id,
        p.nombre,
        p.descripcion,
        p.categoria_id,
        p.municipio_id,
        p.ubicacion,
        p.direccion,
        p.costo_promedio,
        p.duracion_visita_min,
        p.horario,
        p.contacto,
        p.fotos,
        p.negocio_id,
        p.destacado,
        p.punto_seguro,
        p.calificacion_promedio,
        p.num_resenas,
        p.puntuacion_visible,
        p.verificado_en_campo,
        p.activo,
        p.created_at,
        p.updated_at,
        p.destino_id,
        p.es_ejemplo,
        p.telefono,
        p.whatsapp,
        p.sitio_web,
        p.punto_ruteo,
        p.tipo_acceso,
        p.minutos_extra_acceso,
        p.ubicacion_fuente,
        p.ubicacion_precision_m,
        p.google_place_id,
        p.osm_id
      FROM poi p
      JOIN ficha f ON f.id = p.ficha_id AND f.tipo = 'lugar';

      DROP TRIGGER IF EXISTS trg_poi_ficha_upsert ON poi;
      DROP TRIGGER IF EXISTS trg_poi_ficha_delete ON poi;

      -- Restaura la función de Ola 4-B1 (contacto con respaldo JSON).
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

      CREATE TRIGGER trg_poi_ficha_upsert
      BEFORE INSERT OR UPDATE OF
        nombre, descripcion, categoria_id, destino_id, costo_promedio,
        duracion_visita_min, telefono, whatsapp, sitio_web, contacto,
        calificacion_promedio, num_resenas, puntuacion_visible, activo,
        es_ejemplo
      ON poi
      FOR EACH ROW EXECUTE FUNCTION sincronizar_ficha_desde_lugar();

      CREATE TRIGGER trg_poi_ficha_delete
      AFTER DELETE ON poi
      FOR EACH ROW EXECUTE FUNCTION sincronizar_ficha_desde_lugar();

      -- Trigger de transición horario/fotos (Ola 4-B1).
      CREATE OR REPLACE FUNCTION sincronizar_horario_media_lugar()
      RETURNS trigger AS $$
      BEGIN
        IF TG_OP = 'INSERT' OR NEW.horario IS DISTINCT FROM OLD.horario THEN
          DELETE FROM poi_horario WHERE poi_id = NEW.id;
          DELETE FROM poi_horario_excepcion WHERE poi_id = NEW.id;
        END IF;
        IF TG_OP = 'INSERT' OR NEW.fotos IS DISTINCT FROM OLD.fotos THEN
          INSERT INTO media (poi_id, ficha_id, url, orden, es_portada)
          SELECT
            NEW.id, NEW.ficha_id, f.url, (f.orden - 1)::smallint, f.orden = 1
          FROM unnest(NEW.fotos) WITH ORDINALITY AS f(url, orden)
          WHERE btrim(f.url) <> ''
            AND NOT EXISTS (
              SELECT 1 FROM media m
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

      ALTER TABLE itinerario_parada ADD COLUMN traslado_km numeric(6,2);
      UPDATE itinerario_parada
      SET traslado_km = round(traslado_m::numeric / 1000, 2)
      WHERE traslado_m IS NOT NULL;
    `);
  }
}
