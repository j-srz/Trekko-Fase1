import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import type { RespuestaPaginada } from '@trekko/contracts';

/**
 * DTO de paginación estándar (01 §4):
 * `page` ≥ 1 (def. 1) y `limit` 1–50 (def. 20), como query params.
 */
export class PaginacionDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 20;
}

/**
 * Helper de lista paginada: `{ data, meta: { page, limit, total } }`
 * (CONTRATO_API_REST, convenciones generales).
 */
export function respuestaPaginada<T>(
  data: T[],
  meta: { page: number; limit: number; total: number },
): RespuestaPaginada<T> {
  return { data, meta };
}
