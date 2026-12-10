import { ApiProperty } from '@nestjs/swagger';
import { PoiAdminDto } from './poi-admin.dto';

export class AdminPoiPaginaDto {
  @ApiProperty({ type: [PoiAdminDto] })
  data!: PoiAdminDto[];

  @ApiProperty({
    example: { page: 1, limit: 20, total: 130 },
  })
  meta!: { page: number; limit: number; total: number };
}
