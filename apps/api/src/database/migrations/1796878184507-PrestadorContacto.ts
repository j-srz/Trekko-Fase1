import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * OLA-2-B1 — Prestador y contacto heredado.
 *
 * - `prestador` separa a la persona/empresa que ofrece servicios del
 *   establecimiento (`negocio`). Puede existir sin negocio (guías, tours).
 * - `negocio.prestador_id` es nullable: los negocios existentes quedan sin
 *   prestador asignado hasta que se vinculen (backfill explícito).
 * - El contacto se resuelve por niveles `ficha → negocio → prestador`; en B1
 *   solo está disponible el tramo `negocio → poi` (la tabla `ficha` es B2).
 *
 * `prestador.actualizado_en` usa su propio trigger porque
 * `set_updated_at()` de la migración Base escribe `NEW.updated_at`.
 */
export class PrestadorContacto1796878184507 implements MigrationInterface {
  name = 'PrestadorContacto1796878184507';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE prestador (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        usuario_id uuid REFERENCES usuario(id) ON DELETE SET NULL,
        tipo text NOT NULL
          CHECK (tipo IN ('persona','empresa','cooperativa')),
        nombre text NOT NULL CHECK (btrim(nombre) <> ''),
        descripcion text,
        telefono text,
        whatsapp text,
        correo_contacto text,
        sitio_web text,
        instagram text,
        idiomas text[] NOT NULL DEFAULT '{}'::text[],
        verificado boolean NOT NULL DEFAULT false,
        estado text NOT NULL DEFAULT 'activo'
          CHECK (estado IN ('activo','suspendido')),
        creado_en timestamptz NOT NULL DEFAULT now(),
        actualizado_en timestamptz NOT NULL DEFAULT now()
      );

      CREATE INDEX idx_prestador_usuario ON prestador (usuario_id);

      CREATE OR REPLACE FUNCTION set_prestador_actualizado_en()
      RETURNS trigger AS $$
      BEGIN
        NEW.actualizado_en = now();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      CREATE TRIGGER trg_prestador_updated
      BEFORE UPDATE ON prestador
      FOR EACH ROW EXECUTE FUNCTION set_prestador_actualizado_en();

      ALTER TABLE negocio
        ADD COLUMN prestador_id uuid
          REFERENCES prestador(id) ON DELETE SET NULL;

      CREATE INDEX idx_negocio_prestador ON negocio (prestador_id);

      -- Backfill explícito: ningún negocio existente se asigna solo.
      UPDATE negocio SET prestador_id = NULL WHERE prestador_id IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Orden inverso: primero la FK/columna de negocio y después la tabla.
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_negocio_prestador;
      ALTER TABLE negocio DROP COLUMN IF EXISTS prestador_id;

      DROP TRIGGER IF EXISTS trg_prestador_updated ON prestador;
      DROP FUNCTION IF EXISTS set_prestador_actualizado_en();

      DROP INDEX IF EXISTS idx_prestador_usuario;
      DROP TABLE IF EXISTS prestador;
    `);
  }
}
