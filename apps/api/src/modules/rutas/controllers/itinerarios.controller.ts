import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type {
  ItinerarioGuardado,
  ItinerarioPropuesta,
  RespuestaPaginada,
} from '@trekko/contracts';
import { PaginacionDto } from '../../../common/dto/paginacion.dto';
import { UsuarioActual } from '../../../common/decorators/usuario-actual.decorator';
import { GenerarItinerarioDto } from '../dto/generar-itinerario.dto';
import { GuardarItinerarioDto } from '../dto/guardar-itinerario.dto';
import {
  ItinerarioGuardadoDto,
  ItinerarioPaginaDto,
} from '../dto/itinerario.dto';
import { ItinerarioPropuestaDto } from '../dto/guardar-itinerario.dto';
import { ItinerariosService } from '../services/itinerarios.service';

/** E-12…E-14: generación, guardado y consulta de itinerarios. */
@ApiTags('itinerarios')
@ApiBearerAuth()
@Controller('itinerarios')
export class ItinerariosController {
  constructor(private readonly itinerarios: ItinerariosService) {}

  @Post('generar')
  @HttpCode(200)
  @ApiOperation({ summary: 'Genera una propuesta de itinerario (E-12)' })
  @ApiOkResponse({ type: ItinerarioPropuestaDto })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  generar(@Body() dto: GenerarItinerarioDto): Promise<ItinerarioPropuesta> {
    return this.itinerarios.generar(dto);
  }

  @Post()
  @ApiOperation({
    summary: 'Guarda un itinerario de forma idempotente por opId (E-13)',
  })
  @ApiCreatedResponse({ type: ItinerarioGuardadoDto })
  @ApiOkResponse({ type: ItinerarioGuardadoDto, description: 'Reintento idempotente' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  async guardar(
    @Body() dto: GuardarItinerarioDto,
    @UsuarioActual('id') usuarioId: string,
    @Res({ passthrough: true }) respuesta: Response,
  ): Promise<ItinerarioGuardado> {
    const resultado = await this.itinerarios.guardar(usuarioId, dto);
    respuesta.status(resultado.creado ? 201 : 200);
    return resultado.itinerario;
  }

  @Get()
  @ApiOperation({ summary: 'Lista los itinerarios propios (E-14)' })
  @ApiOkResponse({ type: ItinerarioPaginaDto })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  listar(
    @Query() paginacion: PaginacionDto,
    @UsuarioActual('id') usuarioId: string,
  ): Promise<RespuestaPaginada<ItinerarioGuardado>> {
    return this.itinerarios.listar(
      usuarioId,
      paginacion.page,
      paginacion.limit,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtiene un itinerario propio (E-14)' })
  @ApiOkResponse({ type: ItinerarioGuardadoDto })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO (también si es ajeno)' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  obtener(
    @Param('id') id: string,
    @UsuarioActual('id') usuarioId: string,
  ): Promise<ItinerarioGuardado> {
    return this.itinerarios.obtener(usuarioId, id);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Baja lógica idempotente de un itinerario (E-14)' })
  @ApiNoContentResponse({ description: 'Itinerario eliminado' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO (también si es ajeno)' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  eliminar(
    @Param('id') id: string,
    @UsuarioActual('id') usuarioId: string,
  ): Promise<void> {
    return this.itinerarios.eliminar(usuarioId, id);
  }
}
