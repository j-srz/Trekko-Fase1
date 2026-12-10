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
import { AdminUsuariosPaginaDto } from '../dto/admin-usuarios-pagina.dto';
import { AdminUsuariosQueryDto } from '../dto/admin-usuarios.query.dto';
import { UsuariosService } from '../services/usuarios.service';

@ApiTags('admin-usuarios')
@ApiBearerAuth()
@Controller('admin/usuarios')
export class AdminUsuariosController {
  constructor(private readonly usuarios: UsuariosService) {}

  @Get()
  @Roles(Rol.Admin)
  @ApiOperation({ summary: 'Lista cuentas para el panel administrativo' })
  @ApiOkResponse({ type: AdminUsuariosPaginaDto })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  listar(@Query() filtros: AdminUsuariosQueryDto) {
    return this.usuarios.listarAdmin(filtros);
  }
}
