import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * OLA-1-B1 — Destinos, contacto directo y honestidad de datos.
 *
 * - `municipio` recibe la clave INEGI real (la columna `clave` sigue siendo el
 *   slug del destino para no romper seeds ni referencias existentes).
 * - `destino` separa el destino turístico del municipio administrativo.
 * - `poi` recibe contacto directo, ubicación de ruteo y `es_ejemplo`.
 * - Se eliminan las calificaciones inventadas (`num_resenas = 0`).
 *
 * Los POIs del piloto ya cargados son datos reales con fuente documentada en
 * `docs/datos/piloto/pois.csv`; por eso se quedan con `es_ejemplo = false`.
 * El trigger `trg_poi_destino` garantiza que cualquier alta posterior tenga
 * destino aunque el cliente no lo envíe (pruebas y CLI antiguos).
 */
export class DestinosContactoYHonestidad1796875048544 implements MigrationInterface {
  name = 'DestinosContactoYHonestidad1796875048544';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE municipio
        ADD COLUMN clave_inegi char(5),
        ADD COLUMN estado text NOT NULL DEFAULT 'Aguascalientes',
        ADD CONSTRAINT uq_municipio_clave_inegi UNIQUE (clave_inegi);

      UPDATE municipio
      SET clave_inegi = CASE clave
        WHEN 'aguascalientes'       THEN '01001'
        WHEN 'calvillo'             THEN '01003'
        WHEN 'real-de-asientos'     THEN '01002'
        WHEN 'san-jose-de-gracia'   THEN '01008'
        WHEN 'pabellon-de-hidalgo'  THEN '01007'
      END;

      CREATE TABLE destino (
        id smallserial PRIMARY KEY,
        slug text NOT NULL UNIQUE,
        nombre text NOT NULL,
        municipio_id smallint NOT NULL REFERENCES municipio(id) ON DELETE CASCADE,
        es_pueblo_magico boolean NOT NULL DEFAULT false,
        centro geometry(Point,4326) NOT NULL,
        zoom_mapa smallint NOT NULL DEFAULT 14,
        CONSTRAINT ck_destino_srid CHECK (ST_SRID(centro) = 4326),
        CONSTRAINT ck_destino_zoom CHECK (zoom_mapa BETWEEN 1 AND 22)
      );
      CREATE INDEX idx_destino_municipio ON destino (municipio_id);

      INSERT INTO destino (slug, nombre, municipio_id, es_pueblo_magico, centro, zoom_mapa)
      SELECT m.clave, m.nombre, m.id, m.es_pueblo_magico, m.centroide, 14
      FROM municipio m
      ON CONFLICT (slug) DO NOTHING;

      ALTER TABLE poi
        ADD COLUMN destino_id smallint REFERENCES destino(id) ON DELETE RESTRICT,
        ADD COLUMN es_ejemplo boolean NOT NULL DEFAULT false,
        ADD COLUMN telefono text,
        ADD COLUMN whatsapp text,
        ADD COLUMN sitio_web text,
        ADD COLUMN punto_ruteo geometry(Point,4326),
        ADD COLUMN tipo_acceso text NOT NULL DEFAULT 'pavimentado'
          CHECK (tipo_acceso IN ('pavimentado','terraceria','solo_4x4','peatonal')),
        ADD COLUMN minutos_extra_acceso smallint NOT NULL DEFAULT 0
          CHECK (minutos_extra_acceso >= 0),
        ADD COLUMN ubicacion_fuente text NOT NULL DEFAULT 'manual'
          CHECK (ubicacion_fuente IN ('gps_campo','geocodificador','manual','importado')),
        ADD COLUMN ubicacion_precision_m smallint
          CHECK (ubicacion_precision_m IS NULL OR ubicacion_precision_m >= 0),
        ADD COLUMN google_place_id text,
        ADD COLUMN osm_id bigint;

      CREATE INDEX idx_poi_destino ON poi (destino_id);

      UPDATE poi p
      SET destino_id = d.id
      FROM destino d
      WHERE d.municipio_id = p.municipio_id;

      UPDATE poi
      SET telefono = NULLIF(btrim(contacto->>'telefono'), ''),
          whatsapp = NULLIF(btrim(contacto->>'whatsapp'), ''),
          sitio_web = NULLIF(
            btrim(COALESCE(contacto->>'sitioWeb', contacto->>'sitio_web')),
            ''
          );

      -- Las calificaciones anteriores no tenían reseñas que las respaldaran.
      ALTER TABLE poi
        ALTER COLUMN calificacion_promedio DROP NOT NULL,
        ALTER COLUMN calificacion_promedio DROP DEFAULT;

      UPDATE poi
      SET num_resenas = 0,
          calificacion_promedio = NULL,
          puntuacion_visible = NULL;

      -- Alta segura para consumidores antiguos: si no mandan destino, se toma
      -- el del municipio (o se crea a partir del municipio en datos de prueba).
      CREATE OR REPLACE FUNCTION asignar_destino_poi() RETURNS trigger AS $$
      DECLARE
        destino_asignado smallint;
      BEGIN
        IF NEW.destino_id IS NULL THEN
          SELECT id INTO destino_asignado
          FROM destino
          WHERE municipio_id = NEW.municipio_id
          ORDER BY id
          LIMIT 1;

          IF destino_asignado IS NULL THEN
            INSERT INTO destino (slug, nombre, municipio_id, es_pueblo_magico, centro, zoom_mapa)
            SELECT m.clave, m.nombre, m.id, m.es_pueblo_magico, m.centroide, 14
            FROM municipio m
            WHERE m.id = NEW.municipio_id
            ON CONFLICT (slug) DO UPDATE SET municipio_id = EXCLUDED.municipio_id
            RETURNING id INTO destino_asignado;
          END IF;

          NEW.destino_id := destino_asignado;
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      CREATE TRIGGER trg_poi_destino
      BEFORE INSERT OR UPDATE OF municipio_id ON poi
      FOR EACH ROW EXECUTE FUNCTION asignar_destino_poi();

      ALTER TABLE poi ALTER COLUMN destino_id SET NOT NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // No se restauran calificaciones/reseñas inventadas: quedan en NULL/0.
    await queryRunner.query(`
      DROP TRIGGER IF EXISTS trg_poi_destino ON poi;
      DROP FUNCTION IF EXISTS asignar_destino_poi();

      DROP INDEX IF EXISTS idx_poi_destino;
      ALTER TABLE poi
        DROP COLUMN IF EXISTS osm_id,
        DROP COLUMN IF EXISTS google_place_id,
        DROP COLUMN IF EXISTS ubicacion_precision_m,
        DROP COLUMN IF EXISTS ubicacion_fuente,
        DROP COLUMN IF EXISTS minutos_extra_acceso,
        DROP COLUMN IF EXISTS tipo_acceso,
        DROP COLUMN IF EXISTS punto_ruteo,
        DROP COLUMN IF EXISTS sitio_web,
        DROP COLUMN IF EXISTS whatsapp,
        DROP COLUMN IF EXISTS telefono,
        DROP COLUMN IF EXISTS es_ejemplo,
        DROP COLUMN IF EXISTS destino_id;

      DROP TABLE destino;

      ALTER TABLE municipio
        DROP CONSTRAINT IF EXISTS uq_municipio_clave_inegi,
        DROP COLUMN IF EXISTS estado,
        DROP COLUMN IF EXISTS clave_inegi;
    `);
  }
}
