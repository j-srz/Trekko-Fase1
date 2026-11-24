import { ApiProperty } from '@nestjs/swagger';

/** Respuesta idempotente del webhook E-22. */
export class RespuestaWebhookDto {
  @ApiProperty({ example: true })
  recibido!: boolean;
}
