import { PartialType } from '@nestjs/swagger';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { CrearPoiAdminDto } from './crear-poi-admin.dto';

/** PATCH /admin/pois/:id (A-02); todos los campos opcionales. */
export class ActualizarPoiAdminDto extends PartialType(CrearPoiAdminDto) {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
