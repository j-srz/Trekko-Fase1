import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * OLA-2-B3 — Servicio, actividad, tarifa y jerarquía de lugares.
 *
 * Aditivo, en la línea de B1/B2: no renombra ni altera `poi`, `media`,
 * `ruta_poi` ni `itinerario_parada`. Solo agrega los subtipos de `ficha` y la
 * detección de ciclos profundos de `poi.lugar_padre_id`.
 *
 * - `servicio`: oferta de un `prestador`. Siempre ocurre en un lugar o tiene
 *   punto de encuentro / área de cobertura (CHECK de ubicación). La renta es
 *   un servicio con `clase = 'renta'` y `modalidad = 'en_sitio'`.
 * - `actividad`: experiencia autoguiada o con prestador, opcionalmente ligada
 *   a un lugar o a un servicio.
 * - `tarifa`: varios boletos por ficha; una sola base por ficha (índice
 *   parcial único).
 * - Cada subtipo refuerza con FK compuesta `(ficha_id, tipo)` que su `ficha`
 *   sea del tipo correcto (la columna `tipo` es constante con DEFAULT + CHECK).
 *
 * Decisiones OLA2B3-01…06 en `docs/DECISIONES.md`.
 */
export class ServiciosActividadesTarifas1796881300000 implements MigrationInterface {
  name = 'ServiciosActividadesTarifas1796881300000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      -- =====================================================================
      -- servicio
      -- =====================================================================
      CREATE TABLE servicio (
        ficha_id uuid PRIMARY KEY REFERENCES ficha(id) ON DELETE CASCADE,
        -- Columna constante para la FK compuesta (id, tipo). No es GENERATED
        -- para no depender de restricciones de versión: el DEFAULT y el CHECK
        -- garantizan el valor único 'servicio'.
        tipo text NOT NULL DEFAULT 'servicio' CHECK (tipo = 'servicio'),
        prestador_id uuid NOT NULL REFERENCES prestador(id) ON DELETE RESTRICT,
        lugar_id uuid REFERENCES poi(id) ON DELETE SET NULL,
        nombre text NOT NULL,
        clase text NOT NULL
          CHECK (clase IN ('guia','tour','taller','renta','transporte','fotografia')),
        modalidad text NOT NULL
          CHECK (modalidad IN ('en_sitio','punto_encuentro','a_domicilio','zona')),
        punto_encuentro geometry(Point,4326),
        area_cobertura geometry(MultiPolygon,4326),
        duracion_min smallint
          CHECK (duracion_min IS NULL OR duracion_min > 0),
        duracion_max smallint
          CHECK (duracion_max IS NULL OR duracion_max > 0),
        precio numeric(10,2)
          CHECK (precio IS NULL OR precio >= 0),
        unidad_precio text
          CHECK (unidad_precio IN ('persona','vehiculo','grupo')),
        capacidad smallint
          CHECK (capacidad IS NULL OR capacidad > 0),
        idiomas text[] NOT NULL DEFAULT '{}'::text[],
        incluye text[] NOT NULL DEFAULT '{}'::text[],
        requiere_reserva boolean NOT NULL DEFAULT false,
        horario jsonb,
        temporada text,
        estado text NOT NULL DEFAULT 'borrador'
          CHECK (estado IN ('borrador','publicado','oculto')),
        es_ejemplo boolean NOT NULL DEFAULT false,
        creado_en timestamptz NOT NULL DEFAULT now(),
        actualizado_en timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT fk_servicio_ficha_tipo FOREIGN KEY (ficha_id, tipo)
          REFERENCES ficha(id, tipo) ON DELETE CASCADE,
        -- Todo servicio ocurre en un lugar o se ubica por punto/área.
        CONSTRAINT ck_servicio_ubicacion CHECK (
          lugar_id IS NOT NULL
          OR punto_encuentro IS NOT NULL
          OR area_cobertura IS NOT NULL
        ),
        -- El área de cobertura solo aplica a servicios móviles.
        CONSTRAINT ck_servicio_area_modalidad CHECK (
          area_cobertura IS NULL OR modalidad IN ('a_domicilio','zona')
        ),
        CONSTRAINT ck_servicio_duracion CHECK (
          duracion_min IS NULL
          OR duracion_max IS NULL
          OR duracion_max >= duracion_min
        ),
        -- La renta (lancha, kayak, equipo) es un servicio en sitio.
        CONSTRAINT ck_servicio_renta CHECK (
          clase <> 'renta' OR modalidad = 'en_sitio'
        )
      );

      CREATE INDEX idx_servicio_prestador ON servicio (prestador_id);
      CREATE INDEX idx_servicio_lugar ON servicio (lugar_id);

      CREATE OR REPLACE FUNCTION set_servicio_actualizado_en()
      RETURNS trigger AS $$
      BEGIN
        NEW.actualizado_en = now();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      CREATE TRIGGER trg_servicio_updated
      BEFORE UPDATE ON servicio
      FOR EACH ROW EXECUTE FUNCTION set_servicio_actualizado_en();

      -- =====================================================================
      -- actividad
      -- =====================================================================
      CREATE TABLE actividad (
        ficha_id uuid PRIMARY KEY REFERENCES ficha(id) ON DELETE CASCADE,
        tipo text NOT NULL DEFAULT 'actividad' CHECK (tipo = 'actividad'),
        lugar_id uuid REFERENCES poi(id) ON DELETE SET NULL,
        servicio_id uuid REFERENCES servicio(ficha_id) ON DELETE SET NULL,
        nombre text NOT NULL,
        modo text NOT NULL
          CHECK (modo IN ('autoguiada','con_prestador')),
        sendero geometry(LineString,4326),
        dificultad text
          CHECK (dificultad IN ('baja','media','alta')),
        duracion_min smallint
          CHECK (duracion_min IS NULL OR duracion_min > 0),
        duracion_max smallint
          CHECK (duracion_max IS NULL OR duracion_max > 0),
        temporada text,
        requiere_equipo boolean NOT NULL DEFAULT false,
        edad_min smallint
          CHECK (edad_min IS NULL OR edad_min >= 0),
        costo numeric(10,2)
          CHECK (costo IS NULL OR costo >= 0),
        es_recomendacion boolean NOT NULL DEFAULT false,
        estado text NOT NULL DEFAULT 'borrador'
          CHECK (estado IN ('borrador','publicado','oculto')),
        creado_en timestamptz NOT NULL DEFAULT now(),
        actualizado_en timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT fk_actividad_ficha_tipo FOREIGN KEY (ficha_id, tipo)
          REFERENCES ficha(id, tipo) ON DELETE CASCADE,
        CONSTRAINT ck_actividad_duracion CHECK (
          duracion_min IS NULL
          OR duracion_max IS NULL
          OR duracion_max >= duracion_min
        )
      );

      CREATE INDEX idx_actividad_lugar ON actividad (lugar_id);
      CREATE INDEX idx_actividad_servicio ON actividad (servicio_id);

      CREATE OR REPLACE FUNCTION set_actividad_actualizado_en()
      RETURNS trigger AS $$
      BEGIN
        NEW.actualizado_en = now();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      CREATE TRIGGER trg_actividad_updated
      BEFORE UPDATE ON actividad
      FOR EACH ROW EXECUTE FUNCTION set_actividad_actualizado_en();

      -- =====================================================================
      -- tarifa
      -- =====================================================================
      CREATE TABLE tarifa (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        ficha_id uuid NOT NULL REFERENCES ficha(id) ON DELETE CASCADE,
        nombre text NOT NULL,
        tipo_persona text NOT NULL
          CHECK (tipo_persona IN ('adulto','nino','estudiante','inapam','general')),
        precio numeric(10,2) NOT NULL CHECK (precio >= 0),
        moneda char(3) NOT NULL DEFAULT 'MXN',
        unidad text NOT NULL DEFAULT 'persona'
          CHECK (unidad IN ('persona','vehiculo','grupo')),
        condiciones text,
        vigencia_inicio date,
        vigencia_fin date,
        es_base boolean NOT NULL DEFAULT false,
        CONSTRAINT ck_tarifa_vigencia CHECK (
          vigencia_fin IS NULL
          OR vigencia_inicio IS NULL
          OR vigencia_fin >= vigencia_inicio
        )
      );

      -- La que usa el generador: una sola base por ficha.
      CREATE UNIQUE INDEX uq_tarifa_base_ficha
        ON tarifa (ficha_id) WHERE es_base;
      CREATE INDEX idx_tarifa_ficha ON tarifa (ficha_id);

      -- =====================================================================
      -- Jerarquía de lugares: detección de ciclos profundos
      -- =====================================================================
      -- El CHECK de B2 solo cubre la auto-referencia directa. Este trigger
      -- recorre los ancestros en BEFORE INSERT/UPDATE OF lugar_padre_id y
      -- rechaza que un lugar sea ancestro de sí mismo. UNION (no UNION ALL)
      -- evita bucles si existiera un ciclo previo.
      CREATE OR REPLACE FUNCTION validar_ciclo_lugar_padre()
      RETURNS trigger AS $$
      DECLARE
        hay_ciclo boolean;
      BEGIN
        IF NEW.lugar_padre_id IS NULL THEN
          RETURN NEW;
        END IF;

        IF NEW.lugar_padre_id = NEW.id THEN
          RAISE EXCEPTION
            'Un lugar no puede ser su propio lugar_padre (id=%)', NEW.id
            USING ERRCODE = '23514';
        END IF;

        WITH RECURSIVE ancestros AS (
          SELECT p.id, p.lugar_padre_id
          FROM poi p
          WHERE p.id = NEW.lugar_padre_id
          UNION
          SELECT p.id, p.lugar_padre_id
          FROM poi p
          JOIN ancestros a ON p.id = a.lugar_padre_id
        )
        SELECT EXISTS (SELECT 1 FROM ancestros WHERE id = NEW.id)
        INTO hay_ciclo;

        IF hay_ciclo THEN
          RAISE EXCEPTION
            'Ciclo en la jerarquía de lugares: % no puede ser descendiente de sí mismo',
            NEW.id
            USING ERRCODE = '23514';
        END IF;

        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      CREATE TRIGGER trg_poi_lugar_padre_ciclo
      BEFORE INSERT OR UPDATE OF lugar_padre_id ON poi
      FOR EACH ROW EXECUTE FUNCTION validar_ciclo_lugar_padre();
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Orden inverso: trigger/función de ciclos, tarifa, actividad y servicio.
    // No toca `ficha`, `poi` ni sus datos (la migración B2 es la dueña de
    // `ficha` y `lugar_padre_id`).
    await queryRunner.query(`
      DROP TRIGGER IF EXISTS trg_poi_lugar_padre_ciclo ON poi;
      DROP FUNCTION IF EXISTS validar_ciclo_lugar_padre();

      DROP TABLE IF EXISTS tarifa;

      DROP TRIGGER IF EXISTS trg_actividad_updated ON actividad;
      DROP FUNCTION IF EXISTS set_actividad_actualizado_en();
      DROP TABLE IF EXISTS actividad;

      DROP TRIGGER IF EXISTS trg_servicio_updated ON servicio;
      DROP FUNCTION IF EXISTS set_servicio_actualizado_en();
      DROP TABLE IF EXISTS servicio;
    `);
  }
}
