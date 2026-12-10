import { Controller, Get, Headers, Param } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { FichaDetalle } from '@trekko/contracts';
import { Publico } from '../../../common/decorators/publico.decorator';
import { AuthService } from '../../auth';
import { FichaDetalleDto } from '../dto/ola2.dto';
import { FichasService } from '../services/fichas.service';

/**
 * Soporte de B5: lectura genérica de una ficha con contacto heredado.
 * Acepta un Bearer opcional para que el dueño/admin vea fichas no publicadas.
 */
@ApiTags('fichas')
@Controller('fichas')
export class FichasOla2Controller {
  constructor(
    private readonly fichas: FichasService,
    private readonly auth: AuthService,
  ) {}

  @Get(':id')
  @Publico()
  @ApiOperation({ summary: 'Ficha (lugar/servicio/actividad) y contacto' })
  @ApiOkResponse({ type: FichaDetalleDto })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  async detalle(
    @Param('id') id: string,
    @Headers('authorization') autorizacion?: string,
  ): Promise<FichaDetalle> {
    const usuario = await this.auth.identificarOpcional(autorizacion);
    return this.fichas.detalle(id, usuario);
  }
}
