import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Cron } from '@nestjs/schedule';
import {
  EVENTO_SUSCRIPCION_VENCIDA,
  SuscripcionVencidaEvent,
} from '../events/suscripcion-vencida.event';
import { SuscripcionRepository } from '../repositories/suscripcion.repository';
import { fechaHoy, ZONA_HORARIA_ANFITRIONES } from './fechas-suscripcion';

/**
 * Job diario de vencimiento (BACK-05 t7). Corre a las 00:10 de Aguascalientes
 * y marca `vencida` toda suscripción activa cuyo fin ya pasó, emitiendo el
 * evento para que `catalogo` retire `destacado`. Es idempotente: una fila ya
 * vencida no vuelve a aparecer en el UPDATE.
 */
@Injectable()
export class SuscripcionVencimientoJob {
  private readonly logger = new Logger(SuscripcionVencimientoJob.name);

  constructor(
    private readonly suscripciones: SuscripcionRepository,
    private readonly eventos: EventEmitter2,
  ) {}

  @Cron('10 0 * * *', { timeZone: ZONA_HORARIA_ANFITRIONES })
  async ejecutar(): Promise<number> {
    const hoy = fechaHoy();
    const vencidas = await this.suscripciones.marcarVencidas(hoy);

    for (const fila of vencidas) {
      this.eventos.emit(
        EVENTO_SUSCRIPCION_VENCIDA,
        new SuscripcionVencidaEvent(fila.negocio_id, fila.id),
      );
    }

    if (vencidas.length > 0) {
      this.logger.log(
        {
          bitacora: 'anfitriones',
          accion: 'suscripcion.vencimiento',
          fecha: hoy,
          total: vencidas.length,
        },
        SuscripcionVencimientoJob.name,
      );
    }

    return vencidas.length;
  }
}
