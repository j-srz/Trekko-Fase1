import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Rol } from '@trekko/contracts';
import { Roles } from '../../../common/decorators/roles.decorator';
import { PaginacionDto } from '../../../common/dto/paginacion.dto';
import { AdminItinerariosPaginaDto } from '../dto/admin-itinerarios-pagina.dto';
import { ItinerariosService } from '../services/itinerarios.service';

@ApiTags('admin-itinerarios')
@ApiBearerAuth()
@Controller('admin/itinerarios')
export class AdminItinerariosController {
  constructor(private readonly itinerarios: ItinerariosService) {}

  @Get()
  @Roles(Rol.Admin)
  @ApiOperation({ summary: 'Lista itinerarios no eliminados para admin' })
  @ApiOkResponse({ type: AdminItinerariosPaginaDto })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  listar(@Query() paginacion: PaginacionDto) {
    return this.itinerarios.listarAdmin(
      paginacion.page,
      paginacion.limit,
    );
  }
}
