import {
  Body,
  Controller,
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
import { Rol } from '@trekko/contracts';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UsuarioActual } from '../../../common/decorators/usuario-actual.decorator';
import { ActualizarNegocioDto } from '../dto/actualizar-negocio.dto';
import { CrearNegocioDto } from '../dto/crear-negocio.dto';
import { NegocioDto } from '../dto/negocio.dto';
import { SuscripcionDto } from '../dto/suscripcion.dto';
import { NegociosService } from '../services/negocios.service';
import { SuscripcionesService } from '../services/suscripciones.service';

/**
 * A-01, A-03 y A-04: panel interno de negocios y suscripciones.
 * Todas las rutas exigen `@Roles('admin')` (BACK-05 §6).
 */
@ApiTags('anfitriones-admin')
@ApiBearerAuth()
@Controller('admin')
export class AdminNegociosController {
  constructor(
    private readonly negocios: NegociosService,
    private readonly suscripciones: SuscripcionesService,
  ) {}

  @Post('negocios')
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

  @Patch('negocios/:id')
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

  @Post('negocios/:id/suscripciones')
  @Roles(Rol.Admin)
  @ApiOperation({ summary: 'Crea una suscripción con enlace de pago (A-03)' })
  @ApiCreatedResponse({ type: SuscripcionDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiConflictResponse({ description: 'OPERACION_DUPLICADA' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  crearSuscripcion(
    @Param('id') id: string,
    @UsuarioActual('id') adminId: string,
  ): Promise<SuscripcionDto> {
    return this.suscripciones.crear(id, adminId);
  }

  @Post('suscripciones/:id/activar')
  @Roles(Rol.Admin)
  @HttpCode(200)
  @ApiOperation({
    summary: 'Confirma el pago y activa la suscripción (A-04)',
  })
  @ApiOkResponse({ type: SuscripcionDto })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiConflictResponse({ description: 'ESTADO_INVALIDO' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  activarSuscripcion(
    @Param('id') id: string,
    @UsuarioActual('id') adminId: string,
  ): Promise<SuscripcionDto> {
    return this.suscripciones.activar(id, adminId);
  }

  @Post('suscripciones/:id/cancelar')
  @Roles(Rol.Admin)
  @HttpCode(200)
  @ApiOperation({ summary: 'Cancela una suscripción (A-04)' })
  @ApiOkResponse({ type: SuscripcionDto })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiConflictResponse({ description: 'ESTADO_INVALIDO' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  cancelarSuscripcion(
    @Param('id') id: string,
    @UsuarioActual('id') adminId: string,
  ): Promise<SuscripcionDto> {
    return this.suscripciones.cancelar(id, adminId);
  }
}
