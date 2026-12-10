import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  Rol,
  type FichaAdmin,
  type PrestadorPropio,
  type RespuestaPaginada,
} from '@trekko/contracts';
import { Roles } from '../../../common/decorators/roles.decorator';
import { respuestaPaginada } from '../../../common/dto/paginacion.dto';
import {
  AdminFichasQueryDto,
  AdminPrestadoresQueryDto,
} from '../dto/admin-ola2.dto';
import {
  ActualizarPrestadorAdminDto,
  PrestadorPropioDto,
  PrestadoresAdminPaginaDto,
} from '../dto/prestador.dto';
import { FichaPaginaDto } from '../dto/ola2.dto';
import { FichasService } from '../services/fichas.service';
import { PrestadoresService } from '../services/prestadores.service';
import { aPrestadorPropio } from '../services/presentacion-ola2';

/** Soporte del panel §8: prestadores y fichas (servicios/tarifas). */
@ApiTags('admin-ola2')
@ApiBearerAuth()
@Controller('admin')
@Roles(Rol.Admin)
export class AdminOla2Controller {
  constructor(
    private readonly prestadores: PrestadoresService,
    private readonly fichas: FichasService,
  ) {}

  @Get('prestadores')
  @ApiOperation({ summary: 'Lista prestadores (soporte del panel)' })
  @ApiOkResponse({ type: PrestadoresAdminPaginaDto })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  async listarPrestadores(
    @Query() filtros: AdminPrestadoresQueryDto,
  ): Promise<RespuestaPaginada<PrestadorPropio>> {
    const { filas, total } = await this.prestadores.listarAdmin(filtros);
    return respuestaPaginada(filas.map(aPrestadorPropio), {
      page: filtros.page,
      limit: filtros.limit,
      total,
    });
  }

  @Patch('prestadores/:id')
  @ApiOperation({ summary: 'Verifica o suspende un prestador' })
  @ApiOkResponse({ type: PrestadorPropioDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  async actualizarPrestador(
    @Param('id') id: string,
    @Body() dto: ActualizarPrestadorAdminDto,
  ): Promise<PrestadorPropio> {
    return aPrestadorPropio(
      await this.prestadores.actualizar(id, {
        verificado: dto.verificado,
        estado: dto.estado,
      }),
    );
  }

  @Get('fichas')
  @ApiOperation({ summary: 'Lista fichas por tipo, estado y esEjemplo' })
  @ApiOkResponse({ type: FichaPaginaDto })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  listarFichas(
    @Query() filtros: AdminFichasQueryDto,
  ): Promise<RespuestaPaginada<FichaAdmin>> {
    return this.fichas.listarAdmin(filtros);
  }
}
