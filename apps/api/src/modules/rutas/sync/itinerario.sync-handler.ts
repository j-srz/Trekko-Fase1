import { BadRequestException, Injectable } from '@nestjs/common';
import { plainToInstance, Type } from 'class-transformer';
import {
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
  validate,
} from 'class-validator';
import type { ItinerarioPropuesta } from '@trekko/contracts';
import {
  SyncHandler,
  type ContextoSync,
  type ContratoSyncHandler,
  type GestorTransaccional,
  type ResultadoHandlerSync,
} from '../../../common/sync';
import { ItinerarioPropuestaDto } from '../dto/guardar-itinerario.dto';
import { ItinerariosService } from '../services/itinerarios.service';

export interface DatosItinerarioGuardarSync {
  titulo?: string;
  propuesta: ItinerarioPropuesta;
}

export interface DatosItinerarioEliminarSync {
  itinerarioId: string;
}

/** `datos` de `itinerario.guardar` (CONTRATO_WS_SYNC_TOTP §1). */
class DatosItinerarioGuardarSyncDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  titulo?: string;

  @ValidateNested()
  @Type(() => ItinerarioPropuestaDto)
  propuesta!: ItinerarioPropuestaDto;
}

/** `datos` de `itinerario.eliminar`. */
class DatosItinerarioEliminarSyncDto {
  @IsUUID()
  itinerarioId!: string;
}

/**
 * Handlers de `POST /sync` para itinerarios (CONTRATO_WS_SYNC_TOTP §1).
 *
 * Un mismo handler atiende los dos tipos de F1 y despacha por `ctx.tipo`.
 * Toda la validación de negocio sigue en `ItinerariosService` (la misma que
 * el REST); aquí solo se valida la forma de `datos` y se propaga el `opId`
 * de la operación como `op_id` del itinerario.
 */
@Injectable()
@SyncHandler('itinerario.guardar', 'itinerario.eliminar')
export class ItinerarioSyncHandler implements ContratoSyncHandler {
  constructor(private readonly itinerarios: ItinerariosService) {}

  async ejecutar(
    usuarioId: string,
    datos: Record<string, unknown>,
    ctx: ContextoSync,
  ): Promise<ResultadoHandlerSync> {
    switch (ctx.tipo) {
      case 'itinerario.guardar': {
        const validos = await validarDatos(
          DatosItinerarioGuardarSyncDto,
          datos,
        );
        return this.guardar(usuarioId, ctx.opId, validos, ctx.manager);
      }
      case 'itinerario.eliminar': {
        const validos = await validarDatos(
          DatosItinerarioEliminarSyncDto,
          datos,
        );
        return this.eliminar(usuarioId, validos, ctx.manager);
      }
      default:
        // Inalcanzable: `SyncRegistry` solo entrega los tipos decorados.
        throw new BadRequestException({
          codigo: 'TIPO_DESCONOCIDO',
          mensaje: `Tipo de operación desconocido: ${ctx.tipo}.`,
        });
    }
  }

  async guardar(
    usuarioId: string,
    opId: string,
    datos: DatosItinerarioGuardarSync,
    manager?: GestorTransaccional,
  ): Promise<{ itinerarioId: string }> {
    const { itinerario } = await this.itinerarios.guardar(
      usuarioId,
      {
        opId,
        titulo: datos.titulo,
        propuesta: datos.propuesta,
      },
      manager,
    );
    return { itinerarioId: itinerario.id };
  }

  async eliminar(
    usuarioId: string,
    datos: DatosItinerarioEliminarSync,
    manager?: GestorTransaccional,
  ): Promise<Record<string, never>> {
    await this.itinerarios.eliminar(usuarioId, datos.itinerarioId, manager);
    return {};
  }
}

/**
 * Valida `datos` con el DTO del tipo y responde `DATOS_INVALIDOS` (no
 * `ERROR_INTERNO`) ante un payload mal formado.
 */
async function validarDatos<T extends object>(
  clase: new () => T,
  datos: Record<string, unknown>,
): Promise<T> {
  const instancia = plainToInstance(clase, datos);
  const errores = await validate(instancia, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });

  if (errores.length > 0) {
    throw new BadRequestException({
      codigo: 'DATOS_INVALIDOS',
      mensaje: 'Los datos de la operación no son válidos.',
      detalles: errores.map((error) => ({
        campo: error.property,
        mensaje:
          Object.values(error.constraints ?? {}).join(' ') || 'Valor inválido.',
      })),
    });
  }

  return instancia;
}
