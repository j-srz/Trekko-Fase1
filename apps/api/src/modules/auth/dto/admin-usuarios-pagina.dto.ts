import { ApiProperty } from '@nestjs/swagger';
import { AdminUsuarioDto } from './admin-usuario.dto';

export class AdminUsuariosPaginaDto {
  @ApiProperty({ type: [AdminUsuarioDto] })
  data!: AdminUsuarioDto[];

  @ApiProperty({
    example: { page: 1, limit: 20, total: 130 },
  })
  meta!: { page: number; limit: number; total: number };
}
