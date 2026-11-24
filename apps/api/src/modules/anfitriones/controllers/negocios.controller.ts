import { Body, Controller, Param, Patch } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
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
import { ActualizarNegocioPropioDto } from '../dto/actualizar-negocio-propio.dto';
import { NegocioDto } from '../dto/negocio.dto';
import { NegociosService } from '../services/negocios.service';

/** E-21: el anfitrión dueño actualiza el nombre y el contacto de su negocio. */
@ApiTags('negocios')
@ApiBearerAuth()
@Controller('negocios')
export class NegociosController {
  constructor(private readonly negocios: NegociosService) {}

  @Patch(':id')
  @Roles(Rol.Anfitrion)
  @ApiOperation({ summary: 'Edita el negocio propio (E-21)' })
  @ApiOkResponse({ type: NegocioDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: ActualizarNegocioPropioDto,
    @UsuarioActual('id') usuarioId: string,
  ): Promise<NegocioDto> {
    return this.negocios.actualizarPropio(id, usuarioId, dto);
  }
}
