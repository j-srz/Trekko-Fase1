import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  CategoriaPublicaDto,
  MunicipioPublicoDto,
} from '../dto/catalogo-referencias.dto';
import { CatalogoService } from '../services/catalogo.service';

/** E-11: catálogos de referencia para filtros y mapas. */
@ApiTags('catalogo')
@ApiBearerAuth()
@Controller()
export class CatalogoReferenciasController {
  constructor(private readonly catalogo: CatalogoService) {}

  @Get('categorias')
  @ApiOperation({ summary: 'Catálogo de categorías (E-11)' })
  @ApiOkResponse({ type: [CategoriaPublicaDto] })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  categorias(): ReturnType<CatalogoService['listarCategorias']> {
    return this.catalogo.listarCategorias();
  }

  @Get('municipios')
  @ApiOperation({ summary: 'Catálogo de municipios con centroide (E-11)' })
  @ApiOkResponse({ type: [MunicipioPublicoDto] })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  municipios(): ReturnType<CatalogoService['listarMunicipios']> {
    return this.catalogo.listarMunicipios();
  }
}
