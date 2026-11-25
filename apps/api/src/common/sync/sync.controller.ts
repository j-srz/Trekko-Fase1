import {
  Body,
  Controller,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { RespuestaSync } from '@trekko/contracts';
import { UsuarioActual } from '../decorators/usuario-actual.decorator';
import { RespuestaSyncDto, SyncRequestDto } from './dto/sync-request.dto';
import { SyncService } from './sync.service';
import { SyncThrottleGuard } from './sync-throttle.guard';

/**
 * E-20 `POST /sync` (BACK-06): recibe operaciones hechas sin conexión y
 * responde un resultado por operación. Siempre 200 si el lote es válido,
 * aunque haya rechazos individuales.
 */
@ApiTags('sync')
@ApiBearerAuth()
@Controller('sync')
export class SyncController {
  constructor(private readonly sync: SyncService) {}

  @Post()
  @HttpCode(200)
  @UseGuards(SyncThrottleGuard)
  @ApiOperation({
    summary: 'Sincroniza operaciones offline de forma idempotente (E-20)',
  })
  @ApiOkResponse({ type: RespuestaSyncDto })
  @ApiBadRequestResponse({
    description: 'DATOS_INVALIDOS (lote vacío, > 100 operaciones o mal formado)',
  })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  @ApiTooManyRequestsResponse({
    description: 'DEMASIADAS_PETICIONES (30 req/min por usuario)',
  })
  async procesar(
    @Body() dto: SyncRequestDto,
    @UsuarioActual('id') usuarioId: string,
  ): Promise<RespuestaSync> {
    return { resultados: await this.sync.procesar(usuarioId, dto.operaciones) };
  }
}
