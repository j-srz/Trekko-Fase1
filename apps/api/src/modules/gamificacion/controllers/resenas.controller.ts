import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Resena } from '@trekko/contracts';
import {
  UsuarioActual,
  type UsuarioAutenticado,
} from '../../../common/decorators/usuario-actual.decorator';
import { CrearResenaDto, ResenaDto } from '../dto/reputacion.dto';
import { ResenasService } from '../services/resenas.service';

/** E-31: reseñas verificadas o semilla. */
@ApiTags('resenas')
@ApiBearerAuth()
@Controller('resenas')
export class ResenasController {
  constructor(private readonly resenas: ResenasService) {}

  @Post()
  @ApiOperation({
    summary: 'Crea una reseña; las semilla solo las crea un admin',
  })
  @ApiCreatedResponse({ type: ResenaDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiConflictResponse({ description: 'OPERACION_DUPLICADA' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  crear(
    @Body() dto: CrearResenaDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<Resena> {
    return this.resenas.crear(usuario, dto);
  }
}
