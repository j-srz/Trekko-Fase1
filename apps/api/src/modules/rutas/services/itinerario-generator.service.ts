import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ItinerarioPropuesta } from '@trekko/contracts';
import {
  CONFIG_ITINERARIO_POR_DEFECTO,
  generarItinerario,
  MEDIA_GLOBAL_C_POR_DEFECTO,
} from '@trekko/itinerario-core';
import type { AppConfig } from '../../../config/configuration';
import { esFechaCalendario } from '../../../common/utils/fechas';
import { CatalogoService } from '../../catalogo';
import type { GenerarItinerarioDto } from '../dto/generar-itinerario.dto';

const ZONA_MEXICO = 'America/Mexico_City';

function hoyEnMexico(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_MEXICO,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/**
 * Servicio Nest del generador (BACK-04 §6.2): obtiene candidatos con
 * `CatalogoService`, arma la configuración desde `ConfigService` y delega
 * TODA la lógica en `@trekko/itinerario-core`.
 */
@Injectable()
export class ItinerarioGenerator {
  private readonly tarifaKm: number;
  private readonly velocidadKmh: number;
  private readonly factorRuta: number;

  constructor(
    private readonly catalogo: CatalogoService,
    config: ConfigService<AppConfig, true>,
  ) {
    const itinerario = config.get('itinerario', { infer: true });
    this.tarifaKm = itinerario.tarifaKm;
    this.velocidadKmh = itinerario.velocidadKmh;
    this.factorRuta = itinerario.factorRuta;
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

    const config = {
      ...CONFIG_ITINERARIO_POR_DEFECTO,
      tarifaKm: this.tarifaKm,
      velocidadKmh: this.velocidadKmh,
      factorRuta: this.factorRuta,
      pesos: { ...CONFIG_ITINERARIO_POR_DEFECTO.pesos },
      mediaGlobalC,
    };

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
        medioTransporte: dto.medioTransporte,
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
    });

    return { ...resultado, origen: 'servidor' };
  }
}

function datosInvalidos(campo: string, mensaje: string): BadRequestException {
  return new BadRequestException({
    codigo: 'DATOS_INVALIDOS',
    mensaje: 'Los datos enviados no son válidos.',
    detalles: [{ campo, mensaje }],
  });
}
