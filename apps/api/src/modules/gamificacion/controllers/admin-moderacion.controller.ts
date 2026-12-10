import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  Rol,
  type Aporte,
  type Resena,
  type RespuestaPaginada,
} from '@trekko/contracts';
import { Roles } from '../../../common/decorators/roles.decorator';
import {
  AdminAportesQueryDto,
  AporteDto,
  AportePaginaDto,
  ModerarAporteDto,
  ModerarResenaDto,
  ResenaDto,
} from '../dto/reputacion.dto';
import { AportesService } from '../services/aportes.service';
import { ResenasService } from '../services/resenas.service';

/** E-57 y soporte del panel §8: moderación de aportes y reseñas. */
@ApiTags('admin-gamificacion')
@ApiBearerAuth()
@Controller('admin')
@Roles(Rol.Admin)
export class AdminModeracionController {
  constructor(
    private readonly aportes: AportesService,
    private readonly resenas: ResenasService,
  ) {}

  @Get('aportes')
  @ApiOperation({ summary: 'Lista aportes para moderación (E-57)' })
  @ApiOkResponse({ type: AportePaginaDto })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  listarAportes(
    @Query() filtros: AdminAportesQueryDto,
  ): Promise<RespuestaPaginada<Aporte>> {
    return this.aportes.listarAdmin(filtros);
  }

  @Post('aportes/:id/moderar')
  @HttpCode(200)
  @ApiOperation({ summary: 'Aprueba o rechaza un aporte (E-57)' })
  @ApiOkResponse({ type: AporteDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  moderarAporte(
    @Param('id') id: string,
    @Body() dto: ModerarAporteDto,
  ): Promise<Aporte> {
    return this.aportes.moderar(id, dto.estado);
  }

  @Patch('resenas/:id')
  @ApiOperation({ summary: 'Oculta o muestra una reseña (panel §8)' })
  @ApiOkResponse({ type: ResenaDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  moderarResena(
    @Param('id') id: string,
    @Body() dto: ModerarResenaDto,
  ): Promise<Resena> {
    return this.resenas.moderar(id, dto.oculta);
  }
}
