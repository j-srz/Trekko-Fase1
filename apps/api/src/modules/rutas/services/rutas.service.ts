import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  EstadoRuta,
  Rol,
  TipoRuta,
  type ItinerarioGuardado,
  type Ruta,
  type RespuestaPaginada,
} from '@trekko/contracts';
import { respuestaPaginada } from '../../../common/dto/paginacion.dto';
import type { UsuarioAutenticado } from '../../../common/decorators/usuario-actual.decorator';
import { CatalogoService } from '../../catalogo';
import {
  claveTramo,
  TrasladosService,
} from '../../traslados';
import type { ActualizarRutaDto } from '../dto/actualizar-ruta.dto';
import type { CopiarRutaDto } from '../dto/copiar-ruta.dto';
import type { CreateRutaDto } from '../dto/create-ruta.dto';
import {
  EVENTO_RUTA_PUBLICADA,
  RutaPublicadaEvent,
} from '../events/ruta-publicada.event';
import {
  EVENTO_RUTA_USADA,
  RutaUsadaEvent,
} from '../events/ruta-usada.event';
import type { ParadaRutaDatos } from '../repositories/ruta.repository';
import { RutaRepository, type FilaRuta } from '../repositories/ruta.repository';
import { CalculoRutaService } from './calculo-ruta.service';
import { ItinerariosService } from './itinerarios.service';
import { RutaValidadorService } from './ruta-validador.service';

function aRuta(fila: FilaRuta): Ruta {
  return {
    id: fila.id,
    tipo: fila.tipo,
    estado: fila.estado,
    titulo: fila.titulo,
    descripcion: fila.descripcion ?? undefined,
    municipioId: fila.municipio_id,
    autor: { id: fila.autor_id, nombre: fila.autor_nombre },
    costoEstimado: Number(fila.costo_estimado),
    duracionMin: fila.duracion_min,
    usos: fila.usos,
    paradas: fila.paradas.map((parada) => ({
      ...parada,
      costoPromedio: Number(parada.costoPromedio),
    })),
    publicadaEn: fila.publicada_en
      ? new Date(fila.publicada_en).toISOString()
      : undefined,
    rutaOrigenId: fila.ruta_origen_id,
    version: fila.version,
    esDerivada: fila.es_derivada,
    atribucion: fila.atribucion,
  };
}

function esAdmin(usuario: UsuarioAutenticado): boolean {
  return usuario.roles.includes(Rol.Admin);
}

function esDueno(fila: FilaRuta, usuario: UsuarioAutenticado): boolean {
  return fila.autor_id === usuario.id;
}

/** UUID canónico: un id mal formado responde 404, nunca 500. */
function esUuid(valor: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    valor,
  );
}

/** Resultado de una derivación (OLA-2-B4). El contrato HTTP llega en B5. */
export interface RutaDerivada {
  id: string;
  rutaOrigenId: string;
  version: number;
  esDerivada: boolean;
  atribucion: string;
  titulo: string;
  paradas: Array<{ poiId: string; orden: number; duracionVisitaMin: number }>;
}

/**
 * Ciclo de vida de rutas (E-16…E-19 y E-15). `estado_ruta` solo cambia aquí,
 * siempre en transacción (BACK-04 §7).
 */
@Injectable()
export class RutasService {
  constructor(
    private readonly rutas: RutaRepository,
    private readonly catalogo: CatalogoService,
    private readonly calculo: CalculoRutaService,
    private readonly validador: RutaValidadorService,
    private readonly itinerarios: ItinerariosService,
    private readonly traslados: TrasladosService,
    private readonly eventos: EventEmitter2,
  ) {}

  /** E-16: crea un borrador. `admin` → original; `creador` → comunitaria. */
  async crear(
    usuario: UsuarioAutenticado,
    dto: CreateRutaDto,
  ): Promise<Ruta> {
    await this.validarMunicipio(dto.municipioId);
    const paradas = this.normalizarParadas(dto.paradas);
    await this.validarPoisExistentes(paradas);
    const calculo = await this.calculo.calcular(paradas);

    const fila = await this.rutas.insertar({
      autorId: usuario.id,
      tipo: esAdmin(usuario) ? TipoRuta.Original : TipoRuta.Comunitaria,
      titulo: dto.titulo.trim(),
      descripcion: dto.descripcion?.trim() || null,
      municipioId: dto.municipioId,
      costoEstimado: calculo.costoEstimado,
      duracionMin: calculo.duracionMin,
      paradas,
    });

    return aRuta(fila);
  }

  /** E-17: solo borradores y solo dueño o admin. */
  async actualizar(
    id: string,
    usuario: UsuarioAutenticado,
    dto: ActualizarRutaDto,
  ): Promise<Ruta> {
    if (!esUuid(id)) {
      throw noEncontrado();
    }
    const fila = await this.rutas.buscarPorId(id);
    if (!fila || (!esDueno(fila, usuario) && !esAdmin(usuario))) {
      throw noEncontrado();
    }
    if (fila.estado !== EstadoRuta.Borrador) {
      throw estadoInvalido('Solo se puede editar una ruta en borrador.');
    }

    const paradas =
      dto.paradas !== undefined
        ? this.normalizarParadas(dto.paradas)
        : fila.paradas.map(({ poiId, orden, duracionVisitaMin }) => ({
            poiId,
            orden,
            duracionVisitaMin,
          }));

    if (dto.municipioId !== undefined) {
      await this.validarMunicipio(dto.municipioId);
    }
    if (dto.paradas !== undefined) {
      await this.validarPoisExistentes(paradas);
    }
    const calculo = await this.calculo.calcular(paradas);

    const actualizada = await this.rutas.actualizar(id, {
      titulo: dto.titulo?.trim(),
      descripcion:
        dto.descripcion === undefined
          ? undefined
          : dto.descripcion.trim() || null,
      municipioId: dto.municipioId,
      costoEstimado: calculo.costoEstimado,
      duracionMin: calculo.duracionMin,
      paradas: dto.paradas !== undefined ? paradas : undefined,
    });
    if (!actualizada) {
      throw noEncontrado();
    }
    return aRuta(actualizada);
  }

  /** E-18: valida y publica en una transacción; evento tras el commit. */
  async publicar(
    id: string,
    usuario: UsuarioAutenticado,
  ): Promise<Ruta> {
    if (!esUuid(id)) {
      throw noEncontrado();
    }
    const fila = await this.rutas.buscarPorId(id);
    if (!fila || (!esDueno(fila, usuario) && !esAdmin(usuario))) {
      throw noEncontrado();
    }
    if (fila.estado !== EstadoRuta.Borrador) {
      throw estadoInvalido('Solo un borrador puede publicarse.');
    }

    await this.validador.validar(fila);
    const publicada = await this.rutas.transicionarPublicacion(id);
    if (!publicada) {
      throw estadoInvalido('La ruta cambió de estado antes de publicarse.');
    }

    const actualizada = await this.rutas.buscarPorId(id);
    if (!actualizada) {
      throw noEncontrado();
    }

    this.eventos.emit(
      EVENTO_RUTA_PUBLICADA,
      new RutaPublicadaEvent(
        actualizada.id,
        actualizada.autor_id,
        actualizada.tipo,
        actualizada.municipio_id,
      ),
    );
    return aRuta(actualizada);
  }

  /** E-15: publicada, o propia en cualquier estado; ajenas → 404. */
  async obtener(id: string, usuario: UsuarioAutenticado): Promise<Ruta> {
    if (!esUuid(id)) {
      throw noEncontrado();
    }
    const fila = await this.rutas.buscarPorId(id);
    if (
      !fila ||
      (fila.estado !== EstadoRuta.Publicada && !esDueno(fila, usuario))
    ) {
      throw noEncontrado();
    }
    return this.conTrazos(aRuta(fila));
  }

  /**
   * OLA-3-B3: agrega `polyline` por parada con los trazos ya calculados por el
   * worker (perfil `auto` por defecto). Si no hay trazo para el par, `null`.
   */
  private async conTrazos(ruta: Ruta): Promise<Ruta> {
    const pares = ruta.paradas
      .map((parada, indice) => {
        const anterior = ruta.paradas[indice - 1];
        return anterior === undefined
          ? null
          : { origenId: anterior.poiId, destinoId: parada.poiId };
      })
      .filter(
        (par): par is { origenId: string; destinoId: string } => par !== null,
      );
    if (pares.length === 0) {
      return ruta;
    }

    const trazos = await this.traslados.obtenerTramosDePares(pares, 'auto');
    return {
      ...ruta,
      paradas: ruta.paradas.map((parada, indice) => {
        const anterior = ruta.paradas[indice - 1];
        if (anterior === undefined) {
          return { ...parada, polyline: null };
        }
        const trazo = trazos.get(
          claveTramo(anterior.poiId, parada.poiId),
        );
        return { ...parada, polyline: trazo?.polyline ?? null };
      }),
    };
  }

  /** E-15: solo publicadas. */
  async listar(filtros: {
    municipioId?: number;
    tipo?: TipoRuta;
    page: number;
    limit: number;
  }): Promise<RespuestaPaginada<Ruta>> {
    const { filas, total } = await this.rutas.listar(filtros);
    return respuestaPaginada(filas.map(aRuta), {
      page: filtros.page,
      limit: filtros.limit,
      total,
    });
  }

  /** E-19: copia una ruta publicada a un itinerario del usuario. */
  async copiar(
    id: string,
    usuario: UsuarioAutenticado,
    dto: CopiarRutaDto,
  ): Promise<ItinerarioGuardado> {
    if (!esUuid(id)) {
      throw noEncontrado();
    }
    const fila = await this.rutas.buscarPorId(id);
    if (!fila || fila.estado !== EstadoRuta.Publicada) {
      throw noEncontrado();
    }

    const yaUsada = await this.itinerarios.existePorRutaDeUsuario(
      usuario.id,
      id,
    );
    const { itinerario, creado } = await this.itinerarios.crearDesdeRuta(
      usuario.id,
      fila,
      dto,
    );

    if (creado && !yaUsada) {
      await this.rutas.incrementarUsos(id);
      this.eventos.emit(
        EVENTO_RUTA_USADA,
        new RutaUsadaEvent(id, fila.autor_id, usuario.id, itinerario.id),
      );
    }
    return itinerario;
  }

  /**
   * OLA-2-B4: deriva una ruta visible (publicada o del propio usuario) a una
   * nueva ruta comunitaria en borrador, con `ruta_origen_id`, `version + 1`,
   * `es_derivada` y atribución al autor original. Sin endpoint: B5 expone
   * `POST /rutas/:id/derivar`.
   */
  async derivar(
    id: string,
    usuario: UsuarioAutenticado,
    titulo?: string,
  ): Promise<RutaDerivada> {
    if (!esUuid(id)) {
      throw noEncontrado();
    }
    const fila = await this.rutas.buscarPorId(id);
    if (
      !fila ||
      (fila.estado !== EstadoRuta.Publicada && !esDueno(fila, usuario))
    ) {
      throw noEncontrado();
    }

    // Una ruta sin paradas no se puede derivar a un plan utilizable.
    if (fila.paradas.length === 0) {
      throw new BadRequestException({
        codigo: 'RUTA_DERIVADA_INVALIDA',
        mensaje: 'La ruta original no tiene paradas que copiar.',
      });
    }

    const atribucion = `Basada en la ruta "${fila.titulo}" de ${fila.autor_nombre}`;
    const nueva = await this.rutas.derivar({
      origenId: id,
      autorId: usuario.id,
      titulo: titulo?.trim() || fila.titulo,
      atribucion,
    });
    if (!nueva) {
      throw noEncontrado();
    }

    return {
      id: nueva.id,
      rutaOrigenId: id,
      version: nueva.version,
      esDerivada: nueva.es_derivada,
      atribucion: nueva.atribucion ?? atribucion,
      titulo: nueva.titulo,
      paradas: nueva.paradas.map(({ poiId, orden, duracionVisitaMin }) => ({
        poiId,
        orden,
        duracionVisitaMin,
      })),
    };
  }

  /** API pública para BACK-06/otros módulos. */
  async obtenerRutaPublicada(id: string): Promise<Ruta | null> {
    if (!esUuid(id)) {
      return null;
    }
    const fila = await this.rutas.buscarPorId(id);
    return fila && fila.estado === EstadoRuta.Publicada ? aRuta(fila) : null;
  }

  async existeRuta(id: string): Promise<boolean> {
    if (!esUuid(id)) {
      return false;
    }
    return (await this.rutas.buscarPorId(id)) !== null;
  }

  private normalizarParadas(
    paradas: readonly { poiId: string; orden: number; duracionVisitaMin: number }[],
  ): ParadaRutaDatos[] {
    const ordenadas = [...paradas].sort((a, b) => a.orden - b.orden);
    const consecutivo = ordenadas.every(
      (parada, indice) => parada.orden === indice + 1,
    );
    const sinRepetir =
      new Set(ordenadas.map((parada) => parada.poiId)).size ===
      ordenadas.length;
    if (!consecutivo || !sinRepetir) {
      throw datosInvalidos(
        'paradas',
        'Las paradas deben tener orden consecutivo desde 1 y no repetir poiId.',
      );
    }
    return ordenadas.map(({ poiId, orden, duracionVisitaMin }) => ({
      poiId,
      orden,
      duracionVisitaMin,
    }));
  }

  private async validarMunicipio(municipioId: number): Promise<void> {
    const municipios = await this.catalogo.listarMunicipios();
    if (!municipios.some((municipio) => municipio.id === municipioId)) {
      throw datosInvalidos('municipioId', 'El municipio no existe.');
    }
  }

  private async validarPoisExistentes(
    paradas: readonly ParadaRutaDatos[],
  ): Promise<void> {
    const pois = await this.catalogo.obtenerPoisPorIds(
      paradas.map((parada) => parada.poiId),
    );
    const encontrados = new Set(pois.map((poi) => poi.id));
    const faltantes = paradas
      .map((parada) => parada.poiId)
      .filter((id) => !encontrados.has(id));
    if (faltantes.length > 0) {
      throw datosInvalidos(
        'paradas',
        `POI(s) inexistente(s): ${[...new Set(faltantes)].join(', ')}.`,
      );
    }
  }
}

function noEncontrado(): NotFoundException {
  return new NotFoundException({
    codigo: 'NO_ENCONTRADO',
    mensaje: 'Ruta no encontrada.',
  });
}

function estadoInvalido(mensaje: string): ConflictException {
  return new ConflictException({ codigo: 'ESTADO_INVALIDO', mensaje });
}

function datosInvalidos(campo: string, mensaje: string): BadRequestException {
  return new BadRequestException({
    codigo: 'DATOS_INVALIDOS',
    mensaje: 'Los datos enviados no son válidos.',
    detalles: [{ campo, mensaje }],
  });
}
