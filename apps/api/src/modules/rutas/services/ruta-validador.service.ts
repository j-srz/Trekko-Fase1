import { BadRequestException, Injectable } from '@nestjs/common';
import { diasCompatibles } from '@trekko/itinerario-core';
import { CatalogoService } from '../../catalogo';
import type { FilaRuta } from '../repositories/ruta.repository';
import { CalculoRutaService } from './calculo-ruta.service';

interface DetalleValidacion {
  campo: string;
  mensaje: string;
}

/** Distancia máxima permitida entre paradas consecutivas (BACK-04 §6.5). */
export const DISTANCIA_MAXIMA_PARADAS_M = 80_000;

/**
 * Validaciones de publicación (E-18). Falla con 400 `RUTA_INVALIDA` y
 * `detalles` con cada problema encontrado.
 */
@Injectable()
export class RutaValidadorService {
  constructor(
    private readonly catalogo: CatalogoService,
    private readonly calculo: CalculoRutaService,
  ) {}

  async validar(ruta: FilaRuta): Promise<void> {
    const detalles: DetalleValidacion[] = [];

    if (ruta.titulo.trim().length < 3 || ruta.titulo.length > 120) {
      detalles.push({
        campo: 'titulo',
        mensaje: 'El título debe tener entre 3 y 120 caracteres.',
      });
    }

    const paradas = [...ruta.paradas].sort((a, b) => a.orden - b.orden);
    if (paradas.length < 2 || paradas.length > 15) {
      detalles.push({
        campo: 'paradas',
        mensaje: 'La ruta debe tener entre 2 y 15 paradas.',
      });
    }

    const ordenes = paradas.map((parada) => parada.orden);
    const ordenConsecutivo = ordenes.every(
      (orden, indice) => orden === indice + 1,
    );
    if (!ordenConsecutivo) {
      detalles.push({
        campo: 'paradas',
        mensaje: 'El orden de las paradas debe ser consecutivo desde 1.',
      });
    }

    const ids = paradas.map((parada) => parada.poiId);
    if (new Set(ids).size !== ids.length) {
      detalles.push({
        campo: 'paradas',
        mensaje: 'Una ruta no puede repetir el mismo POI.',
      });
    }

    if (ids.length > 0 && !(await this.catalogo.existenPoisActivos(ids))) {
      detalles.push({
        campo: 'paradas',
        mensaje: 'Todos los POIs de la ruta deben existir y estar activos.',
      });
    }

    const municipios = await this.catalogo.listarMunicipios();
    if (!municipios.some((municipio) => municipio.id === ruta.municipio_id)) {
      detalles.push({
        campo: 'municipioId',
        mensaje: 'El municipio de la ruta no existe.',
      });
    }

    if (detalles.length === 0) {
      const pois = await this.catalogo.obtenerPoisPorIds(ids);
      const porId = new Map(pois.map((poi) => [poi.id, poi]));
      const horarios = ids
        .map((id) => porId.get(id))
        .filter((poi) => poi !== undefined)
        .map((poi) => poi.horario);

      if (horarios.length > 0 && diasCompatibles(horarios).size === 0) {
        detalles.push({
          campo: 'paradas',
          mensaje:
            'No existe un día de la semana en que todos los POIs abran.',
        });
      }

      try {
        const calculo = await this.calculo.calcular(paradas);
        const lejana = calculo.distanciasM.findIndex(
          (metros) => metros > DISTANCIA_MAXIMA_PARADAS_M,
        );
        if (lejana >= 0) {
          detalles.push({
            campo: 'paradas',
            mensaje: `Las paradas ${lejana + 1} y ${lejana + 2} están a más de 80 km.`,
          });
        }
      } catch {
        detalles.push({
          campo: 'paradas',
          mensaje: 'No se pudieron calcular las distancias de la ruta.',
        });
      }
    }

    if (detalles.length > 0) {
      throw new BadRequestException({
        codigo: 'RUTA_INVALIDA',
        mensaje: 'La ruta no cumple las reglas para publicarse.',
        detalles,
      });
    }
  }
}
