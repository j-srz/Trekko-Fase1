import {
  Body,
  Controller,
  Post,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { CheckIn } from '@trekko/contracts';
import type { Response } from 'express';
import {
  UsuarioActual,
  type UsuarioAutenticado,
} from '../../../common/decorators/usuario-actual.decorator';
import { CheckInDto, CrearCheckInDto } from '../dto/reputacion.dto';
import { CheckInsService } from '../services/check-ins.service';

/** E-31: check-in online idempotente. */
@ApiTags('check-ins')
@ApiBearerAuth()
@Controller('check-ins')
export class CheckInsController {
  constructor(private readonly checkIns: CheckInsService) {}

  @Post()
  @ApiOperation({
    summary: 'Crea un check-in; repetir el opId devuelve el existente',
  })
  @ApiCreatedResponse({ type: CheckInDto })
  @ApiOkResponse({ type: CheckInDto, description: 'opId ya registrado' })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  async crear(
    @Body() dto: CrearCheckInDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
    @Res({ passthrough: true }) respuesta: Response,
  ): Promise<CheckIn> {
    const { checkIn, creado } = await this.checkIns.crear(usuario, dto);
    respuesta.status(creado ? 201 : 200);
    return checkIn;
  }
}
