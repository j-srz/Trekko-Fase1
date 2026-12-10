import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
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
import {
  Rol,
  type ItinerarioGuardado,
  type Ruta,
  type RespuestaPaginada,
} from '@trekko/contracts';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UsuarioActual } from '../../../common/decorators/usuario-actual.decorator';
import type { UsuarioAutenticado } from '../../../common/decorators/usuario-actual.decorator';
import { ActualizarRutaDto } from '../dto/actualizar-ruta.dto';
import { CopiarRutaDto } from '../dto/copiar-ruta.dto';
import { CreateRutaDto } from '../dto/create-ruta.dto';
import {
  DerivarRutaDto,
  RutaDerivadaDto,
} from '../dto/derivar-ruta.dto';
import { ItinerarioGuardadoDto } from '../dto/itinerario.dto';
import { RutaDto, RutaPaginaDto } from '../dto/ruta.dto';
import { RutasQueryDto } from '../dto/rutas.query.dto';
import { RutasService, type RutaDerivada } from '../services/rutas.service';

/** E-15…E-19: rutas y copia a itinerario. */
@ApiTags('rutas')
@ApiBearerAuth()
@Controller('rutas')
export class RutasController {
  constructor(private readonly rutas: RutasService) {}

  @Post()
  @Roles(Rol.Creador)
  @ApiOperation({ summary: 'Crea una ruta en borrador (E-16)' })
  @ApiCreatedResponse({ type: RutaDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  crear(
    @Body() dto: CreateRutaDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<Ruta> {
    return this.rutas.crear(usuario, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lista rutas publicadas (E-15)' })
  @ApiOkResponse({ type: RutaPaginaDto })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  listar(
    @Query() filtros: RutasQueryDto,
  ): Promise<RespuestaPaginada<Ruta>> {
    return this.rutas.listar(filtros);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Ruta publicada o propia en cualquier estado (E-15)',
  })
  @ApiOkResponse({ type: RutaDto })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  obtener(
    @Param('id') id: string,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<Ruta> {
    return this.rutas.obtener(id, usuario);
  }

  @Patch(':id')
  @Roles(Rol.Creador)
  @ApiOperation({ summary: 'Edita una ruta en borrador (E-17)' })
  @ApiOkResponse({ type: RutaDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiConflictResponse({ description: 'ESTADO_INVALIDO' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: ActualizarRutaDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<Ruta> {
    return this.rutas.actualizar(id, usuario, dto);
  }

  @Post(':id/publicar')
  @Roles(Rol.Creador)
  @HttpCode(200)
  @ApiOperation({ summary: 'Valida y publica una ruta (E-18)' })
  @ApiOkResponse({ type: RutaDto })
  @ApiBadRequestResponse({ description: 'RUTA_INVALIDA con detalles' })
  @ApiConflictResponse({ description: 'ESTADO_INVALIDO' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  publicar(
    @Param('id') id: string,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<Ruta> {
    return this.rutas.publicar(id, usuario);
  }

  @Post(':id/copiar')
  @ApiOperation({ summary: 'Crea un itinerario desde una ruta (E-19)' })
  @ApiCreatedResponse({ type: ItinerarioGuardadoDto })
  @ApiOkResponse({
    type: ItinerarioGuardadoDto,
    description: 'Reintento idempotente por opId',
  })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  copiar(
    @Param('id') id: string,
    @Body() dto: CopiarRutaDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<ItinerarioGuardado> {
    return this.rutas.copiar(id, usuario, dto);
  }

  @Post(':id/derivar')
  @ApiOperation({
    summary: 'Deriva una ruta nueva con atribución (E-53)',
  })
  @ApiCreatedResponse({ type: RutaDerivadaDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  derivar(
    @Param('id') id: string,
    @Body() dto: DerivarRutaDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<RutaDerivada> {
    return this.rutas.derivar(id, usuario, dto.titulo);
  }
}
