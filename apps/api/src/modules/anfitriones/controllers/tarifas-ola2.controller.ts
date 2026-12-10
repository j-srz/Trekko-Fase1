import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Rol, type Tarifa } from '@trekko/contracts';
import { Publico } from '../../../common/decorators/publico.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import {
  UsuarioActual,
  type UsuarioAutenticado,
} from '../../../common/decorators/usuario-actual.decorator';
import {
  ActualizarTarifaDto,
  CrearTarifaDto,
  TarifaDto,
} from '../dto/ola2.dto';
import { TarifasService } from '../services/tarifas.service';

/** E-51: tarifas por ficha. */
@ApiTags('tarifas')
@Controller()
export class TarifasOla2Controller {
  constructor(private readonly tarifas: TarifasService) {}

  @Get('fichas/:id/tarifas')
  @Publico()
  @ApiOperation({ summary: 'Lista las tarifas de una ficha (E-51)' })
  @ApiOkResponse({ type: [TarifaDto] })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  listar(@Param('id') fichaId: string): Promise<Tarifa[]> {
    return this.tarifas.listar(fichaId);
  }

  @Post('fichas/:id/tarifas')
  @Roles(Rol.Anfitrion)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crea una tarifa (E-51)' })
  @ApiCreatedResponse({ type: TarifaDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiConflictResponse({ description: 'OPERACION_DUPLICADA' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  crear(
    @Param('id') fichaId: string,
    @Body() dto: CrearTarifaDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<Tarifa> {
    return this.tarifas.crear(fichaId, usuario, dto);
  }

  @Patch('tarifas/:id')
  @Roles(Rol.Anfitrion)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Edita una tarifa (E-51)' })
  @ApiOkResponse({ type: TarifaDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiConflictResponse({ description: 'OPERACION_DUPLICADA' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: ActualizarTarifaDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<Tarifa> {
    return this.tarifas.actualizar(id, usuario, dto);
  }

  @Delete('tarifas/:id')
  @Roles(Rol.Anfitrion)
  @HttpCode(204)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Elimina una tarifa (E-51)' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  async eliminar(
    @Param('id') id: string,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<void> {
    await this.tarifas.eliminar(id, usuario);
  }
}
