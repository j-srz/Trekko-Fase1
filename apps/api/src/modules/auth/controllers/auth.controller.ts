import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { RespuestaAuth } from '@trekko/contracts';
import type { Request } from 'express';
import { LoginThrottleGuard } from '../../../common/guards/login-throttle.guard';
import { Publico } from '../../../common/decorators/publico.decorator';
import { LoginDto } from '../dto/login.dto';
import { RefreshDto } from '../dto/refresh.dto';
import { RegisterDto } from '../dto/register.dto';
import { RespuestaAuthDto } from '../dto/respuesta-auth.dto';
import { AuthService } from '../services/auth.service';
import type { ContextoSesion } from '../services/token.service';

/** Metadatos de la petición que se guardan con el refresh (sin secretos). */
function contextoDesde(peticion: Request): ContextoSesion {
  const userAgent = peticion.headers['user-agent'];

  return {
    ip: peticion.ip,
    userAgent: typeof userAgent === 'string' ? userAgent : undefined,
  };
}

/** E-01…E-04 (CONTRATO_API_REST §2 y §4.1). */
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Publico()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registro con correo y contraseña (E-01)' })
  @ApiResponse({ status: 201, type: RespuestaAuthDto })
  @ApiResponse({ status: 400, description: 'DATOS_INVALIDOS' })
  @ApiResponse({
    status: 409,
    description: 'CORREO_EN_USO (mensaje genérico)',
  })
  registrar(
    @Body() dto: RegisterDto,
    @Req() peticion: Request,
  ): Promise<RespuestaAuth> {
    return this.auth.registrar(
      {
        nombre: dto.nombre,
        correo: dto.correo,
        password: dto.password,
        aceptaAviso: true,
      },
      contextoDesde(peticion),
    );
  }

  @Publico()
  @UseGuards(LoginThrottleGuard)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Inicio de sesión (E-02)' })
  @ApiResponse({ status: 200, type: RespuestaAuthDto })
  @ApiResponse({ status: 401, description: 'CREDENCIALES_INVALIDAS' })
  @ApiResponse({ status: 403, description: 'CUENTA_SUSPENDIDA' })
  @ApiResponse({ status: 429, description: 'DEMASIADAS_PETICIONES' })
  login(
    @Body() dto: LoginDto,
    @Req() peticion: Request,
  ): Promise<RespuestaAuth> {
    return this.auth.login(dto, contextoDesde(peticion));
  }

  @Publico()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Rota el refresh token y emite un access nuevo (E-03)',
  })
  @ApiResponse({ status: 200, type: RespuestaAuthDto })
  @ApiResponse({ status: 401, description: 'NO_AUTENTICADO' })
  refrescar(
    @Body() dto: RefreshDto,
    @Req() peticion: Request,
  ): Promise<RespuestaAuth> {
    return this.auth.refrescar(dto, contextoDesde(peticion));
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoca la familia del refresh (E-04, idempotente)' })
  @ApiResponse({ status: 204, description: 'Sesión revocada.' })
  @ApiResponse({ status: 401, description: 'NO_AUTENTICADO' })
  async cerrarSesion(@Body() dto: RefreshDto): Promise<void> {
    await this.auth.cerrarSesion(dto);
  }
}
