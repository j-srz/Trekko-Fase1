import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  EstadoSuscripcion,
  PlanSuscripcion,
} from '@trekko/contracts';
import { randomUUID } from 'node:crypto';
import { SuscripcionDto } from '../dto/suscripcion.dto';
import {
  EVENTO_SUSCRIPCION_ACTIVADA,
  SuscripcionActivadaEvent,
} from '../events/suscripcion-activada.event';
import {
  EVENTO_SUSCRIPCION_VENCIDA,
  SuscripcionVencidaEvent,
} from '../events/suscripcion-vencida.event';
import {
  PASARELA_PAGO,
  type PasarelaPagoPort,
} from '../pasarela/pasarela-pago.port';
import { NegocioRepository } from '../repositories/negocio.repository';
import type { FilaSuscripcion } from '../repositories/suscripcion.repository';
import { SuscripcionRepository } from '../repositories/suscripcion.repository';
import { fechaHoy } from './fechas-suscripcion';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Monto fijo del plan Premium en Fase 1 (BACK-05 t5). */
export const MONTO_PREMIUM_MXN = 200;

/**
 * Suscripciones Premium del panel interno (A-03/A-04).
 * El estado se cambia con sentencias atómicas y el evento se emite DESPUÉS
 * del commit (01 §6). Este módulo nunca escribe `poi.destacado`.
 */
@Injectable()
export class SuscripcionesService {
  private readonly logger = new Logger(SuscripcionesService.name);

  constructor(
    private readonly negocios: NegocioRepository,
    private readonly suscripciones: SuscripcionRepository,
    @Inject(PASARELA_PAGO) private readonly pasarela: PasarelaPagoPort,
    private readonly eventos: EventEmitter2,
  ) {}

  /** POST /admin/negocios/:id/suscripciones */
  async crear(negocioId: string, adminId: string): Promise<SuscripcionDto> {
    const negocio = await this.negocioObligatorio(negocioId);

    const abierta = await this.suscripciones.buscarAbierta(negocioId);
    if (abierta) {
      throw operacionDuplicada(
        'El negocio ya tiene una suscripción activa o pendiente.',
      );
    }

    const id = randomUUID();
    const enlace = await this.pasarela.crearEnlacePago({
      suscripcionId: id,
      montoMxn: MONTO_PREMIUM_MXN,
      descripcion: `Suscripción Premium Trekko — ${negocio.nombre}`,
    });

    let fila: FilaSuscripcion;
    try {
      fila = await this.suscripciones.crear({
        id,
        negocioId,
        plan: PlanSuscripcion.Premium,
        montoMxn: MONTO_PREMIUM_MXN,
        enlacePago: enlace.url,
        referenciaPasarela: enlace.referencia,
      });
    } catch (error: unknown) {
      if (esViolacionUnica(error)) {
        throw operacionDuplicada(
          'El negocio ya tiene una suscripción activa.',
        );
      }
      throw error;
    }

    this.registrarBitacora('suscripcion.crear', adminId, fila.id, [
      'plan',
      'monto',
      'enlacePago',
    ]);

    return SuscripcionDto.desde(fila);
  }

  /** POST /admin/suscripciones/:id/activar */
  async activar(id: string, adminId: string): Promise<SuscripcionDto> {
    const fila = await this.suscripcionObligatoria(id);

    if (fila.estado === EstadoSuscripcion.Activa) {
      return SuscripcionDto.desde(fila);
    }
    if (fila.estado !== EstadoSuscripcion.Pendiente) {
      throw estadoInvalido('Solo una suscripción pendiente puede activarse.');
    }

    const activada = await this.activarInterna(fila);
    if (!activada) {
      throw estadoInvalido('La suscripción cambió de estado.');
    }

    this.registrarBitacora('suscripcion.activar', adminId, activada.id, [
      'estado',
      'vigencia',
    ]);
    return SuscripcionDto.desde(activada);
  }

  /** POST /admin/suscripciones/:id/cancelar */
  async cancelar(id: string, adminId: string): Promise<SuscripcionDto> {
    const fila = await this.suscripcionObligatoria(id);

    if (fila.estado === EstadoSuscripcion.Cancelada) {
      return SuscripcionDto.desde(fila);
    }
    if (
      fila.estado !== EstadoSuscripcion.Activa &&
      fila.estado !== EstadoSuscripcion.Pendiente
    ) {
      throw estadoInvalido('La suscripción ya no se puede cancelar.');
    }

    const cancelada = await this.suscripciones.cancelar(id, fechaHoy());
    if (!cancelada) {
      throw estadoInvalido('La suscripción cambió de estado.');
    }

    // Cancelar también retira el destacado (B0103-04): mismo evento.
    this.eventos.emit(
      EVENTO_SUSCRIPCION_VENCIDA,
      new SuscripcionVencidaEvent(cancelada.negocio_id, cancelada.id),
    );

    this.registrarBitacora('suscripcion.cancelar', adminId, cancelada.id, [
      'estado',
      'vigenciaFin',
    ]);
    return SuscripcionDto.desde(cancelada);
  }

  /**
   * Procesa un pago `aprobado` del webhook. Es idempotente y silencioso:
   * una referencia desconocida o una suscripción que ya no está pendiente no
   * produce efecto ni error (decisión B0105-11).
   */
  async procesarPagoAprobado(referencia: string): Promise<boolean> {
    const fila = await this.suscripciones.buscarPorReferencia(referencia);
    if (!fila || fila.estado !== EstadoSuscripcion.Pendiente) {
      return false;
    }

    const activada = await this.activarInterna(fila);
    return activada !== null;
  }

  private async activarInterna(
    fila: FilaSuscripcion,
  ): Promise<FilaSuscripcion | null> {
    let activada: FilaSuscripcion | null;
    try {
      activada = await this.suscripciones.activar(fila.id, fechaHoy());
    } catch (error: unknown) {
      if (esViolacionUnica(error)) {
        throw operacionDuplicada(
          'El negocio ya tiene una suscripción activa.',
        );
      }
      throw error;
    }

    if (!activada) {
      return null;
    }

    // 01 §6: emitir después del commit (la sentencia ya confirmó).
    this.eventos.emit(
      EVENTO_SUSCRIPCION_ACTIVADA,
      new SuscripcionActivadaEvent(activada.negocio_id, activada.id),
    );
    this.logger.log(
      {
        bitacora: 'anfitriones',
        accion: 'suscripcion.activada',
        suscripcionId: activada.id,
        negocioId: activada.negocio_id,
      },
      SuscripcionesService.name,
    );
    return activada;
  }

  private async negocioObligatorio(negocioId: string) {
    if (!UUID.test(negocioId)) {
      throw noEncontrado('Negocio no encontrado.');
    }
    const negocio = await this.negocios.buscarPorId(negocioId);
    if (!negocio) {
      throw noEncontrado('Negocio no encontrado.');
    }
    return negocio;
  }

  private async suscripcionObligatoria(
    id: string,
  ): Promise<FilaSuscripcion> {
    if (!UUID.test(id)) {
      throw noEncontrado('Suscripción no encontrada.');
    }
    const fila = await this.suscripciones.buscarPorId(id);
    if (!fila) {
      throw noEncontrado('Suscripción no encontrada.');
    }
    return fila;
  }

  private registrarBitacora(
    accion: string,
    adminId: string,
    suscripcionId: string,
    campos: string[],
  ): void {
    this.logger.log(
      {
        bitacora: 'anfitriones',
        accion,
        adminId,
        suscripcionId,
        campos,
      },
      SuscripcionesService.name,
    );
  }
}

function esViolacionUnica(error: unknown): boolean {
  const conCodigo = error as {
    code?: string;
    driverError?: { code?: string };
  };
  return (
    conCodigo.driverError?.code === '23505' || conCodigo.code === '23505'
  );
}

function noEncontrado(mensaje: string): NotFoundException {
  return new NotFoundException({ codigo: 'NO_ENCONTRADO', mensaje });
}

function operacionDuplicada(mensaje: string): ConflictException {
  return new ConflictException({ codigo: 'OPERACION_DUPLICADA', mensaje });
}

function estadoInvalido(mensaje: string): ConflictException {
  return new ConflictException({ codigo: 'ESTADO_INVALIDO', mensaje });
}
