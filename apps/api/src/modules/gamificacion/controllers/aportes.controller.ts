import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Aporte } from '@trekko/contracts';
import { Publico } from '../../../common/decorators/publico.decorator';
import {
  UsuarioActual,
  type UsuarioAutenticado,
} from '../../../common/decorators/usuario-actual.decorator';
import { AuthService } from '../../auth';
import { AporteDto, CrearAporteDto } from '../dto/reputacion.dto';
import { AportesService } from '../services/aportes.service';

/** E-52: aportes de la comunidad. */
@ApiTags('aportes')
@Controller()
export class AportesController {
  constructor(
    private readonly aportes: AportesService,
    private readonly auth: AuthService,
  ) {}

  @Post('aportes')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crea un aporte pendiente de moderación (E-52)' })
  @ApiCreatedResponse({ type: AporteDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  crear(
    @Body() dto: CrearAporteDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<Aporte> {
    return this.aportes.crear(usuario, dto);
  }

  @Get('fichas/:id/aportes')
  @Publico()
  @ApiOperation({
    summary: 'Aportes aprobados; el autor ve también los propios (E-52)',
  })
  @ApiOkResponse({ type: [AporteDto] })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  async listar(
    @Param('id') fichaId: string,
    @Headers('authorization') autorizacion?: string,
  ): Promise<Aporte[]> {
    const usuario = await this.auth.identificarOpcional(autorizacion);
    return this.aportes.listarPorFicha(fichaId, usuario);
  }
}
