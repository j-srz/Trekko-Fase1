import { Injectable } from '@nestjs/common';
import {
  PlanSuscripcion,
  type PlanVigente,
} from '@trekko/contracts';
import { NegocioRepository } from '../repositories/negocio.repository';
import { SuscripcionRepository } from '../repositories/suscripcion.repository';
import { fechaHoy } from './fechas-suscripcion';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * API pública del módulo `anfitriones` (01 §2.2 R1) para otros módulos.
 * BACK-11 la usará para verificar propiedad y plan Premium sin leer tablas
 * ajenas.
 */
@Injectable()
export class AnfitrionesService {
  constructor(
    private readonly negocios: NegocioRepository,
    private readonly suscripciones: SuscripcionRepository,
  ) {}

  /**
   * `true` solo si el negocio existe y su `propietario_id` es el usuario.
   * Un id que no sea UUID o un negocio inexistente devuelven `false`.
   */
  async esPropietario(negocioId: string, usuarioId: string): Promise<boolean> {
    if (!UUID.test(negocioId) || !UUID.test(usuarioId)) {
      return false;
    }
    return this.negocios.esPropietario(negocioId, usuarioId);
  }

  /**
   * Plan vigente del negocio. Una suscripción `activa` con vigencia ya
   * cumplida se reporta como gratuita aunque el job aún no la haya marcado
   * (decisión B0105-06).
   */
  async obtenerPlan(negocioId: string): Promise<PlanVigente> {
    const gratuito: PlanVigente = {
      plan: PlanSuscripcion.Gratuito,
      estado: null,
      vigenciaFin: null,
    };

    if (!UUID.test(negocioId)) {
      return gratuito;
    }

    const activa = await this.suscripciones.buscarActiva(negocioId);
    if (!activa || activa.vigencia_fin === null) {
      return gratuito;
    }

    if (activa.vigencia_fin < fechaHoy()) {
      return gratuito;
    }

    return {
      plan: activa.plan,
      estado: activa.estado,
      vigenciaFin: activa.vigencia_fin,
    };
  }
}
