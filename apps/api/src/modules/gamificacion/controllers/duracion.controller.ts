import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { DuracionObservada } from '@trekko/contracts';
import { Publico } from '../../../common/decorators/publico.decorator';
import { DuracionObservadaDto } from '../dto/reputacion.dto';
import { DuracionService } from '../services/duracion.service';

/** E-55: duración declarada y observada. */
@ApiTags('duracion')
@Controller('fichas')
export class DuracionController {
  constructor(private readonly duracion: DuracionService) {}

  @Get(':id/duracion')
  @Publico()
  @ApiOperation({ summary: 'Duración de la ficha por fuente (E-55)' })
  @ApiOkResponse({ type: DuracionObservadaDto })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  obtener(@Param('id') fichaId: string): Promise<DuracionObservada> {
    return this.duracion.obtener(fichaId);
  }
}
