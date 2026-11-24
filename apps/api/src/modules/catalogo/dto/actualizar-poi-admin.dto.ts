import { PartialType } from '@nestjs/swagger';
import { CrearPoiAdminDto } from './crear-poi-admin.dto';

/** PATCH /admin/pois/:id (A-02); todos los campos opcionales. */
export class ActualizarPoiAdminDto extends PartialType(CrearPoiAdminDto) {}
