import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  AlternativasCercanasPeticion,
  CategoriaPublica,
  ContactoPoi,
  Horario,
  MunicipioPublico,
  OrigenContactoPoi,
  PoiCatalogo,
  PoiDelta,
  PoiDetalle,
  PoiResumen,
  PuntuacionPoiPeticion,
  RespuestaPaginada,
} from '@trekko/contracts';
import { respuestaPaginada } from '../../../common/dto/paginacion.dto';
import type { PoiCercanosQueryDto } from '../dto/poi-cercanos.query.dto';
import type { PoiListadoQueryDto } from '../dto/poi-listado.query.dto';
import type {
  FilaPoiCatalogo,
  FilaPoiDelta,
  FilaPoiDetalle,
  FilaPoiResumen,
} from '../repositories/poi.repository';
import { PoiRepository } from '../repositories/poi.repository';
import { CategoriaRepository } from '../repositories/categoria.repository';
import { MunicipioRepository } from '../repositories/municipio.repository';
import { EnlacesContactoService } from './enlaces-contacto.service';
import { HorarioService } from './horario.service';

/** UUID canónico (cualquier versión): la BD usa gen_random_uuid() v4. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function esUuid(valor: string): boolean {
  return UUID.test(valor);
}

function redondearDos(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, valor));
}

/**
 * Casos de uso del catálogo y los POIs (BACK-03 t4–t8).
 * No ejecuta SQL: delega en repositories y concentra las reglas de negocio.
 */
@Injectable()
export class CatalogoService {
  constructor(
    private readonly pois: PoiRepository,
    private readonly categorias: CategoriaRepository,
    private readonly municipios: MunicipioRepository,
    private readonly horario: HorarioService,
    private readonly enlaces: EnlacesContactoService,
  ) {}

  /** E-08: búsqueda por cercanía con filtros y paginación. */
  async obtenerCercanos(
    dto: PoiCercanosQueryDto,
  ): Promise<RespuestaPaginada<PoiResumen>> {
    const slugs = this.separarCategorias(dto.categoria);
    await this.validarCategorias(slugs);

    const filas = await this.pois.buscarCercanos({
      lat: dto.lat,
      lng: dto.lng,
      radioM: dto.radioM,
      categoriaSlugs: slugs.length > 0 ? slugs : undefined,
      costoMax: dto.costoMax,
      municipioId: dto.municipioId,
      orden: dto.orden,
    });

    const ahora = new Date();
    const instante = dto.abiertoEn ? new Date(dto.abiertoEn) : undefined;
    if (instante && Number.isNaN(instante.getTime())) {
      throw datosInvalidos('abiertoEn', 'Debe ser una fecha ISO 8601 válida.');
    }

    // `null` (horario desconocido) se conserva: no se puede afirmar que cierre.
    const filtradas = instante
      ? filas.filter(
          (fila) => this.horario.estaAbierto(fila.horario, instante) !== false,
        )
      : filas;

    const inicio = (dto.page - 1) * dto.limit;
    const data = filtradas
      .slice(inicio, inicio + dto.limit)
      .map((fila) => this.aResumen(fila, ahora));

    return respuestaPaginada(data, {
      page: dto.page,
      limit: dto.limit,
      total: filtradas.length,
    });
  }

  /** E-09: ficha con contacto directo y resumen del negocio. */
  async obtenerDetalle(id: string): Promise<PoiDetalle> {
    // Un UUID inválido responde 404, nunca 500 (BACK-03 t5).
    if (!esUuid(id)) {
      throw noEncontrado();
    }

    const fila = await this.pois.buscarDetalleActivo(id);
    if (!fila) {
      throw noEncontrado();
    }

    return this.aDetalle(fila);
  }

  /** E-10: listado y delta para la caché local. */
  async listar(dto: PoiListadoQueryDto): Promise<RespuestaPaginada<PoiDelta>> {
    const slugs = this.separarCategorias(dto.categoria);
    await this.validarCategorias(slugs);

    const actualizadoDesde = dto.actualizadoDesde
      ? new Date(dto.actualizadoDesde)
      : undefined;
    if (actualizadoDesde && Number.isNaN(actualizadoDesde.getTime())) {
      throw datosInvalidos(
        'actualizadoDesde',
        'Debe ser una fecha ISO 8601 válida.',
      );
    }

    const { filas, total } = await this.pois.buscarListado({
      municipioId: dto.municipioId,
      categoriaSlugs: slugs.length > 0 ? slugs : undefined,
      costoMax: dto.costoMax,
      q: dto.q,
      actualizadoDesde,
      page: dto.page,
      limit: dto.limit,
    });

    const ahora = new Date();
    return respuestaPaginada(
      filas.map((fila) => this.aDelta(fila, ahora)),
      { page: dto.page, limit: dto.limit, total },
    );
  }

  /** E-11. */
  listarCategorias(): Promise<CategoriaPublica[]> {
    return this.categorias.listar();
  }

  /** E-11. */
  listarMunicipios(): Promise<MunicipioPublico[]> {
    return this.municipios.listar();
  }

  /**
   * API pública (BACK-04): POIs por id, incluidos los inactivos, en el orden
   * de entrada y sin duplicados.
   */
  async obtenerPoisPorIds(ids: string[]): Promise<PoiCatalogo[]> {
    const unicos = [...new Set(ids.filter(esUuid))];
    if (unicos.length === 0) {
      return [];
    }

    const filas = await this.pois.buscarPorIds(unicos);
    const porId = new Map(filas.map((fila) => [fila.id, fila]));

    return unicos
      .map((id) => porId.get(id))
      .filter((fila): fila is FilaPoiCatalogo => fila !== undefined)
      .map((fila) => this.aCatalogo(fila));
  }

  /**
   * API pública (BACK-04): `true` solo si TODOS los ids existen y están
   * activos (semántica útil para validar una ruta). Lista vacía → false.
   */
  async existenPoisActivos(ids: string[]): Promise<boolean> {
    const unicos = [...new Set(ids)];
    if (unicos.length === 0 || unicos.some((id) => !esUuid(id))) {
      return false;
    }

    const activos = await this.pois.contarActivosPorIds(unicos);
    return activos === unicos.length;
  }

  /** API pública (BACK-04): POIs activos alrededor de otro, sin incluirlo. */
  async alternativasCercanas(
    poiId: string,
    peticion: AlternativasCercanasPeticion,
  ): Promise<PoiResumen[]> {
    if (!esUuid(poiId)) {
      throw noEncontrado();
    }

    const origen = await this.pois.buscarUbicacion(poiId);
    if (!origen) {
      throw noEncontrado();
    }

    const filas = await this.pois.buscarAlternativas(
      origen,
      limitar(peticion.radioM, 100, 50000),
      limitar(Math.trunc(peticion.limite), 1, 50),
      peticion.categoriaId,
    );

    const ahora = new Date();
    return filas.map((fila) => this.aResumen(fila, ahora));
  }

  /**
   * API pública (BACK-04): candidatos activos de un municipio para el
   * generador. El filtro de intereses, día y horarios lo aplica el núcleo puro.
   */
  async obtenerCandidatosItinerario(peticion: {
    municipioId: number;
    categoriaSlugs?: string[];
  }): Promise<PoiCatalogo[]> {
    const slugs = peticion.categoriaSlugs?.filter((slug) => slug.length > 0);
    if (slugs && slugs.length > 0) {
      await this.validarCategorias(slugs);
    }

    const filas = await this.pois.buscarCandidatosItinerario(
      peticion.municipioId,
      slugs && slugs.length > 0 ? [...new Set(slugs)] : undefined,
    );
    return filas.map((fila) => this.aCatalogo(fila));
  }

  /**
   * API pública (BACK-08): persiste la puntuación ponderada de reseñas.
   * No toca `destacado` ni ningún dato de usuario. Entradas inválidas o un
   * poiId que no sea UUID se ignoran (evento interno, sin 500).
   */
  async actualizarPuntuacion(
    poiId: string,
    datos: PuntuacionPoiPeticion,
  ): Promise<void> {
    if (!esUuid(poiId)) {
      return;
    }

    const numResenas = Math.max(0, Math.trunc(datos.numResenas));
    const calificacionPromedio = redondearDos(
      limitar(datos.calificacionPromedio, 0, 5),
    );
    const puntuacionVisible =
      datos.puntuacionVisible === null
        ? null
        : redondearDos(limitar(datos.puntuacionVisible, 0, 5));

    await this.pois.actualizarPuntuacion(poiId, {
      numResenas,
      calificacionPromedio,
      puntuacionVisible,
    });
  }

  private separarCategorias(categoria?: string): string[] {
    if (!categoria) {
      return [];
    }
    return [...new Set(categoria.split(',').filter((slug) => slug.length > 0))];
  }

  /** Valida cada slug contra `categoria`; desconocido → 400 con detalles. */
  private async validarCategorias(slugs: string[]): Promise<void> {
    if (slugs.length === 0) {
      return;
    }

    const existentes = new Set(await this.categorias.listarSlugs());
    const desconocidas = slugs.filter((slug) => !existentes.has(slug));
    if (desconocidas.length > 0) {
      throw datosInvalidos(
        'categoria',
        `Categoría(s) desconocida(s): ${desconocidas.join(', ')}.`,
      );
    }
  }

  private aResumen(fila: FilaPoiResumen, ahora: Date): PoiResumen {
    const contacto = this.contactoDeFila(fila);
    const resumen: PoiResumen = {
      id: fila.id,
      nombre: fila.nombre,
      categoria: {
        id: fila.categoria_id,
        slug: fila.categoria_slug,
        nombre: fila.categoria_nombre,
      },
      municipioId: fila.municipio_id,
      destinoId: fila.destino_id,
      ubicacion: { lat: Number(fila.lat), lng: Number(fila.lng) },
      costoPromedio: Number(fila.costo_promedio),
      abiertoAhora: this.horario.estaAbierto(this.horarioDe(fila), ahora),
      destacado: fila.destacado,
      esEjemplo: fila.es_ejemplo,
      puntuacionVisible:
        fila.puntuacion_visible === null
          ? null
          : Number(fila.puntuacion_visible),
      numResenas: fila.num_resenas,
      imagenUrl: fila.imagen_url,
      enlaces: this.enlaces.construir(contacto),
    };

    if (fila.distancia_m !== undefined) {
      resumen.distanciaM = Math.round(fila.distancia_m);
    }

    return resumen;
  }

  private aDelta(fila: FilaPoiDelta, ahora: Date): PoiDelta {
    return {
      ...this.aResumen(fila, ahora),
      activo: fila.activo,
      actualizadoEn: new Date(fila.actualizado_en).toISOString(),
      horario: this.horarioDe(fila),
      duracionVisitaMin: fila.duracion_visita_min,
    };
  }

  private aDetalle(fila: FilaPoiDetalle): PoiDetalle {
    const horario = this.horarioDe(fila);
    const origen = this.origenContacto(fila);
    return {
      ...this.aResumen(fila, new Date()),
      descripcion: fila.descripcion ?? '',
      direccion: fila.direccion ?? '',
      horario,
      contacto: this.contactoDeFila(fila),
      contactoOrigen: origen,
      fotos: fila.fotos ?? [],
      duracionVisitaMin: fila.duracion_visita_min,
      puntoSeguro: fila.punto_seguro,
      negocio:
        fila.negocio_id !== null
          ? {
              id: fila.negocio_id,
              nombre: fila.negocio_nombre ?? '',
              verificado: fila.negocio_verificado ?? false,
            }
          : null,
      resenas: { total: 0, items: [] },
    };
  }

  /**
   * Contacto con precedencia `ficha → negocio` (OLA-1). Las columnas nuevas
   * mandan; el JSON de la ficha y el del negocio se conservan como respaldo.
   */
  private contactoDeFila(fila: FilaPoiResumen): ContactoPoi {
    return this.contactoConOrigen(fila).contacto;
  }

  private origenContacto(fila: FilaPoiResumen): OrigenContactoPoi | null {
    return this.contactoConOrigen(fila).origen;
  }

  private contactoConOrigen(fila: FilaPoiResumen): {
    contacto: ContactoPoi;
    origen: OrigenContactoPoi | null;
  } {
    const propio: ContactoPoi = {};
    if (fila.telefono) propio.telefono = fila.telefono;
    if (fila.whatsapp) propio.whatsapp = fila.whatsapp;
    if (fila.sitio_web) propio.sitioWeb = fila.sitio_web;
    if (Object.keys(propio).length === 0) {
      Object.assign(propio, fila.contacto ?? {});
    }

    const saneadoPropio = this.enlaces.sanear(propio);
    if (Object.keys(saneadoPropio).length > 0) {
      return { contacto: saneadoPropio, origen: 'lugar' };
    }

    const saneadoNegocio = this.enlaces.sanear(fila.negocio_contacto ?? {});
    if (Object.keys(saneadoNegocio).length > 0) {
      return { contacto: saneadoNegocio, origen: 'negocio' };
    }

    return { contacto: {}, origen: null };
  }

  private aCatalogo(fila: FilaPoiCatalogo): PoiCatalogo {
    return {
      id: fila.id,
      nombre: fila.nombre,
      categoriaId: fila.categoria_id,
      categoriaSlug: fila.categoria_slug,
      tipoGasto: fila.tipo_gasto,
      municipioId: fila.municipio_id,
      ubicacion: { lat: Number(fila.lat), lng: Number(fila.lng) },
      costoPromedio: Number(fila.costo_promedio),
      duracionVisitaMin: fila.duracion_visita_min,
      horario: this.horarioDe(fila),
      puntoSeguro: fila.punto_seguro,
      puntuacionVisible:
        fila.puntuacion_visible === null
          ? null
          : Number(fila.puntuacion_visible),
      activo: fila.activo,
      negocioId: fila.negocio_id,
    };
  }

  /** Normaliza el jsonb almacenado; `{}` = desconocido (HorarioService → null). */
  private horarioDe(fila: { horario: Horario | null }): Horario {
    if (!fila.horario || typeof fila.horario !== 'object') {
      return {} as Horario;
    }
    return fila.horario;
  }
}

function noEncontrado(): NotFoundException {
  return new NotFoundException({
    codigo: 'NO_ENCONTRADO',
    mensaje: 'POI no encontrado.',
  });
}

function datosInvalidos(campo: string, mensaje: string): BadRequestException {
  return new BadRequestException({
    codigo: 'DATOS_INVALIDOS',
    mensaje: 'Los datos enviados no son válidos.',
    detalles: [{ campo, mensaje }],
  });
}
