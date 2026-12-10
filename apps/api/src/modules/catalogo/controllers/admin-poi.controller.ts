import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Rol } from '@trekko/contracts';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UsuarioActual } from '../../../common/decorators/usuario-actual.decorator';
import { ActualizarPoiAdminDto } from '../dto/actualizar-poi-admin.dto';
import { AdminPoiPaginaDto } from '../dto/admin-poi-pagina.dto';
import { AdminPoiQueryDto } from '../dto/admin-poi.query.dto';
import { CrearPoiAdminDto } from '../dto/crear-poi-admin.dto';
import { PoiAdminDto } from '../dto/poi-admin.dto';
import { AdminCatalogoService } from '../services/admin-catalogo.service';

/** A-02: POIs administrables por el equipo (solo admin). */
@ApiTags('catalogo-admin')
@ApiBearerAuth()
@Controller('admin/pois')
export class AdminPoiController {
  constructor(private readonly adminCatalogo: AdminCatalogoService) {}

  @Get()
  @Roles(Rol.Admin)
  @ApiOperation({ summary: 'Lista POIs para el panel administrativo' })
  @ApiOkResponse({ type: AdminPoiPaginaDto })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  listar(@Query() filtros: AdminPoiQueryDto) {
    return this.adminCatalogo.listarAdmin(filtros);
  }

  @Post()
  @Roles(Rol.Admin)
  @ApiOperation({ summary: 'Da de alta un POI (A-02)' })
  @ApiCreatedResponse({ type: PoiAdminDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  crear(
    @Body() dto: CrearPoiAdminDto,
    @UsuarioActual('id') adminId: string,
  ): Promise<PoiAdminDto> {
    return this.adminCatalogo.crear(dto, adminId);
  }

  @Patch(':id')
  @Roles(Rol.Admin)
  @ApiOperation({ summary: 'Edita un POI (A-02)' })
  @ApiOkResponse({ type: PoiAdminDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  actualizar(
    @Param('id') id: string,
    @Body() dto: ActualizarPoiAdminDto,
    @UsuarioActual('id') adminId: string,
  ): Promise<PoiAdminDto> {
    return this.adminCatalogo.actualizar(id, dto, adminId);
  }

  @Delete(':id')
  @Roles(Rol.Admin)
  @ApiOperation({ summary: 'Baja lógica de un POI (A-02)' })
  @ApiOkResponse({ type: PoiAdminDto })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  darDeBaja(
    @Param('id') id: string,
    @UsuarioActual('id') adminId: string,
  ): Promise<PoiAdminDto> {
    return this.adminCatalogo.darDeBaja(id, adminId);
  }
}
