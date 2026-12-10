import { Injectable, NotFoundException } from '@nestjs/common';
import type { DuracionObservada } from '@trekko/contracts';
import { FichasService } from '../../anfitriones';
import { DuracionRepository } from '../repositories/duracion.repository';
import { aFuenteDuracion } from './presentacion-reputacion';

/** E-55: duración declarada por la ficha y observada por la comunidad. */
@Injectable()
export class DuracionService {
  constructor(
    private readonly duracion: DuracionRepository,
    private readonly fichas: FichasService,
  ) {}

  async obtener(fichaId: string): Promise<DuracionObservada> {
    const declaracion = await this.fichas.duracionDeclarada(fichaId);
    if (!declaracion) {
      throw new NotFoundException({
        codigo: 'NO_ENCONTRADO',
        mensaje: 'Ficha no encontrada.',
      });
    }

    const fuentes = await this.duracion.listarPorFicha(fichaId);
    return {
      fichaId,
      declaracion,
      fuentes: fuentes.map(aFuenteDuracion),
    };
  }
}
