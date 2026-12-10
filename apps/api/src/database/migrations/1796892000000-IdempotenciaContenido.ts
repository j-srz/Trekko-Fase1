import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * OLA-4-B2 — idempotencia de reseñas y aportes.
 *
 * El móvil guarda reseñas/aportes en `cola_sync` con un `opId` estable y los
 * reintenta al recuperar conexión. Para que el reenvío no duplique contenido,
 * `resena` y `aporte` reciben `op_id` con índice único parcial.
 *
 * Aditivo: las filas existentes quedan con `op_id = NULL` y no se tocan. El
 * `down` elimina los índices y las columnas.
 */
export class IdempotenciaContenido1796892000000 implements MigrationInterface {
  name = 'IdempotenciaContenido1796892000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE resena ADD COLUMN op_id uuid;
      CREATE UNIQUE INDEX uq_resena_op ON resena (op_id) WHERE op_id IS NOT NULL;

      ALTER TABLE aporte ADD COLUMN op_id uuid;
      CREATE UNIQUE INDEX uq_aporte_op ON aporte (op_id) WHERE op_id IS NOT NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS uq_aporte_op;
      ALTER TABLE aporte DROP COLUMN IF EXISTS op_id;

      DROP INDEX IF EXISTS uq_resena_op;
      ALTER TABLE resena DROP COLUMN IF EXISTS op_id;
    `);
  }
}
