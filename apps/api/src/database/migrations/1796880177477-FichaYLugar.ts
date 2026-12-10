import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * OLA-2-B2 — `ficha` (supertipo) y `lugar` (subtipo de `poi`).
 *
 * Enfoque **no destructivo** aprobado por el coordinador (decisión OLA2B2-01):
 * la guía §5 prescribe renombrar `poi` → `poi_legacy` y repuntar las FKs, pero
 * eso rompería seeds, suites e2e y los repositorios de catálogo/rutas, que
 * quedan fuera de los archivos permitidos de este bloque. Por tanto aquí solo
 * se **agrega y se hace backfill**:
 *
 * - `ficha` se crea como supertipo y se puebla con una fila por `poi`
 *   (`tipo = 'lugar'`, mismo UUID).
 * - `poi` conserva su PK `id` y recibe `ficha_id` + dirección estructurada,
 *   `lugar_padre_id`, `horario_confirmado` y `horario_nota`.
 * - `media`, `ruta_poi` e `itinerario_parada` conservan sus columnas actuales
 *   (`poi_id`) y reciben `ficha_id` con backfill.
 * - Un trigger BEFORE INSERT/UPDATE OF/DELETE mantiene `ficha` al día mientras
 *   `poi` siga siendo la fuente canónica de los lugares (ver OLA2B2-02).
 * - `v_poi_api` expone la forma antigua de `poi` para lecturas de transición.
 *
 * El rename/repoint destructivo y la adaptación de repositorios/DTOs quedan
 * diferidos a B5/Ola 4 (decisión OLA2B2-04).
 *
 * `ficha.actualizado_en` usa su propio trigger porque `set_updated_at()` de la
 * migración Base escribe `NEW.updated_at`.
 */
export class FichaYLugar1796880177477 implements MigrationInterface {
  name = 'FichaYLugar1796880177477';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE ficha (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        tipo text NOT NULL DEFAULT 'lugar'
          CHECK (tipo IN ('lugar','evento','actividad','servicio')),
        slug text UNIQUE,
        nombre text NOT NULL,
        subtitulo text,
        descripcion_corta text,
        descripcion text,
        categoria_id smallint REFERENCES categoria(id) ON DELETE RESTRICT,
        destino_id smallint REFERENCES destino(id) ON DELETE RESTRICT,
        es_gratis boolean NOT NULL DEFAULT false,
        precio_min numeric(10,2)
          CHECK (precio_min IS NULL OR precio_min >= 0),
        precio_max numeric(10,2)
          CHECK (precio_max IS NULL OR precio_max >= 0),
        unidad_precio text,
        precio_nota text,
        -- Resumen visible del costo. Expresión simple y documentada: gratis = 0;
        -- si hay rango, el punto medio; si solo hay un extremo, ese extremo.
        costo_estimado numeric(10,2) GENERATED ALWAYS AS (
          CASE
            WHEN es_gratis THEN 0::numeric
            ELSE COALESCE(
              (precio_min + precio_max) / 2,
              precio_min,
              precio_max,
              0::numeric
            )
          END
        ) STORED,
        duracion_visita_min smallint
          CHECK (duracion_visita_min IS NULL OR duracion_visita_min > 0),
        duracion_visita_max smallint
          CHECK (duracion_visita_max IS NULL OR duracion_visita_max > 0),
        puntuacion_base numeric,
        telefono text,
        whatsapp text,
        sitio_web text,
        instagram text,
        calificacion numeric,
        calificacion_ponderada numeric,
        num_resenas integer NOT NULL DEFAULT 0
          CHECK (num_resenas >= 0),
        estado text NOT NULL DEFAULT 'publicado'
          CHECK (estado IN ('borrador','en_revision','publicado','oculto')),
        es_ejemplo boolean NOT NULL DEFAULT false,
        eliminado_en timestamptz,
        creado_en timestamptz NOT NULL DEFAULT now(),
        actualizado_en timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT ficha_id_tipo_uk UNIQUE (id, tipo),
        CONSTRAINT ck_ficha_precio CHECK (
          precio_min IS NULL OR precio_max IS NULL OR precio_max >= precio_min
        ),
        CONSTRAINT ck_ficha_duracion CHECK (
          duracion_visita_min IS NULL
          OR duracion_visita_max IS NULL
          OR duracion_visita_max >= duracion_visita_min
        )
      );

      CREATE INDEX idx_ficha_categoria ON ficha (categoria_id);
      CREATE INDEX idx_ficha_destino ON ficha (destino_id);
      CREATE INDEX idx_ficha_estado ON ficha (estado);

      CREATE OR REPLACE FUNCTION set_ficha_actualizado_en()
      RETURNS trigger AS $$
      BEGIN
        NEW.actualizado_en = now();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      CREATE TRIGGER trg_ficha_updated
      BEFORE UPDATE ON ficha
      FOR EACH ROW EXECUTE FUNCTION set_ficha_actualizado_en();

      -- Backfill: una ficha por POI existente, mismo UUID. No se inventan
      -- slugs, subtítulos ni descripciones cortas. poi.costo_promedio es
      -- NOT NULL, así que precio_min/precio_max siempre se copian; no se
      -- infiere es_gratis (un 0 puede significar "sin dato").
      INSERT INTO ficha (
        id, tipo, nombre, descripcion, categoria_id, destino_id,
        es_gratis, precio_min, precio_max, duracion_visita_min,
        telefono, whatsapp, sitio_web, instagram,
        calificacion, calificacion_ponderada, num_resenas,
        estado, es_ejemplo, eliminado_en, creado_en, actualizado_en
      )
      SELECT
        p.id,
        'lugar',
        p.nombre,
        p.descripcion,
        p.categoria_id,
        p.destino_id,
        false,
        p.costo_promedio,
        p.costo_promedio,
        p.duracion_visita_min,
        NULLIF(btrim(p.telefono), ''),
        NULLIF(btrim(p.whatsapp), ''),
        NULLIF(btrim(p.sitio_web), ''),
        NULLIF(btrim(p.contacto ->> 'instagram'), ''),
        p.calificacion_promedio,
        p.puntuacion_visible,
        p.num_resenas,
        CASE WHEN p.activo THEN 'publicado' ELSE 'oculto' END,
        p.es_ejemplo,
        CASE WHEN p.activo THEN NULL ELSE p.updated_at END,
        p.created_at,
        p.updated_at
      FROM poi p;

      -- poi sigue siendo la tabla de lugares; solo se amplía.
      ALTER TABLE poi
        ADD COLUMN ficha_id uuid,
        ADD COLUMN lugar_padre_id uuid,
        ADD COLUMN calle text,
        ADD COLUMN num_exterior text,
        ADD COLUMN num_interior text,
        ADD COLUMN colonia text,
        ADD COLUMN zona text,
        ADD COLUMN localidad text,
        ADD COLUMN codigo_postal text,
        ADD COLUMN referencias text,
        ADD COLUMN horario_confirmado boolean NOT NULL DEFAULT false,
        ADD COLUMN horario_nota text;

      -- Dirección estructurada: las columnas quedan NULL (ADD COLUMN sin
      -- default). No se parsea el texto libre de direccion ni se inventan
      -- datos; B5 podrá poblarlas con captura real.
      UPDATE poi SET ficha_id = id;

      ALTER TABLE poi
        ALTER COLUMN ficha_id SET NOT NULL,
        ADD CONSTRAINT uq_poi_ficha UNIQUE (ficha_id),
        ADD CONSTRAINT fk_poi_ficha FOREIGN KEY (ficha_id)
          REFERENCES ficha(id) ON DELETE CASCADE,
        ADD CONSTRAINT fk_poi_lugar_padre FOREIGN KEY (lugar_padre_id)
          REFERENCES poi(id) ON DELETE SET NULL,
        ADD CONSTRAINT ck_poi_lugar_padre CHECK (
          lugar_padre_id IS NULL OR lugar_padre_id <> id
        );

      CREATE INDEX idx_poi_lugar_padre ON poi (lugar_padre_id);

      -- media.ficha_id, su CHECK ck_media_origen y el índice idx_media_ficha
      -- son de Ola 1 (HorariosYMedia). Aquí solo se rellena la columna y se
      -- liga a ficha; el ADD COLUMN IF NOT EXISTS y el re-asegurado del CHECK
      -- son inocuos y mantienen la migración robusta si se ejecuta sobre una
      -- base que ya pasó por el down de B2 (que no retira ninguno de los dos).
      ALTER TABLE media ADD COLUMN IF NOT EXISTS ficha_id uuid;
      ALTER TABLE media DROP CONSTRAINT IF EXISTS ck_media_origen;
      ALTER TABLE media
        ADD CONSTRAINT ck_media_origen CHECK (poi_id IS NOT NULL OR ficha_id IS NOT NULL);
      UPDATE media
      SET ficha_id = poi_id
      WHERE ficha_id IS NULL AND poi_id IS NOT NULL;
      ALTER TABLE media
        ADD CONSTRAINT fk_media_ficha FOREIGN KEY (ficha_id)
          REFERENCES ficha(id) ON DELETE CASCADE;

      -- ruta_poi conserva poi_id; ficha_id queda nullable para no romper
      -- las escrituras actuales del módulo de rutas (se adaptan en B5).
      ALTER TABLE ruta_poi ADD COLUMN ficha_id uuid;
      UPDATE ruta_poi SET ficha_id = poi_id;
      ALTER TABLE ruta_poi
        ADD CONSTRAINT fk_ruta_poi_ficha FOREIGN KEY (ficha_id)
          REFERENCES ficha(id) ON DELETE RESTRICT;
      CREATE INDEX idx_ruta_poi_ficha ON ruta_poi (ficha_id);

      -- itinerario_parada conserva poi_id; ficha_id queda nullable.
      ALTER TABLE itinerario_parada ADD COLUMN ficha_id uuid;
      UPDATE itinerario_parada SET ficha_id = poi_id;
      ALTER TABLE itinerario_parada
        ADD CONSTRAINT fk_itinerario_parada_ficha FOREIGN KEY (ficha_id)
          REFERENCES ficha(id);
      CREATE INDEX idx_itinerario_parada_ficha ON itinerario_parada (ficha_id);

      -- Vista temporal de solo lectura con la forma antigua de poi. Se retira
      -- en B5/Ola 4 cuando la API lea de ficha.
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

      -- Sincronización poi -> ficha mientras poi es la fuente canónica.
      -- BEFORE INSERT: completa ficha_id y crea la ficha antes de que se
      -- compruebe la FK. BEFORE UPDATE OF <columnas mapeadas> la mantiene al
      -- día sin recursión (la actualización de ficha_id no está vigilada).
      -- AFTER DELETE la elimina cuando el POI se borra físicamente.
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
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Orden inverso: vista, triggers/funciones, columnas dependientes y tabla.
    // poi conserva todas sus filas y columnas originales.
    await queryRunner.query(`
      DROP VIEW IF EXISTS v_poi_api;

      DROP TRIGGER IF EXISTS trg_poi_ficha_delete ON poi;
      DROP TRIGGER IF EXISTS trg_poi_ficha_upsert ON poi;
      DROP FUNCTION IF EXISTS sincronizar_ficha_desde_lugar();

      DROP INDEX IF EXISTS idx_itinerario_parada_ficha;
      ALTER TABLE itinerario_parada
        DROP CONSTRAINT IF EXISTS fk_itinerario_parada_ficha,
        DROP COLUMN IF EXISTS ficha_id;

      DROP INDEX IF EXISTS idx_ruta_poi_ficha;
      ALTER TABLE ruta_poi
        DROP CONSTRAINT IF EXISTS fk_ruta_poi_ficha,
        DROP COLUMN IF EXISTS ficha_id;

      -- media.ficha_id, su CHECK ck_media_origen y el índice idx_media_ficha
      -- son de Ola 1 (HorariosYMedia): aquí solo se retira la FK y se deshace
      -- el backfill, sin tocar la columna, el CHECK ni el índice.
      ALTER TABLE media DROP CONSTRAINT IF EXISTS fk_media_ficha;
      UPDATE media SET ficha_id = NULL WHERE ficha_id IS NOT NULL;

      DROP INDEX IF EXISTS idx_poi_lugar_padre;
      ALTER TABLE poi
        DROP CONSTRAINT IF EXISTS ck_poi_lugar_padre,
        DROP CONSTRAINT IF EXISTS fk_poi_lugar_padre,
        DROP CONSTRAINT IF EXISTS fk_poi_ficha,
        DROP CONSTRAINT IF EXISTS uq_poi_ficha,
        DROP COLUMN IF EXISTS horario_nota,
        DROP COLUMN IF EXISTS horario_confirmado,
        DROP COLUMN IF EXISTS referencias,
        DROP COLUMN IF EXISTS codigo_postal,
        DROP COLUMN IF EXISTS localidad,
        DROP COLUMN IF EXISTS zona,
        DROP COLUMN IF EXISTS colonia,
        DROP COLUMN IF EXISTS num_interior,
        DROP COLUMN IF EXISTS num_exterior,
        DROP COLUMN IF EXISTS calle,
        DROP COLUMN IF EXISTS lugar_padre_id,
        DROP COLUMN IF EXISTS ficha_id;

      DROP TRIGGER IF EXISTS trg_ficha_updated ON ficha;
      DROP FUNCTION IF EXISTS set_ficha_actualizado_en();

      DROP INDEX IF EXISTS idx_ficha_estado;
      DROP INDEX IF EXISTS idx_ficha_destino;
      DROP INDEX IF EXISTS idx_ficha_categoria;
      DROP TABLE IF EXISTS ficha;
    `);
  }
}
