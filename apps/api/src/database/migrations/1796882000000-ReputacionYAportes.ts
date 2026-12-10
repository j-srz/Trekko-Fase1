import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * OLA-2-B4 — Reputación, aportes y autoría de rutas.
 *
 * Aditivo, como B1/B2/B3: no renombra ni altera `poi`, `media`, `ruta_poi` ni
 * `itinerario_parada`; solo crea las tablas de contenido/reputación, agrega
 * las columnas de autoría a `ruta` y las funciones de cálculo.
 *
 * - `check_in`: visita verificada del usuario a una `ficha`. `op_id` es único
 *   para la idempotencia de `/sync`. `metodo` queda como `text` sin CHECK:
 *   DB-05 (F2) propone `gps`/`codigo_grupo`, pero el catálogo no está cerrado
 *   en Ola 2 (decisión OLA2B4-01). `duracion_min` (CORRECCIONES §9) alimenta
 *   la duración observada.
 * - `resena`: ligada a un `check_in` único salvo `origen='semilla'`
 *   (`CHECK (origen='semilla' OR check_in_id IS NOT NULL)`). `calificacion`
 *   1–5 (BACK-08/DB-05). `oculta` es la moderación.
 * - `criterio`/`categoria_criterio`/`resena_criterio`/`ficha_criterio_resumen`:
 *   criterios por categoría y barras precalculadas. D-08: la calificación
 *   general usa precio, servicio y accesibilidad; `facilidad_llegada` se
 *   guarda pero no entra en el promedio (la regla vive en la API de B5).
 * - `favorito`: PK `(usuario_id, ficha_id)`, sin duplicados.
 * - `duracion_observada`: agregados por `(ficha_id, fuente)`.
 * - `aporte`: contribución moderable; `estado` `pendiente|aprobado|rechazado`.
 * - `ruta`: `ruta_origen_id`, `version`, `es_derivada` y `atribucion`. Copiar
 *   una ruta crea una nueva; la original conserva `usos` y `guardados`.
 * - `recalcular_calificacion(ficha, c)`: `(v·R + m·C)/(v+m)` con `m = 10`.
 *   Única vía de escribir `ficha.calificacion_ponderada` (BACK-08, Tabla 43).
 * - `recalcular_duracion_observada(ficha)`: p50/p90/n desde aportes aprobados
 *   y check-ins con duración; se dispara con triggers AFTER en `aporte` y
 *   `check_in` (decisión OLA2B4-05).
 *
 * Decisiones OLA2B4-01…12 en `docs/DECISIONES.md`.
 */
export class ReputacionYAportes1796882000000 implements MigrationInterface {
  name = 'ReputacionYAportes1796882000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      -- =====================================================================
      -- Catálogo de criterios (D-08)
      -- =====================================================================
      CREATE TABLE criterio (
        id smallserial PRIMARY KEY,
        slug text NOT NULL UNIQUE,
        nombre text NOT NULL,
        activo boolean NOT NULL DEFAULT true
      );

      -- Los cuatro criterios de la Tabla 43 / D-08. Son catálogo, no datos
      -- inventados: BACK-08 los nombra explícitamente.
      INSERT INTO criterio (slug, nombre)
      VALUES
        ('precio', 'Precio'),
        ('servicio', 'Servicio'),
        ('accesibilidad', 'Accesibilidad'),
        ('facilidad_llegada', 'Facilidad de llegada')
      ON CONFLICT (slug) DO NOTHING;

      -- Criterios por categoría. Las categorías de Ola 2 todavía no son
      -- jerárquicas (no existe categoria.parent_id): la tabla queda vacía
      -- y el sembrado real es un pendiente de B5/Ola 4 (OLA2B4-04).
      CREATE TABLE categoria_criterio (
        categoria_id smallint NOT NULL REFERENCES categoria(id) ON DELETE CASCADE,
        criterio_id smallint NOT NULL REFERENCES criterio(id) ON DELETE CASCADE,
        orden smallint NOT NULL DEFAULT 0 CHECK (orden >= 0),
        PRIMARY KEY (categoria_id, criterio_id)
      );

      -- =====================================================================
      -- check_in
      -- =====================================================================
      CREATE TABLE check_in (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        usuario_id uuid NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
        ficha_id uuid NOT NULL REFERENCES ficha(id) ON DELETE CASCADE,
        ubicacion geometry(Point,4326),
        precision_m smallint
          CHECK (precision_m IS NULL OR precision_m >= 0),
        distancia_m integer
          CHECK (distancia_m IS NULL OR distancia_m >= 0),
        -- Sin CHECK: el catálogo de métodos no está cerrado en Ola 2. DB-05
        -- (F2) propone 'gps' y 'codigo_grupo'; QR/TOTP no existen aún.
        metodo text NOT NULL,
        op_id uuid NOT NULL,
        fecha timestamptz NOT NULL DEFAULT now(),
        sincronizado boolean NOT NULL DEFAULT false,
        duracion_min smallint
          CHECK (duracion_min IS NULL OR duracion_min > 0),
        CONSTRAINT uq_check_in_op UNIQUE (op_id)
      );

      CREATE INDEX idx_check_in_usuario_fecha
        ON check_in (usuario_id, fecha DESC);
      CREATE INDEX idx_check_in_ficha ON check_in (ficha_id);

      -- =====================================================================
      -- resena
      -- =====================================================================
      CREATE TABLE resena (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        usuario_id uuid NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
        ficha_id uuid NOT NULL REFERENCES ficha(id) ON DELETE CASCADE,
        -- Una reseña por check-in. ON DELETE CASCADE: borrar la visita borra
        -- su reseña verificada (con SET NULL el CHECK quedaría violado).
        check_in_id uuid REFERENCES check_in(id) ON DELETE CASCADE,
        calificacion smallint NOT NULL,
        texto text,
        origen text NOT NULL,
        oculta boolean NOT NULL DEFAULT false,
        creado_en timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT uq_resena_check_in UNIQUE (check_in_id),
        CONSTRAINT ck_resena_origen CHECK (origen IN ('verificada','semilla')),
        CONSTRAINT ck_resena_calificacion CHECK (calificacion BETWEEN 1 AND 5),
        -- Sin check-in solo se admite la reseña marcada como semilla.
        CONSTRAINT ck_resena_origen_checkin CHECK (
          origen = 'semilla' OR check_in_id IS NOT NULL
        )
      );

      CREATE INDEX idx_resena_ficha ON resena (ficha_id, creado_en DESC);
      CREATE INDEX idx_resena_usuario ON resena (usuario_id);

      CREATE TABLE resena_criterio (
        resena_id uuid NOT NULL REFERENCES resena(id) ON DELETE CASCADE,
        criterio_id smallint NOT NULL REFERENCES criterio(id) ON DELETE RESTRICT,
        valor smallint NOT NULL CHECK (valor BETWEEN 1 AND 5),
        PRIMARY KEY (resena_id, criterio_id)
      );

      CREATE TABLE ficha_criterio_resumen (
        ficha_id uuid NOT NULL REFERENCES ficha(id) ON DELETE CASCADE,
        criterio_id smallint NOT NULL REFERENCES criterio(id) ON DELETE CASCADE,
        promedio numeric(3,2)
          CHECK (promedio IS NULL OR (promedio >= 0 AND promedio <= 5)),
        n integer NOT NULL DEFAULT 0 CHECK (n >= 0),
        actualizado_en timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (ficha_id, criterio_id)
      );

      -- =====================================================================
      -- favorito
      -- =====================================================================
      CREATE TABLE favorito (
        usuario_id uuid NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
        ficha_id uuid NOT NULL REFERENCES ficha(id) ON DELETE CASCADE,
        creado_en timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT pk_favorito PRIMARY KEY (usuario_id, ficha_id)
      );

      CREATE INDEX idx_favorito_ficha ON favorito (ficha_id);

      -- =====================================================================
      -- duracion_observada
      -- =====================================================================
      CREATE TABLE duracion_observada (
        ficha_id uuid NOT NULL REFERENCES ficha(id) ON DELETE CASCADE,
        fuente text NOT NULL,
        p50_min smallint CHECK (p50_min IS NULL OR p50_min > 0),
        p90_min smallint CHECK (p90_min IS NULL OR p90_min > 0),
        n integer NOT NULL DEFAULT 0 CHECK (n >= 0),
        actualizado_en timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT pk_duracion_observada PRIMARY KEY (ficha_id, fuente),
        CONSTRAINT ck_duracion_observada_fuente CHECK (
          fuente IN ('proveedor','categoria','check_in','aporte','modelo')
        ),
        CONSTRAINT ck_duracion_observada_rango CHECK (
          p50_min IS NULL OR p90_min IS NULL OR p90_min >= p50_min
        )
      );

      -- =====================================================================
      -- aporte
      -- =====================================================================
      CREATE TABLE aporte (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        ficha_id uuid NOT NULL REFERENCES ficha(id) ON DELETE CASCADE,
        usuario_id uuid NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
        -- CORRECCIONES §7: recomendación, duración real, mejor hora,
        -- temporada, fotos… El catálogo no está cerrado; se deja text
        -- (pendiente OLA2B4-03).
        tipo text NOT NULL,
        texto text,
        duracion_min smallint
          CHECK (duracion_min IS NULL OR duracion_min > 0),
        fotos text[] NOT NULL DEFAULT '{}'::text[],
        estado text NOT NULL DEFAULT 'pendiente',
        creado_en timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT ck_aporte_estado CHECK (
          estado IN ('pendiente','aprobado','rechazado')
        )
      );

      CREATE INDEX idx_aporte_ficha ON aporte (ficha_id, creado_en DESC);
      CREATE INDEX idx_aporte_usuario ON aporte (usuario_id);
      CREATE INDEX idx_aporte_estado ON aporte (estado);

      -- =====================================================================
      -- Autoría de rutas
      -- =====================================================================
      ALTER TABLE ruta
        ADD COLUMN ruta_origen_id uuid REFERENCES ruta(id) ON DELETE SET NULL,
        ADD COLUMN version integer NOT NULL DEFAULT 1,
        ADD COLUMN es_derivada boolean NOT NULL DEFAULT false,
        ADD COLUMN atribucion text,
        ADD CONSTRAINT ck_ruta_version CHECK (version >= 1),
        ADD CONSTRAINT ck_ruta_derivada_origen CHECK (
          es_derivada = false
          OR ruta_origen_id IS NOT NULL
          OR atribucion IS NOT NULL
        );

      -- Backfill explícito: toda ruta existente es una versión 1 no derivada.
      UPDATE ruta
      SET version = 1,
          es_derivada = false,
          ruta_origen_id = NULL,
          atribucion = NULL;

      CREATE INDEX idx_ruta_origen ON ruta (ruta_origen_id);

      -- =====================================================================
      -- recalcular_calificacion: (v·R + m·C) / (v + m), m = 10 (BACK-08)
      -- =====================================================================
      -- R = promedio de reseñas visibles (no ocultas, no semilla) de la ficha.
      -- v = su conteo.
      -- C = promedio global de calificaciones visibles de todas las fichas
      --     (no ocultas, no semilla), 4.0 si no hay ninguna; p_c permite
      --     fijarlo de forma explícita.
      -- Sin reseñas visibles ficha.calificacion queda NULL (regla 2 de
      -- 03_MODELO_DE_DATOS §8: nunca un promedio sin filas) y la ponderada
      -- vale C. Es la única vía de escribir calificacion_ponderada.
      CREATE OR REPLACE FUNCTION recalcular_calificacion(
        p_ficha_id uuid,
        p_c numeric DEFAULT NULL
      )
      RETURNS void AS $$
      DECLARE
        v_promedio numeric;
        v_conteo integer;
        v_c numeric;
        v_ponderada numeric;
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM ficha WHERE id = p_ficha_id) THEN
          RETURN;
        END IF;

        SELECT avg(r.calificacion)::numeric, count(*)::integer
          INTO v_promedio, v_conteo
        FROM resena r
        WHERE r.ficha_id = p_ficha_id
          AND r.oculta = false
          AND r.origen <> 'semilla';

        IF p_c IS NOT NULL THEN
          v_c := p_c;
        ELSE
          SELECT avg(r.calificacion)::numeric
            INTO v_c
          FROM resena r
          WHERE r.oculta = false
            AND r.origen <> 'semilla';
          v_c := COALESCE(v_c, 4.0);
        END IF;

        v_ponderada := round(
          (COALESCE(v_promedio, 0) * v_conteo + 10 * v_c) / (v_conteo + 10),
          2
        );

        UPDATE ficha
        SET calificacion = CASE
              WHEN v_conteo > 0 THEN round(v_promedio, 2)
              ELSE NULL
            END,
            calificacion_ponderada = v_ponderada,
            num_resenas = v_conteo
        WHERE id = p_ficha_id;
      END;
      $$ LANGUAGE plpgsql;

      -- =====================================================================
      -- recalcular_duracion_observada: p50/p90/n desde aportes y check-ins
      -- =====================================================================
      -- Escribe una fila por fuente (aporte y check_in). Si la muestra se
      -- queda vacía, borra la fila para no mostrar un agregado obsoleto.
      -- Simplificaciones pendientes (decaimiento por antigüedad, descarte de
      -- outliers > 3× la mediana y la ponderación con la declaración del
      -- prestador) se documentan en OLA2B4-06: no hay fórmula cerrada.
      CREATE OR REPLACE FUNCTION recalcular_duracion_observada(p_ficha_id uuid)
      RETURNS void AS $$
      BEGIN
        -- Fuente: aportes aprobados.
        WITH muestra AS (
          SELECT a.duracion_min::double precision AS v
          FROM aporte a
          WHERE a.ficha_id = p_ficha_id
            AND a.estado = 'aprobado'
            AND a.duracion_min IS NOT NULL
        ), calculo AS (
          SELECT
            count(*)::integer AS n,
            round(
              (percentile_cont(0.5) WITHIN GROUP (ORDER BY v))::numeric
            )::smallint AS p50,
            round(
              (percentile_cont(0.9) WITHIN GROUP (ORDER BY v))::numeric
            )::smallint AS p90
          FROM muestra
        )
        INSERT INTO duracion_observada (
          ficha_id, fuente, p50_min, p90_min, n, actualizado_en
        )
        SELECT p_ficha_id, 'aporte', p50, p90, n, now()
        FROM calculo
        WHERE n > 0
        ON CONFLICT (ficha_id, fuente) DO UPDATE
          SET p50_min = EXCLUDED.p50_min,
              p90_min = EXCLUDED.p90_min,
              n = EXCLUDED.n,
              actualizado_en = now();

        DELETE FROM duracion_observada d
        WHERE d.ficha_id = p_ficha_id
          AND d.fuente = 'aporte'
          AND NOT EXISTS (
            SELECT 1
            FROM aporte a
            WHERE a.ficha_id = p_ficha_id
              AND a.estado = 'aprobado'
              AND a.duracion_min IS NOT NULL
          );

        -- Fuente: check-ins con duración declarada.
        WITH muestra AS (
          SELECT c.duracion_min::double precision AS v
          FROM check_in c
          WHERE c.ficha_id = p_ficha_id
            AND c.duracion_min IS NOT NULL
        ), calculo AS (
          SELECT
            count(*)::integer AS n,
            round(
              (percentile_cont(0.5) WITHIN GROUP (ORDER BY v))::numeric
            )::smallint AS p50,
            round(
              (percentile_cont(0.9) WITHIN GROUP (ORDER BY v))::numeric
            )::smallint AS p90
          FROM muestra
        )
        INSERT INTO duracion_observada (
          ficha_id, fuente, p50_min, p90_min, n, actualizado_en
        )
        SELECT p_ficha_id, 'check_in', p50, p90, n, now()
        FROM calculo
        WHERE n > 0
        ON CONFLICT (ficha_id, fuente) DO UPDATE
          SET p50_min = EXCLUDED.p50_min,
              p90_min = EXCLUDED.p90_min,
              n = EXCLUDED.n,
              actualizado_en = now();

        DELETE FROM duracion_observada d
        WHERE d.ficha_id = p_ficha_id
          AND d.fuente = 'check_in'
          AND NOT EXISTS (
            SELECT 1
            FROM check_in c
            WHERE c.ficha_id = p_ficha_id
              AND c.duracion_min IS NOT NULL
          );
      END;
      $$ LANGUAGE plpgsql;

      -- Trigger compartido: el mismo cuerpo sirve para aporte y check_in
      -- porque ambos tienen ficha_id y duracion_min.
      CREATE OR REPLACE FUNCTION recalcular_duracion_observada_trigger()
      RETURNS trigger AS $$
      BEGIN
        IF TG_OP = 'INSERT' THEN
          IF NEW.duracion_min IS NOT NULL THEN
            PERFORM recalcular_duracion_observada(NEW.ficha_id);
          END IF;
          RETURN NULL;
        ELSIF TG_OP = 'DELETE' THEN
          IF OLD.duracion_min IS NOT NULL THEN
            PERFORM recalcular_duracion_observada(OLD.ficha_id);
          END IF;
          RETURN NULL;
        END IF;

        -- UPDATE
        IF NEW.ficha_id IS DISTINCT FROM OLD.ficha_id THEN
          PERFORM recalcular_duracion_observada(OLD.ficha_id);
          PERFORM recalcular_duracion_observada(NEW.ficha_id);
        ELSIF NEW.duracion_min IS NOT NULL OR OLD.duracion_min IS NOT NULL THEN
          PERFORM recalcular_duracion_observada(NEW.ficha_id);
        END IF;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql;

      CREATE TRIGGER trg_aporte_duracion
      AFTER INSERT OR UPDATE OR DELETE ON aporte
      FOR EACH ROW EXECUTE FUNCTION recalcular_duracion_observada_trigger();

      CREATE TRIGGER trg_check_in_duracion
      AFTER INSERT OR UPDATE OR DELETE ON check_in
      FOR EACH ROW EXECUTE FUNCTION recalcular_duracion_observada_trigger();
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Orden inverso. No toca datos de `ruta`: solo retira las columnas de
    // autoría que agregó esta migración.
    await queryRunner.query(`
      DROP TRIGGER IF EXISTS trg_check_in_duracion ON check_in;
      DROP TRIGGER IF EXISTS trg_aporte_duracion ON aporte;
      DROP FUNCTION IF EXISTS recalcular_duracion_observada_trigger();
      DROP FUNCTION IF EXISTS recalcular_duracion_observada(uuid);
      DROP FUNCTION IF EXISTS recalcular_calificacion(uuid, numeric);

      DROP INDEX IF EXISTS idx_ruta_origen;
      ALTER TABLE ruta
        DROP CONSTRAINT IF EXISTS ck_ruta_derivada_origen,
        DROP CONSTRAINT IF EXISTS ck_ruta_version,
        DROP COLUMN IF EXISTS atribucion,
        DROP COLUMN IF EXISTS es_derivada,
        DROP COLUMN IF EXISTS version,
        DROP COLUMN IF EXISTS ruta_origen_id;

      DROP INDEX IF EXISTS idx_aporte_estado;
      DROP INDEX IF EXISTS idx_aporte_usuario;
      DROP INDEX IF EXISTS idx_aporte_ficha;
      DROP TABLE IF EXISTS aporte;

      DROP TABLE IF EXISTS duracion_observada;

      DROP INDEX IF EXISTS idx_favorito_ficha;
      DROP TABLE IF EXISTS favorito;

      DROP TABLE IF EXISTS ficha_criterio_resumen;
      DROP TABLE IF EXISTS resena_criterio;

      DROP INDEX IF EXISTS idx_resena_usuario;
      DROP INDEX IF EXISTS idx_resena_ficha;
      DROP TABLE IF EXISTS resena;

      DROP INDEX IF EXISTS idx_check_in_ficha;
      DROP INDEX IF EXISTS idx_check_in_usuario_fecha;
      DROP TABLE IF EXISTS check_in;

      DROP TABLE IF EXISTS categoria_criterio;
      DROP TABLE IF EXISTS criterio;
    `);
  }
}
