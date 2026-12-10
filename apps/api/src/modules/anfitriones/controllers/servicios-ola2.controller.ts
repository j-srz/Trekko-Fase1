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
  type RespuestaPaginada,
  type Servicio,
} from '@trekko/contracts';
import { Publico } from '../../../common/decorators/publico.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import {
  UsuarioActual,
  type UsuarioAutenticado,
} from '../../../common/decorators/usuario-actual.decorator';
import { AuthService } from '../../auth';
import {
  ActualizarServicioDto,
  CrearServicioDto,
  ServicioDto,
  ServicioPaginaDto,
} from '../dto/ola2.dto';
import { ServiciosQueryDto } from '../dto/servicios.query.dto';
import { ServiciosService } from '../services/servicios.service';

/** E-49: servicios del prestador y listado público. */
@ApiTags('servicios')
@Controller('servicios')
export class ServiciosOla2Controller {
  constructor(
    private readonly servicios: ServiciosService,
    private readonly auth: AuthService,
  ) {}

  @Get()
  @Publico()
  @ApiOperation({
    summary: 'Lista servicios publicados; el dueño/admin ve borradores (E-49)',
  })
  @ApiOkResponse({ type: ServicioPaginaDto })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  async listar(
    @Query() filtros: ServiciosQueryDto,
    @Headers('authorization') autorizacion?: string,
  ): Promise<RespuestaPaginada<Servicio>> {
    const usuario = await this.auth.identificarOpcional(autorizacion);
    return this.servicios.listar({
      destinoId: filtros.destinoId,
      categoriaId: await this.servicios.resolverCategoriaId(
        filtros.categoria,
      ),
      clase: filtros.clase,
      lugarId: filtros.lugarId,
      prestadorId: filtros.prestadorId,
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
  @ApiOperation({ summary: 'Crea un servicio (E-49)' })
  @ApiCreatedResponse({ type: ServicioDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  crear(
    @Body() dto: CrearServicioDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<Servicio> {
    return this.servicios.crear(usuario, dto);
  }

  @Patch(':id')
  @Roles(Rol.Anfitrion)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Edita un servicio (E-49)' })
  @ApiOkResponse({ type: ServicioDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: ActualizarServicioDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<Servicio> {
    return this.servicios.actualizar(id, usuario, dto);
  }

  @Delete(':id')
  @Roles(Rol.Anfitrion)
  @HttpCode(204)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Elimina un servicio (E-49)' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  async eliminar(
    @Param('id') id: string,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<void> {
    await this.servicios.eliminar(id, usuario);
  }
}
