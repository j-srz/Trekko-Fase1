import {
  Body,
  Controller,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Rol } from '@trekko/contracts';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UsuarioActual } from '../../../common/decorators/usuario-actual.decorator';
import { ActualizarNegocioDto } from '../dto/actualizar-negocio.dto';
import { CrearNegocioDto } from '../dto/crear-negocio.dto';
import { NegocioDto } from '../dto/negocio.dto';
import { NegociosService } from '../services/negocios.service';

/** A-01: alta y edición de negocios por el equipo (solo admin). */
@ApiTags('anfitriones-admin')
@ApiBearerAuth()
@Controller('admin/negocios')
export class AdminNegociosController {
  constructor(private readonly negocios: NegociosService) {}

  @Post()
  @Roles(Rol.Admin)
  @ApiOperation({ summary: 'Da de alta un negocio (A-01)' })
  @ApiCreatedResponse({ type: NegocioDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  crear(
    @Body() dto: CrearNegocioDto,
    @UsuarioActual('id') adminId: string,
  ): Promise<NegocioDto> {
    return this.negocios.crear(dto, adminId);
  }

  @Patch(':id')
  @Roles(Rol.Admin)
  @ApiOperation({ summary: 'Edita un negocio (A-01)' })
  @ApiOkResponse({ type: NegocioDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: ActualizarNegocioDto,
    @UsuarioActual('id') adminId: string,
  ): Promise<NegocioDto> {
    return this.negocios.actualizar(id, dto, adminId);
  }
}
