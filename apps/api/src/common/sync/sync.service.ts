import { HttpException, Injectable, Logger } from '@nestjs/common';
import type { OperacionSync, ResultadoSync } from '@trekko/contracts';
import { DataSource } from 'typeorm';
import type {
  DatosOperacionSync,
  OperacionRegistrada,
} from './repositories/sync-operacion.repository';
import { SyncOperacionRepository } from './repositories/sync-operacion.repository';
import { SyncRegistry } from './sync-registry';

/** Tolerancia del contrato para `ocurridoEn` en el futuro (5 min). */
export const TOLERANCIA_FUTURO_SYNC_MS = 5 * 60 * 1000;

/**
 * Orquesta `POST /sync` (BACK-06 tarea 3).
 *
 * - Idempotencia por `opId` (`sync_operacion` es la PK global).
 * - Cada operación se ejecuta **en orden** y en **su propia transacción**;
 *   el fallo de una no revierte las demás.
 * - No conoce la lógica de negocio: despacha al handler registrado.
 */
@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly registry: SyncRegistry,
    private readonly operaciones: SyncOperacionRepository,
  ) {}

  async procesar(
    usuarioId: string,
    operaciones: OperacionSync[],
  ): Promise<ResultadoSync[]> {
    const resultados: ResultadoSync[] = [];
    for (const operacion of operaciones) {
      resultados.push(await this.procesarUna(usuarioId, operacion));
    }
    return resultados;
  }

  private async procesarUna(
    usuarioId: string,
    operacion: OperacionSync,
  ): Promise<ResultadoSync> {
    const existente = await this.operaciones.buscarPorOp(operacion.opId);
    if (existente) {
      return this.duplicada(usuarioId, existente);
    }

    // El contrato acepta hasta 5 min de desfase de reloj; más allá, se
    // rechaza sin ejecutar (motivo genérico: aún no hay ventanas TOTP).
    if (esFuturo(operacion.ocurridoEn)) {
      return this.rechazar(usuarioId, operacion, 'DATOS_INVALIDOS');
    }

    const handler = this.registry.obtener(operacion.tipo);
    if (!handler) {
      return this.rechazar(usuarioId, operacion, 'TIPO_DESCONOCIDO');
    }

    const datos = aDatosOperacion(usuarioId, operacion);
    try {
      const ejecucion = await this.dataSource.transaction(async (manager) => {
        const reclamada = await this.operaciones.reclamar(datos, manager);
        if (!reclamada) {
          // Otro request insertó el op_id primero: no se reejecuta.
          return { conflicto: true as const };
        }

        const resultado = await handler.ejecutar(
          usuarioId,
          operacion.datos,
          {
            tipo: operacion.tipo,
            opId: operacion.opId,
            ocurridoEn: datos.ocurridoEn,
            manager,
          },
        );
        await this.operaciones.marcarResultado(
          operacion.opId,
          resultado,
          null,
          manager,
        );
        return { conflicto: false as const, resultado };
      });

      if (ejecucion.conflicto) {
        return this.duplicadaPorConcurrencia(usuarioId, operacion.opId);
      }
      return {
        opId: operacion.opId,
        estado: 'ok',
        resultado: ejecucion.resultado,
      };
    } catch (error: unknown) {
      const motivo = motivoDeError(error);
      if (motivo === 'ERROR_INTERNO') {
        this.logger.error(
          `Operación de sync ${operacion.opId} (${operacion.tipo}) falló: ${mensajeDeError(error)}`,
        );
      }
      return this.rechazar(usuarioId, operacion, motivo);
    }
  }

  /** Respuesta `duplicada` con el resultado/motivo original, o rechazo ajeno. */
  private duplicada(
    usuarioId: string,
    existente: OperacionRegistrada,
  ): ResultadoSync {
    if (existente.usuarioId !== usuarioId) {
      return {
        opId: existente.opId,
        estado: 'rechazada',
        motivo: 'DATOS_INVALIDOS',
      };
    }
    return {
      opId: existente.opId,
      estado: 'duplicada',
      ...(existente.motivo ? { motivo: existente.motivo } : {}),
      ...(existente.resultado ? { resultado: existente.resultado } : {}),
    };
  }

  private async duplicadaPorConcurrencia(
    usuarioId: string,
    opId: string,
  ): Promise<ResultadoSync> {
    const ganadora = await this.operaciones.buscarPorOp(opId);
    if (!ganadora) {
      return { opId, estado: 'rechazada', motivo: 'ERROR_INTERNO' };
    }
    return this.duplicada(usuarioId, ganadora);
  }

  /**
   * Registra el rechazo (idempotente) y responde. Si otro request ganó la
   * carrera del `opId`, se devuelve el resultado original como `duplicada`.
   */
  private async rechazar(
    usuarioId: string,
    operacion: OperacionSync,
    motivo: string,
  ): Promise<ResultadoSync> {
    const datos = aDatosOperacion(usuarioId, operacion);
    let registrada = false;
    try {
      registrada = await this.operaciones.registrarRechazo(datos, motivo);
    } catch (error: unknown) {
      // Un fallo de registro no debe convertir el lote en un 500: la
      // operación ya era rechazada y el cliente puede reintentar.
      this.logger.error(
        `No se pudo registrar el rechazo de ${operacion.opId}: ${mensajeDeError(error)}`,
      );
    }

    if (!registrada) {
      const existente = await this.operaciones.buscarPorOp(operacion.opId);
      if (existente) {
        return this.duplicada(usuarioId, existente);
      }
    }

    return { opId: operacion.opId, estado: 'rechazada', motivo };
  }
}

function aDatosOperacion(
  usuarioId: string,
  operacion: OperacionSync,
): DatosOperacionSync {
  return {
    opId: operacion.opId,
    usuarioId,
    tipo: operacion.tipo,
    ocurridoEn: new Date(operacion.ocurridoEn),
  };
}

function esFuturo(ocurridoEn: string): boolean {
  const instante = new Date(ocurridoEn).getTime();
  return Number.isFinite(instante)
    ? instante - Date.now() > TOLERANCIA_FUTURO_SYNC_MS
    : true;
}

/**
 * Traduce la excepción del handler al motivo estandarizado del contrato.
 * Los errores no-HTTP (bug, FK, driver…) se responden sin detalles.
 */
export function motivoDeError(error: unknown): string {
  if (error instanceof HttpException) {
    const cuerpo = error.getResponse();
    if (typeof cuerpo === 'object' && cuerpo !== null) {
      const codigo = (cuerpo as { codigo?: unknown }).codigo;
      if (typeof codigo === 'string' && codigo.length > 0) {
        return codigo;
      }
    }
    if (error.getStatus() < 500) {
      return 'DATOS_INVALIDOS';
    }
  }
  return 'ERROR_INTERNO';
}

function mensajeDeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
