import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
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
import {
  Rol,
  type Actividad,
  type RespuestaPaginada,
} from '@trekko/contracts';
import { Publico } from '../../../common/decorators/publico.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import {
  UsuarioActual,
  type UsuarioAutenticado,
} from '../../../common/decorators/usuario-actual.decorator';
import { AuthService } from '../../auth';
import {
  ActividadDto,
  ActividadPaginaDto,
  ActualizarActividadDto,
  CrearActividadDto,
} from '../dto/ola2.dto';
import { ActividadesQueryDto } from '../dto/servicios.query.dto';
import { ActividadesService } from '../services/actividades.service';

/** E-50: actividades. */
@ApiTags('actividades')
@Controller('actividades')
export class ActividadesOla2Controller {
  constructor(
    private readonly actividades: ActividadesService,
    private readonly auth: AuthService,
  ) {}

  @Get()
  @Publico()
  @ApiOperation({
    summary:
      'Lista actividades publicadas; el dueño/admin ve borradores (E-50)',
  })
  @ApiOkResponse({ type: ActividadPaginaDto })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  async listar(
    @Query() filtros: ActividadesQueryDto,
    @Headers('authorization') autorizacion?: string,
  ): Promise<RespuestaPaginada<Actividad>> {
    const usuario = await this.auth.identificarOpcional(autorizacion);
    return this.actividades.listar({
      destinoId: filtros.destinoId,
      categoriaId: await this.actividades.resolverCategoriaId(
        filtros.categoria,
      ),
      modo: filtros.modo,
      lugarId: filtros.lugarId,
      q: filtros.q,
      page: filtros.page,
      limit: filtros.limit,
      usuarioId: usuario?.id ?? null,
      esAdmin: usuario?.roles.includes(Rol.Admin) ?? false,
    });
  }

  @Post()
  @Roles(Rol.Anfitrion)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crea una actividad (E-50)' })
  @ApiCreatedResponse({ type: ActividadDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  crear(
    @Body() dto: CrearActividadDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<Actividad> {
    return this.actividades.crear(usuario, dto);
  }

  @Patch(':id')
  @Roles(Rol.Anfitrion)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Edita una actividad (E-50)' })
  @ApiOkResponse({ type: ActividadDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: ActualizarActividadDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<Actividad> {
    return this.actividades.actualizar(id, usuario, dto);
  }

  @Delete(':id')
  @Roles(Rol.Anfitrion)
  @HttpCode(204)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Elimina una actividad (E-50)' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  async eliminar(
    @Param('id') id: string,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<void> {
    await this.actividades.eliminar(id, usuario);
  }
}
