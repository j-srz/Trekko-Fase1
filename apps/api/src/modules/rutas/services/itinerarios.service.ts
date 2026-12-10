import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { horaDeMinutos, minutosDeHora } from '@trekko/itinerario-core';
import type {
  AdvertenciaItinerario,
  DesgloseCostos,
  ItinerarioGuardado,
  ItinerarioPropuesta,
  PoiCatalogo,
  RespuestaPaginada,
} from '@trekko/contracts';
import { respuestaPaginada } from '../../../common/dto/paginacion.dto';
import type { GestorTransaccional } from '../../../common/sync/sync-handler.interface';
import { esFechaCalendario } from '../../../common/utils/fechas';
import { CatalogoService } from '../../catalogo';
import { TrasladosService } from '../../traslados';
import type { AdminItinerario } from '../dto/admin-itinerario.dto';
import type { CopiarRutaDto } from '../dto/copiar-ruta.dto';
import type { GenerarItinerarioDto } from '../dto/generar-itinerario.dto';
import type { GuardarItinerarioDto } from '../dto/guardar-itinerario.dto';
import type { FilaItinerario } from '../repositories/itinerario.repository';
import { ItinerarioRepository } from '../repositories/itinerario.repository';
import type { FilaRuta } from '../repositories/ruta.repository';
import { CalculoRutaService } from './calculo-ruta.service';
import { ItinerarioGenerator } from './itinerario-generator.service';

export interface ResultadoGuardado {
  itinerario: ItinerarioGuardado;
  creado: boolean;
}

function redondearDos(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function aGuardado(fila: FilaItinerario): ItinerarioGuardado {
  return {
    ...fila.parametros,
    ...(fila.parametros.distanciaTotalM === undefined &&
    fila.distancia_total_m !== null
      ? { distanciaTotalM: fila.distancia_total_m }
      : {}),
    ...(fila.parametros.parametros.modoTransporte === undefined &&
    fila.modo_transporte !== null
      ? {
          parametros: {
            ...fila.parametros.parametros,
            modoTransporte: fila.modo_transporte as
              | 'auto'
              | 'caminando'
              | 'bicicleta',
          },
        }
      : {}),
    id: fila.id,
    titulo: fila.titulo ?? undefined,
    creadoEn: new Date(fila.created_at).toISOString(),
    origenRutaId: fila.origen_ruta_id ?? undefined,
  };
}

/** Resuelve el modo guardado; `publico` se conserva como legacy. */
function modoGuardado(
  parametros: ItinerarioPropuesta['parametros'],
): 'auto' | 'caminando' | 'bicicleta' | 'publico' {
  if (parametros.modoTransporte !== undefined) {
    return parametros.modoTransporte;
  }
  switch (parametros.medioTransporte) {
    case 'a_pie':
      return 'caminando';
    case 'publico':
      return 'publico';
    case 'auto':
    default:
      return 'auto';
  }
}

function esViolacionUnica(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === '23505'
  );
}

/** UUID canónico: un id mal formado responde 404, nunca 500. */
function esUuid(valor: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    valor,
  );
}

/**
 * Generación, guardado y consulta de itinerarios (E-12…E-14 y E-19).
 * La generación se delega íntegramente en `ItinerarioGenerator` →
 * `@trekko/itinerario-core`; aquí solo hay validación y persistencia.
 */
@Injectable()
export class ItinerariosService {
  constructor(
    private readonly generador: ItinerarioGenerator,
    private readonly catalogo: CatalogoService,
    private readonly calculo: CalculoRutaService,
    private readonly itinerarios: ItinerarioRepository,
    private readonly traslados: TrasladosService,
  ) {}

  /** E-12: no persiste (BACK-04 §7). */
  generar(dto: GenerarItinerarioDto): Promise<ItinerarioPropuesta> {
    return this.generador.generar(dto);
  }

  /**
   * E-13: idempotente por `(usuario_id, opId)`.
   *
   * `manager` lo aporta `POST /sync` para que el alta participe en la
   * transacción de la operación (BACK-06); el REST no lo pasa.
   */
  async guardar(
    usuarioId: string,
    dto: GuardarItinerarioDto,
    manager?: GestorTransaccional,
  ): Promise<ResultadoGuardado> {
    const existente = await this.itinerarios.buscarPorOp(
      usuarioId,
      dto.opId,
      manager,
    );
    if (existente) {
      return { itinerario: aGuardado(existente), creado: false };
    }

    await this.validarPropuesta(dto.propuesta);

    const parametros = dto.propuesta.parametros;
    const modo = modoGuardado(parametros);
    try {
      const fila = await this.itinerarios.insertar(
        {
          usuarioId,
          titulo: dto.titulo ?? null,
          municipioId: parametros.municipioId,
          fechaViaje: parametros.fecha,
          presupuestoMxn: parametros.presupuestoMxn,
          duracionSolicitadaMin: Math.round(parametros.duracionHoras * 60),
          intereses: parametros.intereses,
          propuesta: dto.propuesta,
          costoTotal: dto.propuesta.costoTotalMxn,
          duracionTotalMin: dto.propuesta.duracionTotalMin,
          desglose: dto.propuesta.desglose,
          advertencias: dto.propuesta.advertencias,
          origenRutaId: null,
          opId: dto.opId,
          modoTransporte: modo,
          horaInicio: parametros.horaInicio ?? null,
          distanciaTotalM: distanciaTotal(dto.propuesta),
          numDias: dto.propuesta.dias.length,
          origen: 'generador',
          generadoPor: dto.propuesta.origen,
        },
        manager,
      );
      return { itinerario: aGuardado(fila), creado: true };
    } catch (error: unknown) {
      if (esViolacionUnica(error)) {
        const repetido = await this.itinerarios.buscarPorOp(
          usuarioId,
          dto.opId,
          manager,
        );
        if (repetido) {
          return { itinerario: aGuardado(repetido), creado: false };
        }
      }
      throw error;
    }
  }

  /** E-14: solo los itinerarios del usuario, más recientes primero. */
  async listar(
    usuarioId: string,
    page: number,
    limit: number,
  ): Promise<RespuestaPaginada<ItinerarioGuardado>> {
    const { filas, total } = await this.itinerarios.listar(
      usuarioId,
      page,
      limit,
    );
    return respuestaPaginada(filas.map(aGuardado), { page, limit, total });
  }

  async listarAdmin(
    page: number,
    limit: number,
  ): Promise<RespuestaPaginada<AdminItinerario>> {
    const { filas, total } = await this.itinerarios.listarAdmin(page, limit);
    return respuestaPaginada(
      filas.map((fila) => ({
        id: fila.id,
        titulo: fila.titulo,
        propietario: {
          id: fila.usuario_id,
          nombre: fila.propietario_nombre,
          correo: fila.propietario_correo,
        },
        fechaViaje: fila.fecha_viaje,
        municipio: {
          id: fila.municipio_id,
          nombre: fila.municipio_nombre,
        },
        costoTotalMxn: Number(fila.costo_total),
        duracionTotalMin: fila.duracion_total_min,
        dias: fila.dias,
        creadoEn: new Date(fila.created_at).toISOString(),
      })),
      { page, limit, total },
    );
  }

  /** E-14: un itinerario ajeno o inexistente responde 404. */
  async obtener(usuarioId: string, id: string): Promise<ItinerarioGuardado> {
    if (!esUuid(id)) {
      throw noEncontrado();
    }
    const fila = await this.itinerarios.buscarPorId(id, usuarioId);
    if (!fila) {
      throw noEncontrado();
    }
    return aGuardado(fila);
  }

  /** E-14: baja lógica idempotente. */
  async eliminar(
    usuarioId: string,
    id: string,
    manager?: GestorTransaccional,
  ): Promise<void> {
    if (!esUuid(id)) {
      throw noEncontrado();
    }
    const borrado = await this.itinerarios.eliminarLogico(
      id,
      usuarioId,
      manager,
    );
    if (borrado) {
      return;
    }
    // Ya estaba borrado → idempotente; ajeno o inexistente → 404.
    if (!(await this.itinerarios.existePropio(id, usuarioId, manager))) {
      throw noEncontrado();
    }
  }

  /** E-19: ¿el usuario ya usó la ruta? (no incrementa nada por sí solo). */
  async existePorRutaDeUsuario(
    usuarioId: string,
    rutaId: string,
  ): Promise<boolean> {
    return this.itinerarios.existePorRutaDeUsuario(usuarioId, rutaId);
  }

  /** E-19: construye y guarda un itinerario desde una ruta publicada. */
  async crearDesdeRuta(
    usuarioId: string,
    ruta: FilaRuta,
    dto: CopiarRutaDto,
  ): Promise<ResultadoGuardado> {
    if (!esFechaCalendario(dto.fecha)) {
      throw datosInvalidos('fecha', 'Debe ser una fecha YYYY-MM-DD válida.');
    }
    const existente = await this.itinerarios.buscarPorOp(usuarioId, dto.opId);
    if (existente) {
      return { itinerario: aGuardado(existente), creado: false };
    }

    const paradas = [...ruta.paradas].sort((a, b) => a.orden - b.orden);
    const calculo = await this.calculo.calcular(paradas);
    const propuesta = this.propuestaDesdeRuta(ruta, paradas, calculo, dto);

    try {
      const fila = await this.itinerarios.insertar({
        usuarioId,
        titulo: dto.titulo ?? ruta.titulo,
        municipioId: propuesta.parametros.municipioId,
        fechaViaje: propuesta.parametros.fecha,
        presupuestoMxn: propuesta.parametros.presupuestoMxn,
        duracionSolicitadaMin: Math.round(
          propuesta.parametros.duracionHoras * 60,
        ),
        intereses: propuesta.parametros.intereses,
        propuesta,
        costoTotal: propuesta.costoTotalMxn,
        duracionTotalMin: propuesta.duracionTotalMin,
        desglose: propuesta.desglose,
        advertencias: propuesta.advertencias,
        origenRutaId: ruta.id,
        opId: dto.opId,
        modoTransporte: modoGuardado(propuesta.parametros),
        horaInicio: propuesta.parametros.horaInicio ?? null,
        distanciaTotalM: distanciaTotal(propuesta),
        numDias: propuesta.dias.length,
        origen: 'ruta',
        generadoPor: propuesta.origen,
      });
      return { itinerario: aGuardado(fila), creado: true };
    } catch (error: unknown) {
      if (esViolacionUnica(error)) {
        const repetido = await this.itinerarios.buscarPorOp(
          usuarioId,
          dto.opId,
        );
        if (repetido) {
          return { itinerario: aGuardado(repetido), creado: false };
        }
      }
      throw error;
    }
  }

  /**
   * Valida la propuesta recibida de E-13 sin regenerarla (modo offline):
   * POIs existentes y coherencia interna de costos/duración/desglose.
   */
  private async validarPropuesta(
    propuesta: ItinerarioPropuesta,
  ): Promise<void> {
    if (!esFechaCalendario(propuesta.parametros.fecha)) {
      throw datosInvalidos(
        'parametros.fecha',
        'Debe ser una fecha YYYY-MM-DD válida.',
      );
    }
    const paradas = propuesta.dias.flatMap((dia) => dia.paradas);
    const ids = [...new Set(paradas.map((parada) => parada.poiId))];
    const pois = await this.catalogo.obtenerPoisPorIds(ids);
    const porId = new Map<string, PoiCatalogo>(
      pois.map((poi) => [poi.id, poi]),
    );

    const faltantes = ids.filter((id) => !porId.has(id));
    if (faltantes.length > 0) {
      throw datosInvalidos(
        'dias',
        `POI(s) inexistente(s): ${faltantes.join(', ')}.`,
      );
    }

    let costoParadas = 0;
    let costoTraslados = 0;
    let duracion = 0;
    let paradasConDuracion = 0;
    for (const parada of paradas) {
      const poi = porId.get(parada.poiId);
      costoParadas += parada.costoMxn;
      costoTraslados += parada.traslado?.costoMxn ?? 0;
      // La pernocta no consume duración de actividades (decisión BACK04-06).
      if (poi?.tipoGasto !== 'hospedaje') {
        duracion += parada.duracionVisitaMin + (parada.traslado?.min ?? 0);
        paradasConDuracion += 1;
      }
    }

    const total = redondearDos(costoParadas + costoTraslados);
    const toleranciaDinero = Math.max(0.02, paradas.length * 0.01);
    if (Math.abs(total - propuesta.costoTotalMxn) > toleranciaDinero) {
      throw datosInvalidos(
        'costoTotalMxn',
        'El costo total no coincide con la suma de las paradas y traslados.',
      );
    }

    const sumaDesglose = redondearDos(
      propuesta.desglose.accesos +
        propuesta.desglose.comida +
        propuesta.desglose.compras +
        propuesta.desglose.hospedaje +
        propuesta.desglose.traslados,
    );
    if (Math.abs(sumaDesglose - propuesta.costoTotalMxn) > toleranciaDinero) {
      throw datosInvalidos(
        'desglose',
        'El desglose no suma el costo total del itinerario.',
      );
    }

    const toleranciaDuracion = Math.max(1, paradas.length);
    const buffer =
      (await this.traslados.obtenerConfiguracion())['buffer_parada_min'] ?? 0;
    const duracionConBuffer = duracion + buffer * paradasConDuracion;
    const coincideDuracion =
      Math.abs(duracion - propuesta.duracionTotalMin) <= toleranciaDuracion ||
      Math.abs(duracionConBuffer - propuesta.duracionTotalMin) <=
        toleranciaDuracion;
    if (!coincideDuracion) {
      throw datosInvalidos(
        'duracionTotalMin',
        'La duración total no coincide con las paradas y traslados.',
      );
    }

    const dentro =
      propuesta.costoTotalMxn <= propuesta.parametros.presupuestoMxn + 0.005;
    if (dentro !== propuesta.dentroDePresupuesto) {
      throw datosInvalidos(
        'dentroDePresupuesto',
        'El indicador de presupuesto no coincide con el costo total.',
      );
    }
  }

  private propuestaDesdeRuta(
    ruta: FilaRuta,
    paradas: FilaRuta['paradas'],
    calculo: Awaited<ReturnType<CalculoRutaService['calcular']>>,
    dto: CopiarRutaDto,
  ): ItinerarioPropuesta {
    const horaInicio = dto.horaInicio ?? '09:00';
    const inicio = minutosDeHora(horaInicio) ?? 9 * 60;
    const desglose: DesgloseCostos = {
      accesos: 0,
      comida: 0,
      compras: 0,
      hospedaje: 0,
      traslados: calculo.costoTraslados,
    };

    let finAnterior = inicio;
    let distanciaTotalM = 0;
    const paradasContrato = paradas.map((parada, indice) => {
      const poi = calculo.pois.get(parada.poiId);
      const metros = indice === 0 ? 0 : (calculo.distanciasM[indice - 1] ?? 0);
      const kmEfectivos = (metros / 1000) * this.calculo.factor;
      const minutosViaje = this.calculo.minutosDeKm(kmEfectivos);
      const llegada = indice === 0 ? inicio : finAnterior + minutosViaje;
      finAnterior = llegada + parada.duracionVisitaMin;
      distanciaTotalM += Math.round(metros);

      const costo = poi?.costoPromedio ?? 0;
      switch (poi?.tipoGasto) {
        case 'comida':
          desglose.comida += costo;
          break;
        case 'compra':
          desglose.compras += costo;
          break;
        case 'hospedaje':
          desglose.hospedaje += costo;
          break;
        case 'acceso':
        case 'actividad':
        case 'otro':
        default:
          desglose.accesos += costo;
          break;
      }

      return {
        orden: indice + 1,
        poiId: parada.poiId,
        nombre: parada.nombre,
        categoriaSlug: parada.categoriaSlug,
        horaLlegada: horaDeMinutos(llegada),
        duracionVisitaMin: parada.duracionVisitaMin,
        costoMxn: costo,
        traslado:
          indice === 0
            ? null
            : {
                km: redondearDos(kmEfectivos),
                min: Math.round(minutosViaje),
                costoMxn: this.calculo.costoDeKm(kmEfectivos),
                m: Math.round(metros),
                estimado: true,
              },
      };
    });

    const desgloseFinal: DesgloseCostos = {
      accesos: redondearDos(desglose.accesos),
      comida: redondearDos(desglose.comida),
      compras: redondearDos(desglose.compras),
      hospedaje: redondearDos(desglose.hospedaje),
      traslados: redondearDos(desglose.traslados),
    };

    const duracionHoras = Math.min(
      14,
      Math.max(1, Math.ceil(calculo.duracionMin / 60)),
    );

    return {
      parametros: {
        municipioId: ruta.municipio_id,
        fecha: dto.fecha,
        duracionHoras,
        presupuestoMxn:
          calculo.costoEstimado > 0 ? calculo.costoEstimado : 1,
        intereses: [],
        incluirHospedaje: false,
        permitirDividirDias: false,
        horaInicio,
        modoTransporte: 'auto',
      },
      dias: [
        {
          dia: 1,
          fecha: dto.fecha,
          paradas: paradasContrato,
        },
      ],
      costoTotalMxn: calculo.costoEstimado,
      duracionTotalMin: calculo.duracionMin,
      distanciaTotalM,
      desglose: desgloseFinal,
      dentroDePresupuesto: true,
      advertencias: [] as AdvertenciaItinerario[],
      sugerencias: [],
      origen: 'servidor',
    };
  }
}

function noEncontrado(): NotFoundException {
  return new NotFoundException({
    codigo: 'NO_ENCONTRADO',
    mensaje: 'Itinerario no encontrado.',
  });
}

function datosInvalidos(campo: string, mensaje: string): BadRequestException {
  return new BadRequestException({
    codigo: 'DATOS_INVALIDOS',
    mensaje: 'Los datos enviados no son válidos.',
    detalles: [{ campo, mensaje }],
  });
}

/** Distancia total de la propuesta; acepta clientes antiguos sin `m`. */
function distanciaTotal(propuesta: ItinerarioPropuesta): number {
  if (propuesta.distanciaTotalM !== undefined) {
    return Math.round(propuesta.distanciaTotalM);
  }
  return Math.round(
    propuesta.dias
      .flatMap((dia) => dia.paradas)
      .reduce((total, parada) => {
        const traslado = parada.traslado;
        if (!traslado) {
          return total;
        }
        return total + (traslado.m ?? (traslado.km ?? 0) * 1000);
      }, 0),
  );
}
