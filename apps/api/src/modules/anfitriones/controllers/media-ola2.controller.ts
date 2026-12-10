import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Rol, type Media } from '@trekko/contracts';
import { Roles } from '../../../common/decorators/roles.decorator';
import {
  UsuarioActual,
  type UsuarioAutenticado,
} from '../../../common/decorators/usuario-actual.decorator';
import { CrearMediaDto, MediaDto } from '../dto/ola2.dto';
import { MediaService } from '../services/media.service';

/** E-54: fotos de fichas y POIs. */
@ApiTags('media')
@Controller('media')
export class MediaOla2Controller {
  constructor(private readonly media: MediaService) {}

  @Post()
  @Roles(Rol.Anfitrion)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Asocia una foto a una ficha o POI (E-54)' })
  @ApiCreatedResponse({ type: MediaDto })
  @ApiBadRequestResponse({ description: 'DATOS_INVALIDOS' })
  @ApiForbiddenResponse({ description: 'SIN_PERMISO' })
  @ApiNotFoundResponse({ description: 'NO_ENCONTRADO' })
  @ApiUnauthorizedResponse({ description: 'NO_AUTENTICADO' })
  crear(
    @Body() dto: CrearMediaDto,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<Media> {
    return this.media.crear(usuario, dto);
  }
}
