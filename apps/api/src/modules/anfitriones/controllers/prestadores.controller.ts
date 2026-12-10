import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Param,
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
import { Rol, type PrestadorDetalle } from '@trekko/contracts';
import { Publico } from '../../../common/decorators/publico.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UsuarioActual } from '../../../common/decorators/usuario-actual.decorator';
import {
  ActualizarPrestadorDto,
  CrearPrestadorDto,
  PrestadorDetalleDto,
  PrestadorPropioDto,
} from '../dto/prestador.dto';
import { ServiciosService } from '../services/servicios.service';
import { PrestadoresService } from '../services/prestadores.service';
import {
  aPrestadorPropio,
  aPrestadorPublico,
} from '../services/presentacion-ola2';

/** E-47 y E-56: alta, perfil propio y perfil público del prestador. */
@ApiTags('prestadores')
@ApiBearerAuth()
@Controller('prestadores')
export class PrestadoresController {
  constructor(
    private readonly prestadores: PrestadoresService,
    private readonly servicios: ServiciosService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Registra el prestador de la cuenta (E-47)' })
  @ApiCreatedResponse({ type: PrestadorPropioDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiConflictResponse({ description: 'OPERACION_DUPLICADA' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  async crear(
    @Body() dto: CrearPrestadorDto,
    @UsuarioActual('id') usuarioId: string,
  ): Promise<PrestadorPropioDto> {
    const fila = await this.prestadores.crearParaUsuario(usuarioId, {
      tipo: dto.tipo,
      nombre: dto.nombre.trim(),
      descripcion: dto.descripcion ?? null,
      telefono: dto.telefono ?? null,
      whatsapp: dto.whatsapp ?? null,
      correoContacto: dto.correoContacto ?? null,
      sitioWeb: dto.sitioWeb ?? null,
      instagram: dto.instagram ?? null,
      idiomas: dto.idiomas ?? [],
    });
    return aPrestadorPropio(fila);
  }

  @Get('mio')
  @Roles(Rol.Anfitrion)
  @ApiOperation({ summary: 'Perfil del prestador propio (E-47)' })
  @ApiOkResponse({ type: PrestadorPropioDto })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  async mio(
    @UsuarioActual('id') usuarioId: string,
  ): Promise<PrestadorPropioDto> {
    return aPrestadorPropio(await this.prestadores.obtenerMio(usuarioId));
  }

  @Patch('mio')
  @Roles(Rol.Anfitrion)
  @ApiOperation({ summary: 'Edita el perfil del prestador propio (E-47)' })
  @ApiOkResponse({ type: PrestadorPropioDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  async actualizarMio(
    @Body() dto: ActualizarPrestadorDto,
    @UsuarioActual('id') usuarioId: string,
  ): Promise<PrestadorPropioDto> {
    return aPrestadorPropio(
      await this.prestadores.actualizarMio(usuarioId, {
        tipo: dto.tipo,
        nombre: dto.nombre?.trim(),
        descripcion: dto.descripcion,
        telefono: dto.telefono,
        whatsapp: dto.whatsapp,
        correoContacto: dto.correoContacto,
        sitioWeb: dto.sitioWeb,
        instagram: dto.instagram,
        idiomas: dto.idiomas,
      }),
    );
  }

  @Get(':id')
  @Publico()
  @ApiOperation({
    summary: 'Perfil público del prestador y servicios publicados (E-56)',
  })
  @ApiOkResponse({ type: PrestadorDetalleDto })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  async obtener(@Param('id') id: string): Promise<PrestadorDetalle> {
    const fila = await this.prestadores.obtener(id);
    const activo = fila.estado === 'activo';
    return {
      ...aPrestadorPublico(fila, !activo),
      servicios: activo
        ? await this.servicios.listarResumenesPublicadosDePrestador(fila.id)
        : [],
    };
  }
}
