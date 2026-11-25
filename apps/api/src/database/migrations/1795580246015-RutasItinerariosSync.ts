import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * DB-04 — Rutas, itinerarios guardados y registro de sync (Fase 1).
 * DDL copiado tal cual de `docs/specs/DB/DB-04_Rutas_Itinerarios_Sync.md` §4:
 * no renombrar columnas, checks, índices ni triggers.
 *
 * `tipo_ruta` y `estado_ruta` ya existen desde DB-01; este paso NO los toca
 * (criterio §6: sin valores de las etapas 5–7 del ciclo de vida).
 */
export class RutasItinerariosSync1795580246015 implements MigrationInterface {
  name = 'RutasItinerariosSync1795580246015';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE ruta (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        autor_id uuid NOT NULL REFERENCES usuario(id),
        tipo tipo_ruta NOT NULL,
        estado estado_ruta NOT NULL DEFAULT 'borrador',
        titulo varchar(120) NOT NULL,
        descripcion text,
        municipio_id smallint NOT NULL REFERENCES municipio(id),
        costo_estimado numeric(10,2) NOT NULL DEFAULT 0,
        duracion_min integer NOT NULL DEFAULT 0,
        usos integer NOT NULL DEFAULT 0,
        guardados integer NOT NULL DEFAULT 0,
        publicada_en timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT ck_ruta_publicada CHECK (estado <> 'publicada' OR publicada_en IS NOT NULL),
        CONSTRAINT ck_ruta_costo CHECK (costo_estimado >= 0)
      );

      CREATE INDEX idx_ruta_estado_tipo ON ruta (estado, tipo);
      CREATE INDEX idx_ruta_autor ON ruta (autor_id);
      CREATE INDEX idx_ruta_municipio ON ruta (municipio_id);
      CREATE TRIGGER trg_ruta_updated BEFORE UPDATE ON ruta FOR EACH ROW EXECUTE FUNCTION set_updated_at();

      CREATE TABLE ruta_poi (
        ruta_id uuid NOT NULL REFERENCES ruta(id) ON DELETE CASCADE,
        poi_id uuid NOT NULL REFERENCES poi(id) ON DELETE RESTRICT,
        orden smallint NOT NULL,
        duracion_visita_min smallint NOT NULL,
        PRIMARY KEY (ruta_id, poi_id),
        CONSTRAINT ck_ruta_poi_orden CHECK (orden > 0),
        CONSTRAINT ck_ruta_poi_duracion CHECK (duracion_visita_min BETWEEN 5 AND 480),
        CONSTRAINT uq_ruta_poi_orden UNIQUE (ruta_id, orden) DEFERRABLE INITIALLY DEFERRED
      );

      CREATE TABLE itinerario (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        usuario_id uuid NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
        titulo varchar(120),
        municipio_id smallint NOT NULL REFERENCES municipio(id),
        fecha_viaje date NOT NULL,
        presupuesto_mxn numeric(10,2) NOT NULL,
        duracion_solicitada_min integer NOT NULL,
        intereses text[] NOT NULL DEFAULT '{}',
        parametros jsonb NOT NULL,
        costo_total numeric(10,2) NOT NULL,
        duracion_total_min integer NOT NULL,
        desglose jsonb NOT NULL,
        advertencias jsonb NOT NULL DEFAULT '[]'::jsonb,
        origen_ruta_id uuid REFERENCES ruta(id) ON DELETE SET NULL,
        op_id uuid,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz
      );

      CREATE UNIQUE INDEX uq_itinerario_usuario_op ON itinerario (usuario_id, op_id) WHERE op_id IS NOT NULL;
      CREATE INDEX idx_itinerario_usuario ON itinerario (usuario_id, created_at DESC) WHERE deleted_at IS NULL;
      CREATE TRIGGER trg_itinerario_updated BEFORE UPDATE ON itinerario FOR EACH ROW EXECUTE FUNCTION set_updated_at();

      CREATE TABLE itinerario_parada (
        itinerario_id uuid NOT NULL REFERENCES itinerario(id) ON DELETE CASCADE,
        dia smallint NOT NULL DEFAULT 1,
        orden smallint NOT NULL,
        poi_id uuid NOT NULL REFERENCES poi(id),
        hora_llegada time NOT NULL,
        duracion_visita_min smallint NOT NULL,
        costo numeric(10,2) NOT NULL DEFAULT 0,
        traslado_km numeric(6,2),
        traslado_min smallint,
        traslado_costo numeric(10,2),
        PRIMARY KEY (itinerario_id, dia, orden)
      );

      CREATE TABLE sync_operacion (
        op_id uuid PRIMARY KEY,
        usuario_id uuid NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
        tipo text NOT NULL,
        estado text NOT NULL,
        resultado jsonb,
        motivo_rechazo text,
        ocurrido_en timestamptz,
        recibido_en timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT ck_sync_operacion_estado CHECK (estado IN ('ok','rechazada'))
      );

      CREATE INDEX idx_sync_operacion_usuario ON sync_operacion (usuario_id, recibido_en DESC);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Orden inverso de dependencias. Sin CASCADE: si algo depende, la migración
    // falla de forma visible en lugar de borrar objetos inesperados.
    await queryRunner.query(`
      DROP TABLE sync_operacion;
      DROP TABLE itinerario_parada;
      DROP TABLE itinerario;
      DROP TABLE ruta_poi;
      DROP TABLE ruta;
    `);
  }
}
