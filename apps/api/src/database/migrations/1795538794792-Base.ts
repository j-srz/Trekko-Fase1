import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Base1795538794792 implements MigrationInterface {
  name = 'Base1795538794792';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE EXTENSION IF NOT EXISTS postgis;
      CREATE EXTENSION IF NOT EXISTS pgcrypto;
      CREATE EXTENSION IF NOT EXISTS citext;
      CREATE EXTENSION IF NOT EXISTS pg_trgm;

      CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
      BEGIN
        NEW.updated_at = now();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      CREATE TYPE rol_usuario        AS ENUM ('explorador','creador','anfitrion','institucional','admin');
      CREATE TYPE estado_cuenta      AS ENUM ('activa','suspendida','bloqueada');
      CREATE TYPE tipo_ruta          AS ENUM ('original','comunitaria');
      CREATE TYPE estado_ruta        AS ENUM ('borrador','validada','publicada');
      CREATE TYPE plan_suscripcion   AS ENUM ('gratuito','premium');
      CREATE TYPE estado_suscripcion AS ENUM ('pendiente','activa','vencida','cancelada');
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Orden inverso al `up`. Sin CASCADE: si algo depende, la migración falla
    // de forma visible en lugar de borrar objetos inesperados.
    await queryRunner.query(`
      DROP TYPE IF EXISTS estado_suscripcion;
      DROP TYPE IF EXISTS plan_suscripcion;
      DROP TYPE IF EXISTS estado_ruta;
      DROP TYPE IF EXISTS tipo_ruta;
      DROP TYPE IF EXISTS estado_cuenta;
      DROP TYPE IF EXISTS rol_usuario;

      DROP FUNCTION IF EXISTS set_updated_at();

      DROP EXTENSION IF EXISTS pg_trgm;
      DROP EXTENSION IF EXISTS citext;
      DROP EXTENSION IF EXISTS pgcrypto;
    `);
    // postgis se conserva: lo instala el initdb del contenedor y puede ser
    // usado por otras bases del mismo clúster (decisión DB-01).
  }
}
