import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * OLA-3-B2 — Matriz de traslados y configuración del generador.
 *
 * Aditivo: no toca `poi` ni `ficha` (solo añade un trigger AFTER UPDATE en
 * `poi`), no renombra nada y no siembra datos de ejemplo. Depende de la
 * migración aditiva de Ola 2 (`FichaYLugar`): `traslado` referencia
 * `poi(ficha_id)`, no `poi.id` ni `ficha.id` directamente. `poi.ficha_id` es
 * UNIQUE (`uq_poi_ficha`), que es lo que permite la FK; el `ON DELETE CASCADE`
 * borra los traslados cuando desaparece el lugar.
 *
 * - `config_generador`: parámetros editables sin código (tarifa, duración,
 *   buffer, ventana de comida, respaldo). Los valores vienen de la spec
 *   (§5 de la guía de Ola 3 y CORRECCIONES §2); la tarifa 5.00 MXN/km es la del
 *   PDF (C-D5: se mantiene y se hace configurable).
 * - `traslado`: un renglón por `(origen, destino, perfil)`. `perfil` usa los
 *   nombres de producto (`auto`, `caminando`, `bicicleta`); el worker traduce a
 *   los `costing` de Valhalla. `distancia_m`/`duracion_s` quedan NULL hasta que
 *   la matriz se calcula (`polyline` y `ruta` son del worker de trazos).
 * - `v_traslados_faltantes`: cola del worker. Con 300 POIs son
 *   `300 × 299 × 3 = 269 100` pares dirigidos potenciales, así que el worker
 *   pagina por lotes y nunca materializa la vista completa en memoria.
 * - `poi_geo_cambio`: al mover `ubicacion` o `punto_ruteo` marca obsoletos los
 *   traslados del lugar (`obsoleto = true`); las filas obsoletas vuelven a
 *   aparecer en `v_traslados_faltantes` y el worker las recalcula.
 * - `traslado_costo`: km × `tarifa_km_mxn`, solo `auto` (caminar y bicicleta no
 *   cobran tarifa vehicular).
 * - `traslado_estimado_min`: respaldo ÚNICO de la spec —haversine ×
 *   `factor_sinuosidad` ÷ `velocidad_estimada_kmh`— cuando no hay fila vigente.
 *   No sustituye la matriz real: el generador solo lee `traslado`.
 *
 * Decisiones OLA3B2-01…12 en `docs/DECISIONES.md`.
 */
export class TrasladosYGenerador1796883000000 implements MigrationInterface {
  name = 'TrasladosYGenerador1796883000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      -- =====================================================================
      -- config_generador
      -- =====================================================================
      CREATE TABLE config_generador (
        clave text PRIMARY KEY,
        valor numeric NOT NULL,
        descripcion text,
        actualizado_en timestamptz NOT NULL DEFAULT now()
      );

      CREATE OR REPLACE FUNCTION set_config_generador_actualizado_en()
      RETURNS trigger AS $$
      BEGIN
        NEW.actualizado_en = now();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      CREATE TRIGGER trg_config_generador_updated
      BEFORE UPDATE ON config_generador
      FOR EACH ROW EXECUTE FUNCTION set_config_generador_actualizado_en();

      INSERT INTO config_generador (clave, valor, descripcion)
      VALUES
        ('tarifa_km_mxn', 5.00,
          'Tarifa vehicular por km en MXN (PDF de la spec; C-D5 permite cambiarla sin código)'),
        ('factor_duracion_ruteo', 1.15,
          'Holgura sobre la duración de ruteo por tráfico y maniobras'),
        ('buffer_parada_min', 10,
          'Minutos de holgura por parada al armar el itinerario'),
        ('hora_inicio_default_min', 540,
          'Hora de inicio por defecto (09:00) en minutos desde medianoche'),
        ('comida_ventana_ini_min', 780,
          'Inicio de la ventana de comida (13:00) en minutos desde medianoche'),
        ('comida_ventana_fin_min', 900,
          'Fin de la ventana de comida (15:00) en minutos desde medianoche'),
        ('velocidad_estimada_kmh', 40,
          'Velocidad del respaldo sin matriz (spec §4.5)'),
        ('factor_sinuosidad', 1.35,
          'Factor de línea recta del respaldo (CORRECCIONES §2)')
      ON CONFLICT (clave) DO NOTHING;

      -- =====================================================================
      -- traslado
      -- =====================================================================
      CREATE TABLE traslado (
        origen_id uuid NOT NULL,
        destino_id uuid NOT NULL,
        perfil text NOT NULL,
        distancia_m integer
          CHECK (distancia_m IS NULL OR distancia_m >= 0),
        duracion_s integer
          CHECK (duracion_s IS NULL OR duracion_s >= 0),
        ruta geometry(LineString,4326),
        polyline text,
        proveedor text,
        version_red text,
        obsoleto boolean NOT NULL DEFAULT false,
        calculado_en timestamptz,
        CONSTRAINT pk_traslado PRIMARY KEY (origen_id, destino_id, perfil),
        CONSTRAINT ck_traslado_perfil
          CHECK (perfil IN ('auto','caminando','bicicleta')),
        CONSTRAINT ck_traslado_origen_destino CHECK (origen_id <> destino_id),
        CONSTRAINT fk_traslado_origen FOREIGN KEY (origen_id)
          REFERENCES poi(ficha_id) ON DELETE CASCADE,
        CONSTRAINT fk_traslado_destino FOREIGN KEY (destino_id)
          REFERENCES poi(ficha_id) ON DELETE CASCADE
      );

      -- Faltantes/obsoletos (worker de matriz) y trazos pendientes (worker de
      -- polylines). La PK ya cubre la búsqueda por (origen, destino, perfil).
      CREATE INDEX idx_traslado_obsoleto
        ON traslado (perfil, origen_id, destino_id) WHERE obsoleto;
      CREATE INDEX idx_traslado_sin_trazo
        ON traslado (perfil, origen_id, destino_id) WHERE polyline IS NULL;

      -- =====================================================================
      -- v_traslados_faltantes (cola del worker)
      -- =====================================================================
      -- Pares dirigidos de POIs distintos por los tres perfiles. Una fila
      -- obsoleta NO cuenta como vigente: el anti-join la deja fuera y el par
      -- vuelve a la cola. Con 300 POIs la vista puede devolver ~269 100 filas:
      -- el worker pagina (LIMIT) y nunca la materializa completa.
      CREATE VIEW v_traslados_faltantes AS
      SELECT
        o.ficha_id AS origen_id,
        d.ficha_id AS destino_id,
        p.perfil
      FROM poi o
      CROSS JOIN poi d
      CROSS JOIN (
        VALUES ('auto'::text), ('caminando'::text), ('bicicleta'::text)
      ) AS p(perfil)
      LEFT JOIN traslado t
        ON t.origen_id = o.ficha_id
       AND t.destino_id = d.ficha_id
       AND t.perfil = p.perfil
       AND NOT t.obsoleto
      WHERE o.ficha_id <> d.ficha_id
        AND t.origen_id IS NULL;

      -- =====================================================================
      -- Trigger de cambio geográfico
      -- =====================================================================
      -- AFTER UPDATE OF dispara aunque el valor no cambie (el UPDATE nombre la
      -- columna); el IS DISTINCT FROM evita invalidar la matriz por un UPDATE
      -- que reescribe el mismo punto.
      CREATE OR REPLACE FUNCTION marcar_traslados_obsoletos()
      RETURNS trigger AS $$
      BEGIN
        IF NEW.ubicacion IS DISTINCT FROM OLD.ubicacion
           OR NEW.punto_ruteo IS DISTINCT FROM OLD.punto_ruteo THEN
          UPDATE traslado
          SET obsoleto = true
          WHERE obsoleto = false
            AND (origen_id = OLD.ficha_id OR destino_id = OLD.ficha_id);
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      CREATE TRIGGER poi_geo_cambio
      AFTER UPDATE OF ubicacion, punto_ruteo ON poi
      FOR EACH ROW EXECUTE FUNCTION marcar_traslados_obsoletos();

      -- =====================================================================
      -- Costo y respaldo
      -- =====================================================================
      -- Parámetros con prefijo p_ para no chocar con columnas homónimas
      -- (poi.destino_id existe), que harían el renglón ambiguo en PL/pgSQL.
      CREATE OR REPLACE FUNCTION traslado_costo(
        p_distancia_m integer,
        p_perfil text
      )
      RETURNS numeric AS $$
      DECLARE
        v_tarifa numeric;
      BEGIN
        -- Caminar y bicicleta no cobran tarifa vehicular.
        IF p_perfil IS DISTINCT FROM 'auto' THEN
          RETURN 0;
        END IF;
        IF p_distancia_m IS NULL OR p_distancia_m <= 0 THEN
          RETURN 0;
        END IF;

        SELECT valor INTO v_tarifa
        FROM config_generador
        WHERE clave = 'tarifa_km_mxn';

        IF v_tarifa IS NULL THEN
          RAISE EXCEPTION 'Falta config_generador.tarifa_km_mxn';
        END IF;

        RETURN round((p_distancia_m::numeric / 1000) * v_tarifa, 2);
      END;
      $$ LANGUAGE plpgsql STABLE;

      -- Respaldo de la spec: punto_ruteo si existe, si no ubicacion;
      -- distancia geodésica × factor_sinuosidad ÷ velocidad_estimada_kmh.
      -- Se documenta como estimación: no reemplaza la matriz de Valhalla.
      CREATE OR REPLACE FUNCTION traslado_estimado_min(
        p_origen_id uuid,
        p_destino_id uuid
      )
      RETURNS numeric AS $$
      DECLARE
        v_distancia_m double precision;
        v_velocidad numeric;
        v_factor numeric;
      BEGIN
        SELECT valor INTO v_velocidad
        FROM config_generador WHERE clave = 'velocidad_estimada_kmh';
        SELECT valor INTO v_factor
        FROM config_generador WHERE clave = 'factor_sinuosidad';

        IF v_velocidad IS NULL OR v_velocidad <= 0
           OR v_factor IS NULL OR v_factor <= 0 THEN
          RAISE EXCEPTION 'Faltan config_generador.velocidad_estimada_kmh/factor_sinuosidad';
        END IF;

        SELECT ST_Distance(
          COALESCE(a.punto_ruteo, a.ubicacion)::geography,
          COALESCE(b.punto_ruteo, b.ubicacion)::geography
        )
        INTO v_distancia_m
        FROM poi a
        JOIN poi b ON b.ficha_id = p_destino_id
        WHERE a.ficha_id = p_origen_id;

        IF v_distancia_m IS NULL THEN
          RETURN NULL;
        END IF;

        RETURN round(
          ((v_distancia_m * v_factor / 1000) / v_velocidad * 60)::numeric,
          2
        );
      END;
      $$ LANGUAGE plpgsql STABLE;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Orden inverso. `poi` y `ficha` no se tocan: el trigger es lo único que
    // esta migración agregó a una tabla existente.
    await queryRunner.query(`
      DROP VIEW IF EXISTS v_traslados_faltantes;

      DROP TRIGGER IF EXISTS poi_geo_cambio ON poi;
      DROP FUNCTION IF EXISTS marcar_traslados_obsoletos();

      DROP FUNCTION IF EXISTS traslado_estimado_min(uuid, uuid);
      DROP FUNCTION IF EXISTS traslado_costo(integer, text);

      DROP TABLE IF EXISTS traslado;

      DROP TRIGGER IF EXISTS trg_config_generador_updated ON config_generador;
      DROP FUNCTION IF EXISTS set_config_generador_actualizado_en();
      DROP TABLE IF EXISTS config_generador;
    `);
  }
}
