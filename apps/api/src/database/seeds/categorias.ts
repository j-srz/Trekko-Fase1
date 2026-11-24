import type { EntityManager } from 'typeorm';

/**
 * DB-03 — Categorías de Fase 1 (§4).
 * `tipo_gasto` debe pertenecer al CHECK `ck_categoria_tipo_gasto` del DDL (DB-02).
 * No se fija `icono`: la spec no define valores y FRONT-04 decidirá su formato.
 */
export interface CategoriaSeed {
  slug: string;
  nombre: string;
  tipoGasto: 'comida' | 'hospedaje' | 'acceso' | 'compra' | 'actividad' | 'otro';
}

export const CATEGORIAS_F1: readonly CategoriaSeed[] = [
  { slug: 'restaurante', nombre: 'Restaurantes', tipoGasto: 'comida' },
  { slug: 'hospedaje', nombre: 'Hospedaje', tipoGasto: 'hospedaje' },
  { slug: 'artesania', nombre: 'Artesanías', tipoGasto: 'compra' },
  { slug: 'atractivo', nombre: 'Atractivos y cultura', tipoGasto: 'acceso' },
  { slug: 'aventura', nombre: 'Aventura', tipoGasto: 'actividad' },
  { slug: 'guia', nombre: 'Guías', tipoGasto: 'actividad' },
];

/**
 * Inserta/actualiza las 6 categorías. Idempotente por `slug` (UNIQUE del DDL):
 * si cambia el nombre o el tipo de gasto en este archivo, el seed lo refleja.
 */
export async function sembrarCategorias(
  manager: EntityManager,
  categorias: readonly CategoriaSeed[] = CATEGORIAS_F1,
): Promise<void> {
  for (const categoria of categorias) {
    await manager.query(
      `
        INSERT INTO categoria (slug, nombre, tipo_gasto)
        VALUES ($1, $2, $3)
        ON CONFLICT (slug) DO UPDATE
          SET nombre = EXCLUDED.nombre,
              tipo_gasto = EXCLUDED.tipo_gasto
      `,
      [categoria.slug, categoria.nombre, categoria.tipoGasto],
    );
  }
}
