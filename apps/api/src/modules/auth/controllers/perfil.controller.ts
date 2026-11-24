import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UsuarioActual } from '../../../common/decorators/usuario-actual.decorator';
import { ActualizarPerfilDto } from '../dto/actualizar-perfil.dto';
import { CambiarModoDto } from '../dto/cambiar-modo.dto';
import { UsuarioPublicoDto } from '../dto/usuario-publico.dto';
import { AuthService } from '../services/auth.service';

/** E-05…E-07: perfil del usuario autenticado. */
@ApiTags('perfil')
@ApiBearerAuth()
@Controller('perfil')
export class PerfilController {
  constructor(private readonly auth: AuthService) {}

  @Get()
  @ApiOperation({ summary: 'Perfil del usuario autenticado (E-05)' })
  @ApiResponse({ status: 200, type: UsuarioPublicoDto })
  @ApiResponse({ status: 401, description: 'NO_AUTENTICADO' })
  obtener(@UsuarioActual('id') usuarioId: string): Promise<UsuarioPublicoDto> {
    return this.auth.obtenerPerfil(usuarioId);
  }

  @Patch()
  @ApiOperation({ summary: 'Actualiza el nombre visible (E-06)' })
  @ApiResponse({ status: 200, type: UsuarioPublicoDto })
  @ApiResponse({ status: 400, description: 'DATOS_INVALIDOS' })
  @ApiResponse({ status: 401, description: 'NO_AUTENTICADO' })
  actualizar(
    @UsuarioActual('id') usuarioId: string,
    @Body() dto: ActualizarPerfilDto,
  ): Promise<UsuarioPublicoDto> {
    return this.auth.actualizarPerfil(usuarioId, dto);
  }

  @Post('modo')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cambia el modo activo a un rol poseído (E-07)' })
  @ApiResponse({ status: 200, type: UsuarioPublicoDto })
  @ApiResponse({ status: 400, description: 'DATOS_INVALIDOS' })
  @ApiResponse({ status: 401, description: 'NO_AUTENTICADO' })
  @ApiResponse({
    status: 403,
    description: 'SIN_PERMISO (el rol no está entre los poseídos)',
  })
  cambiarModo(
    @UsuarioActual('id') usuarioId: string,
    @Body() dto: CambiarModoDto,
  ): Promise<UsuarioPublicoDto> {
    return this.auth.cambiarModo(usuarioId, dto);
  }
}
