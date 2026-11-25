import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { PoiCatalogo } from '@trekko/contracts';
import { aCentavos, aPesos } from '../../../common/utils/dinero';
import type { AppConfig } from '../../../config/configuration';
import { CatalogoService } from '../../catalogo';
import type { ParadaRutaDatos } from '../repositories/ruta.repository';
import { RutaRepository } from '../repositories/ruta.repository';

export interface ResultadoCalculoRuta {
  pois: Map<string, PoiCatalogo>;
  /** Metros PostGIS entre paradas consecutivas (n−1 valores). */
  distanciasM: number[];
  costoEstimado: number;
  duracionMin: number;
  /** Costo de los traslados (sin costo de POIs), en MXN. */
  costoTraslados: number;
}

/**
 * Cálculo de costo y duración de una ruta con PostGIS (BACK-04 §6.5):
 * `km = ST_Distance(geography) × ITINERARIO_FACTOR_RUTA`,
 * `costo = Σ costos + Σ(km × tarifa)` y
 * `duración = Σ visitas + Σ(km ÷ velocidad × 60)`.
 */
@Injectable()
export class CalculoRutaService {
  private readonly tarifaKm: number;
  private readonly velocidadKmh: number;
  private readonly factorRuta: number;

  constructor(
    private readonly catalogo: CatalogoService,
    private readonly rutas: RutaRepository,
    config: ConfigService<AppConfig, true>,
  ) {
    const itinerario = config.get('itinerario', { infer: true });
    this.tarifaKm = itinerario.tarifaKm;
    this.velocidadKmh = itinerario.velocidadKmh;
    this.factorRuta = itinerario.factorRuta;
  }

  async calcular(
    paradas: readonly ParadaRutaDatos[],
  ): Promise<ResultadoCalculoRuta> {
    const ids = paradas.map((parada) => parada.poiId);
    const pois = await this.catalogo.obtenerPoisPorIds(ids);
    const porId = new Map(pois.map((poi) => [poi.id, poi]));

    const faltantes = [...new Set(ids)].filter((id) => !porId.has(id));
    if (faltantes.length > 0) {
      throw new BadRequestException({
        codigo: 'DATOS_INVALIDOS',
        mensaje: 'Los datos enviados no son válidos.',
        detalles: [
          {
            campo: 'paradas',
            mensaje: `POI(s) inexistente(s): ${faltantes.join(', ')}.`,
          },
        ],
      });
    }

    const distanciasM = await this.rutas.distanciasConsecutivas(ids);
    const kmTotales =
      (distanciasM.reduce((total, metros) => total + metros, 0) / 1000) *
      this.factorRuta;

    const costoPoisCentavos = paradas.reduce((total, parada) => {
      const poi = porId.get(parada.poiId);
      return total + aCentavos(poi?.costoPromedio ?? 0);
    }, 0);
    const costoTrasladosCentavos = Math.round(kmTotales * this.tarifaKm * 100);
    const duracionVisitas = paradas.reduce(
      (total, parada) => total + parada.duracionVisitaMin,
      0,
    );

    return {
      pois: porId,
      distanciasM,
      costoEstimado: aPesos(costoPoisCentavos + costoTrasladosCentavos),
      duracionMin: Math.round(
        duracionVisitas + (kmTotales / this.velocidadKmh) * 60,
      ),
      costoTraslados: aPesos(costoTrasladosCentavos),
    };
  }

  /** Minutos de viaje para una distancia ya multiplicada por el factor. */
  minutosDeKm(km: number): number {
    return (km / this.velocidadKmh) * 60;
  }

  /** Costo en MXN de una distancia efectiva (km × factor). */
  costoDeKm(km: number): number {
    return aPesos(Math.round(km * this.tarifaKm * 100));
  }

  get factor(): number {
    return this.factorRuta;
  }
}
