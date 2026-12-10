import {
  Controller,
  Get,
  Headers,
  Param,
  Query,
} from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { ResenaFicha, RespuestaPaginada } from '@trekko/contracts';
import { Publico } from '../../../common/decorators/publico.decorator';
import { PaginacionDto } from '../../../common/dto/paginacion.dto';
import { AuthService } from '../../auth';
import {
  ResenaFichaPaginaDto,
} from '../dto/reputacion.dto';
import { ResenasService } from '../services/resenas.service';

/**
 * Reseñas públicas de una ficha (B5 móvil). Incluye las semilla marcadas y
 * aplica la misma visibilidad que `GET /fichas/:id` (draft → 404 salvo dueño/admin).
 */
@ApiTags('resenas')
@Controller('fichas/:id/resenas')
export class ResenasFichaController {
  constructor(
    private readonly resenas: ResenasService,
    private readonly auth: AuthService,
  ) {}

  @Get()
  @Publico()
  @ApiOperation({ summary: 'Reseñas visibles de una ficha (paginado)' })
  @ApiOkResponse({ type: ResenaFichaPaginaDto })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  async listar(
    @Param('id') fichaId: string,
    @Query() paginacion: PaginacionDto,
    @Headers('authorization') autorizacion?: string,
  ): Promise<RespuestaPaginada<ResenaFicha>> {
    const usuario = await this.auth.identificarOpcional(autorizacion);
    return this.resenas.listarPublicas(
      fichaId,
      paginacion.page,
      paginacion.limit,
      usuario,
    );
  }
}
