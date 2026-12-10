import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  ItinerarioPropuesta,
  ModoTransporteItinerario,
} from '@trekko/contracts';
import {
  CONFIG_ITINERARIO_POR_DEFECTO,
  generarItinerario,
  MEDIA_GLOBAL_C_POR_DEFECTO,
  type ConfigItinerario,
  type ObtenerTramo,
} from '@trekko/itinerario-core';
import type { AppConfig } from '../../../config/configuration';
import { esFechaCalendario } from '../../../common/utils/fechas';
import { CatalogoService } from '../../catalogo';
import {
  claveTramo,
  TrasladosService,
  type FilaTramo,
} from '../../traslados';
import type { GenerarItinerarioDto } from '../dto/generar-itinerario.dto';

const ZONA_MEXICO = 'America/Mexico_City';

/** Modo interno: incluye `publico`, que sigue sin matriz (legacy). */
type ModoGeneracion = ModoTransporteItinerario | 'publico';

function hoyEnMexico(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_MEXICO,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/**
 * Modo efectivo: `modoTransporte` gana; `a_pie` se mapea a `caminando` y
 * `publico` se conserva como respaldo sin matriz (comportamiento previo).
 */
function modoDeDto(dto: GenerarItinerarioDto): ModoGeneracion {
  if (dto.modoTransporte !== undefined) {
    return dto.modoTransporte;
  }
  switch (dto.medioTransporte) {
    case 'a_pie':
      return 'caminando';
    case 'publico':
      return 'publico';
    case 'auto':
    default:
      return 'auto';
  }
}

/**
 * Servicio Nest del generador (BACK-04 §6.2 + OLA-3-B3): obtiene candidatos
 * con `CatalogoService`, arma la configuración desde `config_generador` (con
 * respaldo en `ConfigService`) y delega TODA la lógica en
 * `@trekko/itinerario-core`.
 *
 * La matriz de `traslado` se lee en UNA consulta por el perfil elegido y se
 * pasa al núcleo como función pura. Nunca se llama a Valhalla en la petición.
 */
@Injectable()
export class ItinerarioGenerator {
  private readonly tarifaKm: number;
  private readonly velocidadKmh: number;
  private readonly factorSinuosidad: number;

  constructor(
    private readonly catalogo: CatalogoService,
    private readonly traslados: TrasladosService,
    config: ConfigService<AppConfig, true>,
  ) {
    const itinerario = config.get('itinerario', { infer: true });
    this.tarifaKm = itinerario.tarifaKm;
    this.velocidadKmh = itinerario.velocidadKmh;
    // El respaldo de `ConfigService` conserva el factor de BACK-04 si la BD no
    // tuviera `factor_sinuosidad`.
    this.factorSinuosidad = itinerario.factorRuta;
  }

  async generar(dto: GenerarItinerarioDto): Promise<ItinerarioPropuesta> {
    if (!esFechaCalendario(dto.fecha)) {
      throw datosInvalidos('fecha', 'Debe ser una fecha YYYY-MM-DD válida.');
    }
    if (dto.fecha < hoyEnMexico()) {
      throw datosInvalidos('fecha', 'La fecha no puede ser anterior a hoy.');
    }

    const municipios = await this.catalogo.listarMunicipios();
    if (!municipios.some((municipio) => municipio.id === dto.municipioId)) {
      throw datosInvalidos('municipioId', 'El municipio no existe.');
    }

    const intereses = [...new Set(dto.intereses ?? [])];
    if (intereses.length > 0) {
      const categorias = new Set(
        (await this.catalogo.listarCategorias()).map(
          (categoria) => categoria.slug,
        ),
      );
      const desconocidas = intereses.filter(
        (interes) => !categorias.has(interes),
      );
      if (desconocidas.length > 0) {
        throw datosInvalidos(
          'intereses',
          `Categoría(s) desconocida(s): ${desconocidas.join(', ')}.`,
        );
      }
    }

    const incluirHospedaje = dto.incluirHospedaje ?? false;
    const permitirDividirDias = dto.permitirDividirDias ?? false;
    const slugsConsulta =
      intereses.length === 0
        ? undefined
        : [...new Set([
            ...intereses,
            ...(incluirHospedaje || permitirDividirDias ? ['hospedaje'] : []),
          ])];

    const candidatos = await this.catalogo.obtenerCandidatosItinerario({
      municipioId: dto.municipioId,
      categoriaSlugs: slugsConsulta,
    });

    const conPuntuacion = candidatos
      .map((candidato) => candidato.puntuacionVisible)
      .filter((valor): valor is number => valor !== null);
    const mediaGlobalC =
      conPuntuacion.length > 0
        ? conPuntuacion.reduce((total, valor) => total + valor, 0) /
          conPuntuacion.length
        : MEDIA_GLOBAL_C_POR_DEFECTO;

    const config = await this.configuracion(mediaGlobalC);
    const modo = modoDeDto(dto);
    const obtenerTramo = await this.obtenerTramoDeMatriz(
      candidatos.map((candidato) => candidato.id),
      modo,
    );

    const resultado = generarItinerario({
      prefs: {
        municipioId: dto.municipioId,
        fecha: dto.fecha,
        duracionMin: dto.duracionHoras * 60,
        presupuestoMxn: dto.presupuestoMxn,
        intereses,
        horaInicio: dto.horaInicio ?? '09:00',
        incluirHospedaje,
        permitirDividirDias,
        ambiente: dto.ambiente,
        ...(dto.modoTransporte === undefined
          ? {}
          : { modoTransporte: dto.modoTransporte }),
        ...(dto.medioTransporte === undefined
          ? {}
          : { medioTransporte: dto.medioTransporte }),
      },
      candidatos: candidatos.map((candidato) => ({
        id: candidato.id,
        nombre: candidato.nombre,
        categoriaSlug: candidato.categoriaSlug,
        tipoGasto: candidato.tipoGasto,
        lat: candidato.ubicacion.lat,
        lng: candidato.ubicacion.lng,
        costo: candidato.costoPromedio,
        duracionVisitaMin: candidato.duracionVisitaMin,
        horario: candidato.horario,
        puntuacionVisible: candidato.puntuacionVisible,
      })),
      config,
      ...(obtenerTramo === undefined ? {} : { obtenerTramo }),
    });

    return { ...resultado, origen: 'servidor' };
  }

  /**
   * Configuración efectiva: `config_generador` manda; si falta una clave se usa
   * `CONFIG_ITINERARIO_POR_DEFECTO` y, para tarifa/velocidad, el valor de
   * `ConfigService`. No se fija `factorRuta` para que aplique
   * `factorSinuosidad` (decisión OLA3B3-01).
   */
  private async configuracion(
    mediaGlobalC: number,
  ): Promise<ConfigItinerario> {
    const valores = await this.traslados.obtenerConfiguracion();
    return {
      tarifaKm: valores['tarifa_km_mxn'] ?? this.tarifaKm,
      velocidadKmh:
        valores['velocidad_estimada_kmh'] ?? this.velocidadKmh,
      factorSinuosidad:
        valores['factor_sinuosidad'] ?? this.factorSinuosidad,
      factorDuracionRuteo:
        valores['factor_duracion_ruteo'] ??
        CONFIG_ITINERARIO_POR_DEFECTO.factorDuracionRuteo,
      bufferParadaMin:
        valores['buffer_parada_min'] ??
        CONFIG_ITINERARIO_POR_DEFECTO.bufferParadaMin,
      pesos: { ...CONFIG_ITINERARIO_POR_DEFECTO.pesos },
      mediaGlobalC,
    };
  }

  /**
   * Matriz del perfil en una sola consulta. `publico` no tiene perfil propio en
   * `traslado`: el núcleo lo resuelve con el respaldo, como antes.
   */
  private async obtenerTramoDeMatriz(
    ids: readonly string[],
    modo: ModoGeneracion,
  ): Promise<ObtenerTramo | undefined> {
    if (modo === 'publico' || ids.length === 0) {
      return undefined;
    }
    const matriz = await this.traslados.obtenerMatriz(ids, modo);
    return (origenId, destinoId, modoSolicitado): FilaTramo | null => {
      if (modoSolicitado === 'publico') {
        return null;
      }
      return matriz.get(claveTramo(origenId, destinoId)) ?? null;
    };
  }
}

function datosInvalidos(campo: string, mensaje: string): BadRequestException {
  return new BadRequestException({
    codigo: 'DATOS_INVALIDOS',
    mensaje: 'Los datos enviados no son válidos.',
    detalles: [{ campo, mensaje }],
  });
}
