import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { PoiCercanosQueryDto } from '../dto/poi-cercanos.query.dto';
import { PoiDetalleDto } from '../dto/poi-detalle.dto';
import { PoiListadoQueryDto } from '../dto/poi-listado.query.dto';
import {
  RespuestaPoiDeltaDto,
  RespuestaPoiResumenDto,
} from '../dto/poi-resumen.dto';
import { CatalogoService } from '../services/catalogo.service';

/** E-08…E-10: directorio geolocalizado de POIs. */
@ApiTags('catalogo')
@ApiBearerAuth()
@Controller('pois')
export class PoiController {
  constructor(private readonly catalogo: CatalogoService) {}

  @Get('cercanos')
  @ApiOperation({ summary: 'POIs por cercanía con filtros (E-08)' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiOkResponse({ type: RespuestaPoiResumenDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  cercanos(
    @Query() dto: PoiCercanosQueryDto,
  ): ReturnType<CatalogoService['obtenerCercanos']> {
    return this.catalogo.obtenerCercanos(dto);
  }

  @Get()
  @ApiOperation({
    summary: 'Listado paginado y delta para caché local (E-10)',
    description:
      'Con actualizadoDesde devuelve también POIs inactivos y ordena por updated_at ASC.',
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiOkResponse({ type: RespuestaPoiDeltaDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  listado(
    @Query() dto: PoiListadoQueryDto,
  ): ReturnType<CatalogoService['listar']> {
    return this.catalogo.listar(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Ficha de un POI (E-09)' })
  @ApiOkResponse({ type: PoiDetalleDto })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  detalle(@Param('id') id: string): ReturnType<CatalogoService['obtenerDetalle']> {
    return this.catalogo.obtenerDetalle(id);
  }
}
