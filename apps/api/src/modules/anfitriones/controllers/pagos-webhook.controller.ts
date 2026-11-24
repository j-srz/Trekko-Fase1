import {
  BadRequestException,
  Controller,
  HttpCode,
  Inject,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { Publico } from '../../../common/decorators/publico.decorator';
import { RespuestaWebhookDto } from '../dto/webhook-pago.dto';
import {
  PASARELA_PAGO,
  type PasarelaPagoPort,
} from '../pasarela/pasarela-pago.port';
import { SuscripcionesService } from '../services/suscripciones.service';

/** 100 KB exactos, según BACK-05 t6. */
const LIMITE_CUERPO_WEBHOOK = 100 * 1024;

type PeticionConCuerpoCrudo = Request & { rawBody?: Buffer };

/**
 * E-22: webhook de la pasarela. Es público pero NUNCA confía en el cuerpo sin
 * verificar la firma HMAC sobre el cuerpo crudo. Firma inválida → 401 sin
 * detalles; cuerpo > 100 KB → 400; repetido → 200 sin duplicar.
 */
@ApiTags('pagos')
@Controller('pagos')
export class PagosWebhookController {
  constructor(
    @Inject(PASARELA_PAGO) private readonly pasarela: PasarelaPagoPort,
    private readonly suscripciones: SuscripcionesService,
  ) {}

  @Post('webhook')
  @Publico()
  @HttpCode(200)
  @ApiOperation({ summary: 'Confirmación de pago de la pasarela (E-22)' })
  @ApiHeader({
    name: 'X-Pasarela-Firma',
    required: true,
    description: 'sha256=<hex> del HMAC-SHA256 sobre el cuerpo crudo.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['referenciaPasarela', 'estadoPago'],
      properties: {
        referenciaPasarela: { type: 'string' },
        estadoPago: {
          type: 'string',
          enum: ['aprobado', 'rechazado', 'pendiente'],
        },
      },
    },
  })
  @ApiOkResponse({ type: RespuestaWebhookDto })
  @ApiBadRequestResponse({ description: 'Cuerpo mayor a 100 KB' })
  @ApiUnauthorizedResponse({ description: 'Firma inválida' })
  async webhook(
    @Req() peticion: PeticionConCuerpoCrudo,
  ): Promise<RespuestaWebhookDto> {
    const rawBody = peticion.rawBody;

    if (rawBody && rawBody.length > LIMITE_CUERPO_WEBHOOK) {
      throw new BadRequestException({
        codigo: 'DATOS_INVALIDOS',
        mensaje: 'El cuerpo del webhook supera los 100 KB.',
      });
    }

    const headers = this.encabezados(peticion);
    const resultado = this.pasarela.verificarWebhook(
      headers,
      rawBody ?? Buffer.alloc(0),
    );

    if (!resultado.valido || !resultado.referencia) {
      throw new UnauthorizedException({
        codigo: 'NO_AUTENTICADO',
        mensaje: 'Firma de webhook inválida.',
      });
    }

    if (resultado.estadoPago === 'aprobado') {
      await this.suscripciones.procesarPagoAprobado(resultado.referencia);
    }

    return { recibido: true };
  }

  private encabezados(peticion: Request): Record<string, string> {
    const headers: Record<string, string> = {};
    for (const [clave, valor] of Object.entries(peticion.headers)) {
      if (typeof valor === 'string') {
        headers[clave.toLowerCase()] = valor;
      } else if (Array.isArray(valor)) {
        headers[clave.toLowerCase()] = valor.join(',');
      }
    }
    return headers;
  }
}
