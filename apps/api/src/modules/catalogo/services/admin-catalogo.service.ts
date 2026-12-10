import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  PATRON_TELEFONO_E164,
  type ContactoPoi,
  type Horario,
  type RespuestaPaginada,
} from '@trekko/contracts';
import { respuestaPaginada } from '../../../common/dto/paginacion.dto';
import { ActualizarPoiAdminDto } from '../dto/actualizar-poi-admin.dto';
import { CrearPoiAdminDto } from '../dto/crear-poi-admin.dto';
import { validarHorario } from '../dto/horario.dto';
import { PoiAdminDto } from '../dto/poi-admin.dto';
import type { AdminPoiQueryDto } from '../dto/admin-poi.query.dto';
import { CategoriaRepository } from '../repositories/categoria.repository';
import { MunicipioRepository } from '../repositories/municipio.repository';
import type {
  CambiosPoiAdmin,
  DatosPoiAdmin,
  FilaPoiAdmin,
} from '../repositories/poi.repository';
import { PoiRepository } from '../repositories/poi.repository';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Caja geográfica que valida A-02 (configurable por entorno, B0105-01). */
export interface PoiBbox {
  minLat: number;
  minLng: number;
  maxLat: number;
  maxLng: number;
}

/** Token de inyección de la caja geográfica. */
export const CONFIG_POI_BBOX = Symbol('CONFIG_POI_BBOX');

/** Fila del CSV ya convertida a tipos; `linea` es la del archivo original. */
export interface FilaImportacionPoi {
  linea: number;
  datos: DatosPoiImportado;
}

/** Datos del CSV antes de resolver `categoria_slug` y `municipio_clave`. */
export interface DatosPoiImportado {
  nombre: string;
  categoriaSlug: string;
  municipioClave: string;
  lat: number;
  lng: number;
  costoPromedio: number;
  duracionVisitaMin: number;
  horario: Horario;
  telefono?: string;
  whatsapp?: string;
  direccion?: string;
  descripcion?: string;
}

export interface ErrorImportacionPoi {
  linea: number;
  campo: string;
  mensaje: string;
}

export interface ResultadoImportacionPoi {
  /** Filas válidas (en `--dry-run` es el total que se habría procesado). */
  validas: number;
  insertados: number;
  existentes: number;
  errores: ErrorImportacionPoi[];
}

/**
 * Reglas de A-02 y del importador CSV (BACK-05 t2/t3).
 * Vive en `catalogo` porque es el único módulo que escribe `poi`.
 */
@Injectable()
export class AdminCatalogoService {
  private readonly logger = new Logger(AdminCatalogoService.name);

  constructor(
    private readonly pois: PoiRepository,
    private readonly categorias: CategoriaRepository,
    private readonly municipios: MunicipioRepository,
    @Inject(CONFIG_POI_BBOX) private readonly bbox: PoiBbox,
  ) {}

  async listarAdmin(
    filtros: AdminPoiQueryDto,
  ): Promise<RespuestaPaginada<PoiAdminDto>> {
    const { filas, total } = await this.pois.listarAdmin({
      page: filtros.page,
      limit: filtros.limit,
      activo:
        filtros.activo === undefined
          ? undefined
          : filtros.activo === 'true',
      esEjemplo:
        filtros.esEjemplo === undefined
          ? undefined
          : filtros.esEjemplo === 'true',
      destinoId: filtros.destinoId,
      q: filtros.q,
    });
    return respuestaPaginada(
      filas.map(PoiAdminDto.desde),
      { page: filtros.page, limit: filtros.limit, total },
    );
  }

  /** POST /admin/pois */
  async crear(
    dto: CrearPoiAdminDto,
    adminId: string,
  ): Promise<PoiAdminDto> {
    const datos = await this.validarCreacion(dto);
    const fila = await this.pois.insertarAdmin(datos);
    this.registrarBitacora('poi.crear', adminId, fila.id, [
      'nombre',
      'categoria',
      'municipio',
      'ubicacion',
      'horario',
      'contacto',
      ...(datos.negocioId ? ['negocioId'] : []),
    ]);
    return PoiAdminDto.desde(fila);
  }

  /** PATCH /admin/pois/:id */
  async actualizar(
    id: string,
    dto: ActualizarPoiAdminDto,
    adminId: string,
  ): Promise<PoiAdminDto> {
    await this.buscarObligatorio(id);
    const cambios = await this.validarActualizacion(dto);

    if (Object.keys(cambios).length === 0) {
      throw datosInvalidos(
        'cuerpo',
        'Debe indicar al menos un campo para actualizar.',
      );
    }

    const fila = await this.pois.actualizarAdmin(id, cambios);
    if (!fila) {
      throw noEncontrado();
    }

    this.registrarBitacora(
      'poi.actualizar',
      adminId,
      fila.id,
      Object.keys(cambios),
    );
    return PoiAdminDto.desde(fila);
  }

  /** DELETE /admin/pois/:id: baja lógica (`activo=false`). */
  async darDeBaja(id: string, adminId: string): Promise<PoiAdminDto> {
    if (!UUID.test(id)) {
      throw noEncontrado();
    }

    const fila = await this.pois.darDeBaja(id);
    if (!fila) {
      throw noEncontrado();
    }

    this.registrarBitacora('poi.baja', adminId, fila.id, ['activo']);
    return PoiAdminDto.desde(fila);
  }

  /**
   * Importación en lote: valida TODAS las filas antes de escribir; si hay al
   * menos un error no se inserta nada (decisión B0105-10). Las filas que ya
   * existían por `(nombre, municipio, ubicación)` se omiten.
   */
  async importar(
    filas: FilaImportacionPoi[],
    opciones: { seco?: boolean } = {},
  ): Promise<ResultadoImportacionPoi> {
    const categorias = await this.categorias.listar();
    const municipios = await this.municipios.listar();
    const porSlug = new Map(categorias.map((categoria) => [categoria.slug, categoria]));
    const porClave = new Map(municipios.map((municipio) => [municipio.clave, municipio]));

    const errores: ErrorImportacionPoi[] = [];
    const validas: DatosPoiAdmin[] = [];
    const bbox = this.bbox;

    for (const fila of filas) {
      const { datos, linea } = fila;
      const categoria = porSlug.get(datos.categoriaSlug);
      const municipio = porClave.get(datos.municipioClave);

      if (datos.nombre.trim().length < 2 || datos.nombre.length > 150) {
        errores.push({
          linea,
          campo: 'nombre',
          mensaje: 'Debe tener entre 2 y 150 caracteres.',
        });
      }
      if (!categoria) {
        errores.push({
          linea,
          campo: 'categoria_slug',
          mensaje: `Categoría desconocida: ${datos.categoriaSlug}.`,
        });
      }
      if (!municipio) {
        errores.push({
          linea,
          campo: 'municipio_clave',
          mensaje: `Municipio desconocido: ${datos.municipioClave}.`,
        });
      }
      if (
        !Number.isFinite(datos.lat) ||
        !Number.isFinite(datos.lng) ||
        datos.lat < bbox.minLat ||
        datos.lat > bbox.maxLat ||
        datos.lng < bbox.minLng ||
        datos.lng > bbox.maxLng
      ) {
        errores.push({
          linea,
          campo: 'lat',
          mensaje: `Las coordenadas deben estar dentro de Aguascalientes (${bbox.minLat}..${bbox.maxLat}, ${bbox.minLng}..${bbox.maxLng}).`,
        });
      }
      if (!Number.isFinite(datos.costoPromedio) || datos.costoPromedio < 0) {
        errores.push({
          linea,
          campo: 'costo_promedio',
          mensaje: 'Debe ser un número mayor o igual a 0.',
        });
      }
      if (
        !Number.isInteger(datos.duracionVisitaMin) ||
        datos.duracionVisitaMin <= 0
      ) {
        errores.push({
          linea,
          campo: 'duracion_visita_min',
          mensaje: 'Debe ser un entero mayor que 0.',
        });
      }
      const erroresHorario = validarHorario(datos.horario);
      if (erroresHorario.length > 0) {
        errores.push({
          linea,
          campo: 'horario_json',
          mensaje: erroresHorario.join(' '),
        });
      }
      if (datos.telefono && !PATRON_TELEFONO_E164.test(datos.telefono)) {
        errores.push({
          linea,
          campo: 'telefono',
          mensaje: 'Debe tener formato E.164 (p. ej. +524491234567).',
        });
      }
      if (datos.whatsapp && !PATRON_TELEFONO_E164.test(datos.whatsapp)) {
        errores.push({
          linea,
          campo: 'whatsapp',
          mensaje: 'Debe tener formato E.164 (p. ej. +524491234567).',
        });
      }

      if (categoria && municipio) {
        validas.push({
          nombre: datos.nombre,
          descripcion: datos.descripcion?.trim() ? datos.descripcion : null,
          categoriaId: categoria.id,
          municipioId: municipio.id,
          lat: datos.lat,
          lng: datos.lng,
          costoPromedio: datos.costoPromedio,
          duracionVisitaMin: datos.duracionVisitaMin,
          horario: datos.horario,
          contacto: this.contactoDe(datos.telefono, datos.whatsapp),
          direccion: datos.direccion?.trim() ? datos.direccion : null,
          negocioId: null,
        });
      }
    }

    if (errores.length > 0) {
      return { validas: 0, insertados: 0, existentes: 0, errores };
    }

    if (opciones.seco) {
      return {
        validas: validas.length,
        insertados: 0,
        existentes: 0,
        errores: [],
      };
    }

    const resultado = await this.pois.insertarLoteIdempotente(validas);
    this.logger.log(
      {
        bitacora: 'anfitriones',
        accion: 'poi.importar',
        filas: filas.length,
        insertados: resultado.insertados,
        existentes: resultado.existentes,
      },
      AdminCatalogoService.name,
    );
    return { validas: validas.length, ...resultado, errores: [] };
  }

  private async validarCreacion(
    dto: CrearPoiAdminDto,
  ): Promise<DatosPoiAdmin> {
    const categoria = await this.buscarCategoria(dto.categoriaSlug);
    await this.validarMunicipio(dto.municipioId);
    await this.validarNegocio(dto.negocioId);
    this.validarBbox(dto.lat, dto.lng);

    const erroresHorario = dto.horario ? validarHorario(dto.horario) : [];
    if (erroresHorario.length > 0) {
      throw datosInvalidos('horario', erroresHorario.join(' '));
    }

    return {
      nombre: dto.nombre,
      descripcion: dto.descripcion?.trim() ? dto.descripcion : null,
      categoriaId: categoria.id,
      municipioId: dto.municipioId,
      lat: dto.lat,
      lng: dto.lng,
      costoPromedio: dto.costoPromedio ?? 0,
      duracionVisitaMin: dto.duracionVisitaMin ?? 60,
      horario: dto.horario ?? ({} as Horario),
      contacto: this.contactoDe(dto.telefono, dto.whatsapp),
      direccion: dto.direccion?.trim() ? dto.direccion : null,
      negocioId: dto.negocioId ?? null,
    };
  }

  private async validarActualizacion(
    dto: ActualizarPoiAdminDto,
  ): Promise<CambiosPoiAdmin> {
    const cambios: CambiosPoiAdmin = {};

    if (dto.nombre !== undefined) {
      cambios.nombre = dto.nombre;
    }
    if (dto.descripcion !== undefined) {
      cambios.descripcion = dto.descripcion;
    }
    if (dto.categoriaSlug !== undefined) {
      cambios.categoriaId = (await this.buscarCategoria(dto.categoriaSlug)).id;
    }
    if (dto.municipioId !== undefined) {
      await this.validarMunicipio(dto.municipioId);
      cambios.municipioId = dto.municipioId;
    }
    if (dto.negocioId !== undefined) {
      await this.validarNegocio(dto.negocioId);
      cambios.negocioId = dto.negocioId;
    }

    const tieneLat = dto.lat !== undefined;
    const tieneLng = dto.lng !== undefined;
    if (tieneLat !== tieneLng) {
      throw datosInvalidos(
        'ubicacion',
        'lat y lng deben enviarse juntos.',
      );
    }
    if (tieneLat && tieneLng) {
      this.validarBbox(dto.lat as number, dto.lng as number);
      cambios.lat = dto.lat as number;
      cambios.lng = dto.lng as number;
    }

    if (dto.costoPromedio !== undefined) {
      cambios.costoPromedio = dto.costoPromedio;
    }
    if (dto.duracionVisitaMin !== undefined) {
      cambios.duracionVisitaMin = dto.duracionVisitaMin;
    }
    if (dto.horario !== undefined) {
      const erroresHorario = validarHorario(dto.horario);
      if (erroresHorario.length > 0) {
        throw datosInvalidos('horario', erroresHorario.join(' '));
      }
      cambios.horario = dto.horario;
    }
    if (dto.telefono !== undefined || dto.whatsapp !== undefined) {
      cambios.contacto = this.contactoDe(dto.telefono, dto.whatsapp);
    }
    if (dto.direccion !== undefined) {
      cambios.direccion = dto.direccion;
    }
    if (dto.activo !== undefined) {
      cambios.activo = dto.activo;
    }

    return cambios;
  }

  private async buscarObligatorio(id: string): Promise<FilaPoiAdmin> {
    if (!UUID.test(id)) {
      throw noEncontrado();
    }
    const fila = await this.pois.buscarAdminPorId(id);
    if (!fila) {
      throw noEncontrado();
    }
    return fila;
  }

  private async buscarCategoria(slug: string) {
    const categorias = await this.categorias.listar();
    const categoria = categorias.find((actual) => actual.slug === slug);
    if (!categoria) {
      throw datosInvalidos(
        'categoriaSlug',
        `Categoría desconocida: ${slug}.`,
      );
    }
    return categoria;
  }

  private async validarMunicipio(id: number): Promise<void> {
    const municipios = await this.municipios.listar();
    if (!municipios.some((municipio) => municipio.id === id)) {
      throw datosInvalidos('municipioId', 'El municipio indicado no existe.');
    }
  }

  private async validarNegocio(id: string | undefined): Promise<void> {
    if (id === undefined) {
      return;
    }
    if (!UUID.test(id)) {
      throw datosInvalidos('negocioId', 'El negocio indicado no existe.');
    }
    const existentes = await this.pois.negociosExistentes([id]);
    if (!existentes.has(id)) {
      throw datosInvalidos('negocioId', 'El negocio indicado no existe.');
    }
  }

  private validarBbox(lat: number, lng: number): void {
    const bbox = this.bbox;
    if (
      lat < bbox.minLat ||
      lat > bbox.maxLat ||
      lng < bbox.minLng ||
      lng > bbox.maxLng
    ) {
      throw datosInvalidos(
        'ubicacion',
        `Las coordenadas deben estar dentro de Aguascalientes (${bbox.minLat}..${bbox.maxLat}, ${bbox.minLng}..${bbox.maxLng}).`,
      );
    }
  }

  private contactoDe(
    telefono: string | undefined,
    whatsapp: string | undefined,
  ): ContactoPoi {
    const contacto: ContactoPoi = {};
    if (telefono !== undefined) {
      contacto.telefono = telefono;
    }
    if (whatsapp !== undefined) {
      contacto.whatsapp = whatsapp;
    }
    return contacto;
  }

  private registrarBitacora(
    accion: string,
    adminId: string,
    poiId: string,
    campos: string[],
  ): void {
    this.logger.log(
      {
        bitacora: 'anfitriones',
        accion,
        adminId,
        poiId,
        campos,
      },
      AdminCatalogoService.name,
    );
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
