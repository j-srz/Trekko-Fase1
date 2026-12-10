import {
  Body,
  Controller,
  Get,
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
import { Rol, type Lugar, type NegocioPropio } from '@trekko/contracts';
import { Roles } from '../../../common/decorators/roles.decorator';
import {
  UsuarioActual,
  type UsuarioAutenticado,
} from '../../../common/decorators/usuario-actual.decorator';
import { CrearNegocioPropioDto } from '../dto/crear-negocio-propio.dto';
import { NegocioDto, NegocioPropioDto } from '../dto/negocio.dto';
import { ActualizarLugarDto, CrearLugarDto, LugarDto } from '../dto/ola2.dto';
import { LugaresService } from '../services/lugares.service';
import { NegociosService } from '../services/negocios.service';

/** E-48: negocio y lugares del prestador. */
@ApiTags('negocios-prestador')
@ApiBearerAuth()
@Controller()
export class NegociosOla2Controller {
  constructor(
    private readonly negocios: NegociosService,
    private readonly lugares: LugaresService,
  ) {}

  @Get('negocios/mio')
  @Roles(Rol.Anfitrion)
  @ApiOperation({ summary: 'Lista los negocios del prestador (B5 móvil)' })
  @ApiOkResponse({ type: [NegocioPropioDto] })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  listarPropios(
    @UsuarioActual('id') usuarioId: string,
  ): Promise<NegocioPropio[]> {
    return this.negocios.listarPropios(usuarioId);
  }

  @Get('negocios/:id/lugares')
  @Roles(Rol.Anfitrion)
  @ApiOperation({ summary: 'Lista los lugares del negocio (B5 móvil)' })
  @ApiOkResponse({ type: [LugarDto] })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  listarLugares(
    @Param('id') negocioId: string,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<Lugar[]> {
    return this.lugares.listarDeNegocio(negocioId, usuario);
  }

  @Post('negocios')
  @Roles(Rol.Anfitrion)
  @ApiOperation({ summary: 'Crea el negocio del prestador (E-48)' })
  @ApiCreatedResponse({ type: NegocioDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  crearNegocio(
    @Body() dto: CrearNegocioPropioDto,
    @UsuarioActual('id') usuarioId: string,
  ): Promise<NegocioDto> {
    return this.negocios.crearPropio(usuarioId, dto);
  }

  @Post('negocios/:id/lugares')
  @Roles(Rol.Anfitrion)
  @ApiOperation({ summary: 'Crea un lugar del negocio (E-48)' })
  @ApiCreatedResponse({ type: LugarDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  crearLugar(
    @Param('id') negocioId: string,
    @Body() dto: CrearLugarDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<Lugar> {
    return this.lugares.crear(negocioId, usuario, dto);
  }

  @Patch('lugares/:id')
  @Roles(Rol.Anfitrion)
  @ApiOperation({ summary: 'Edita un lugar (ficha + poi)' })
  @ApiOkResponse({ type: LugarDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  actualizarLugar(
    @Param('id') id: string,
    @Body() dto: ActualizarLugarDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<Lugar> {
    return this.lugares.actualizar(id, usuario, dto);
  }
}
