import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  ActualizarServicioPeticion,
  CrearServicioPeticion,
  RespuestaPaginada,
  Servicio,
  ServicioResumen,
} from '@trekko/contracts';
import type { UsuarioAutenticado } from '../../../common/decorators/usuario-actual.decorator';
import { respuestaPaginada } from '../../../common/dto/paginacion.dto';
import { CatalogoService } from '../../catalogo';
import { FichaRepository } from '../repositories/ficha.repository';
import { LugarRepository } from '../repositories/lugar.repository';
import { PrestadorRepository } from '../repositories/prestador.repository';
import type {
  CambiosServicio,
  FiltrosServicio,
  FilaServicio,
} from '../repositories/servicio.repository';
import { ServicioRepository } from '../repositories/servicio.repository';
import { FichasService } from './fichas.service';
import { aServicio, aServicioResumen } from './presentacion-ola2';

/** Servicios de un prestador (E-49). */
@Injectable()
export class ServiciosService {
  constructor(
    private readonly servicios: ServicioRepository,
    private readonly prestadores: PrestadorRepository,
    private readonly lugares: LugarRepository,
    private readonly fichas: FichasService,
    private readonly catalogo: CatalogoService,
    private readonly fichasRepo: FichaRepository,
  ) {}

  /** POST /servicios. */
  async crear(
    usuario: UsuarioAutenticado,
    dto: CrearServicioPeticion,
  ): Promise<Servicio> {
    const prestadorId = await this.resolverPrestador(usuario, dto.prestadorId);
    const lugar = await this.resolverLugar(dto.lugarId ?? null);

    const tieneUbicacion =
      lugar !== null ||
      dto.puntoEncuentro != null ||
      dto.areaCobertura != null;
    if (!tieneUbicacion) {
      throw servicioSinUbicacion();
    }
    if (dto.clase === 'renta' && dto.modalidad !== 'en_sitio') {
      throw datosInvalidos(
        'modalidad',
        "La clase 'renta' exige modalidad 'en_sitio'.",
      );
    }
    if (
      dto.areaCobertura != null &&
      dto.modalidad !== 'a_domicilio' &&
      dto.modalidad !== 'zona'
    ) {
      throw datosInvalidos(
        'areaCobertura',
        'El área de cobertura solo aplica a modalidades a_domicilio o zona.',
      );
    }

    const categoriaId =
      dto.categoriaSlug !== undefined
        ? (await this.resolverCategoria(dto.categoriaSlug)).id
        : (lugar?.categoria_id ?? null);
    const destinoId = dto.destinoId ?? lugar?.destino_id ?? null;

    const fila = await this.servicios.insertar({
      prestadorId,
      lugarId: dto.lugarId ?? null,
      nombre: dto.nombre.trim(),
      clase: dto.clase,
      modalidad: dto.modalidad,
      puntoEncuentro: dto.puntoEncuentro ?? null,
      areaCobertura: dto.areaCobertura ?? null,
      descripcion: dto.descripcion ?? null,
      categoriaId,
      destinoId,
      duracionMin: dto.duracionMin ?? null,
      duracionMax: dto.duracionMax ?? null,
      precio: dto.precio ?? null,
      unidadPrecio: dto.unidadPrecio ?? null,
      capacidad: dto.capacidad ?? null,
      idiomas: dto.idiomas ?? [],
      incluye: dto.incluye ?? [],
      requiereReserva: dto.requiereReserva ?? false,
      horario: dto.horario ?? null,
      temporada: dto.temporada ?? null,
      estado: dto.estado ?? 'publicado',
      esEjemplo: dto.esEjemplo ?? false,
      telefono: dto.telefono ?? null,
      whatsapp: dto.whatsapp ?? null,
      sitioWeb: dto.sitioWeb ?? null,
      instagram: dto.instagram ?? null,
    });

    const contexto = await this.fichas.contextoObligatorio(fila.id);
    return aServicio(fila, contexto);
  }

  /** PATCH /servicios/:id: dueño del prestador o admin. */
  async actualizar(
    id: string,
    usuario: UsuarioAutenticado,
    dto: ActualizarServicioPeticion,
  ): Promise<Servicio> {
    const actual = await this.obtenerPropio(id, usuario);
    const contexto = await this.fichas.contextoObligatorio(id);

    if (dto.lugarId !== undefined) {
      await this.resolverLugar(dto.lugarId);
    }

    const efectivo = {
      lugarId: dto.lugarId !== undefined ? dto.lugarId : actual.lugar_id,
      punto:
        dto.puntoEncuentro !== undefined
          ? dto.puntoEncuentro
          : actual.punto_lat !== null && actual.punto_lng !== null
            ? { lat: actual.punto_lat, lng: actual.punto_lng }
            : null,
      area:
        dto.areaCobertura !== undefined
          ? dto.areaCobertura
          : actual.area_geojson,
      clase: dto.clase ?? actual.clase,
      modalidad: dto.modalidad ?? actual.modalidad,
    };

    if (efectivo.lugarId === null && efectivo.punto === null && !efectivo.area) {
      throw servicioSinUbicacion();
    }
    if (efectivo.clase === 'renta' && efectivo.modalidad !== 'en_sitio') {
      throw datosInvalidos(
        'modalidad',
        "La clase 'renta' exige modalidad 'en_sitio'.",
      );
    }
    if (
      efectivo.area &&
      efectivo.modalidad !== 'a_domicilio' &&
      efectivo.modalidad !== 'zona'
    ) {
      throw datosInvalidos(
        'areaCobertura',
        'El área de cobertura solo aplica a modalidades a_domicilio o zona.',
      );
    }

    const cambios: CambiosServicio = {};
    if (dto.lugarId !== undefined) cambios.lugarId = dto.lugarId;
    if (dto.nombre !== undefined) cambios.nombre = dto.nombre.trim();
    if (dto.clase !== undefined) cambios.clase = dto.clase;
    if (dto.modalidad !== undefined) cambios.modalidad = dto.modalidad;
    if (dto.puntoEncuentro !== undefined) {
      cambios.puntoEncuentro = dto.puntoEncuentro;
    }
    if (dto.areaCobertura !== undefined) {
      cambios.areaCobertura = dto.areaCobertura;
    }
    if (dto.descripcion !== undefined) cambios.descripcion = dto.descripcion;
    if (dto.categoriaSlug !== undefined) {
      cambios.categoriaId = (
        await this.resolverCategoria(dto.categoriaSlug)
      ).id;
    }
    if (dto.destinoId !== undefined) cambios.destinoId = dto.destinoId;
    if (dto.duracionMin !== undefined) cambios.duracionMin = dto.duracionMin;
    if (dto.duracionMax !== undefined) cambios.duracionMax = dto.duracionMax;
    if (dto.precio !== undefined) cambios.precio = dto.precio;
    if (dto.unidadPrecio !== undefined) cambios.unidadPrecio = dto.unidadPrecio;
    if (dto.capacidad !== undefined) cambios.capacidad = dto.capacidad;
    if (dto.idiomas !== undefined) cambios.idiomas = dto.idiomas;
    if (dto.incluye !== undefined) cambios.incluye = dto.incluye;
    if (dto.requiereReserva !== undefined) {
      cambios.requiereReserva = dto.requiereReserva;
    }
    if (dto.horario !== undefined) cambios.horario = dto.horario;
    if (dto.temporada !== undefined) cambios.temporada = dto.temporada;
    if (dto.estado !== undefined) cambios.estado = dto.estado;
    if (dto.esEjemplo !== undefined) cambios.esEjemplo = dto.esEjemplo;
    if (dto.telefono !== undefined) cambios.telefono = dto.telefono;
    if (dto.whatsapp !== undefined) cambios.whatsapp = dto.whatsapp;
    if (dto.sitioWeb !== undefined) cambios.sitioWeb = dto.sitioWeb;
    if (dto.instagram !== undefined) cambios.instagram = dto.instagram;

    const fila = await this.servicios.actualizar(id, cambios);
    if (!fila) {
      throw noEncontrado();
    }
    return aServicio(fila, contexto);
  }

  /** DELETE /servicios/:id. */
  async eliminar(id: string, usuario: UsuarioAutenticado): Promise<void> {
    await this.obtenerPropio(id, usuario);
    await this.fichasRepo.eliminar(id);
  }

  /** GET /servicios (público; dueño/admin ven borradores). */
  async listar(
    filtros: FiltrosServicio,
  ): Promise<RespuestaPaginada<Servicio>> {
    const { filas, total } = await this.servicios.listar(filtros);
    return respuestaPaginada(
      await this.mapear(filas),
      { page: filtros.page, limit: filtros.limit, total },
    );
  }

  /** GET /prestadores/:id: servicios publicados resumidos. */
  async listarPublicadosDePrestador(prestadorId: string): Promise<Servicio[]> {
    const filas = await this.servicios.listarPublicadosPorPrestador(prestadorId);
    return this.mapear(filas);
  }

  /** GET /prestadores/:id: resumen sin resolver el contacto de cada ficha. */
  async listarResumenesPublicadosDePrestador(
    prestadorId: string,
  ): Promise<ServicioResumen[]> {
    const filas =
      await this.servicios.listarPublicadosPorPrestador(prestadorId);
    return filas.map(aServicioResumen);
  }

  /** Categoría por slug para los filtros públicos de `GET /servicios`. */
  async resolverCategoriaId(slug?: string): Promise<number | undefined> {
    if (!slug) {
      return undefined;
    }
    return (await this.resolverCategoria(slug)).id;
  }

  private async mapear(filas: FilaServicio[]): Promise<Servicio[]> {
    const resultado: Servicio[] = [];
    for (const fila of filas) {
      const contexto = await this.fichas.contextoObligatorio(fila.id);
      resultado.push(aServicio(fila, contexto));
    }
    return resultado;
  }

  private async obtenerPropio(
    id: string,
    usuario: UsuarioAutenticado,
  ): Promise<FilaServicio> {
    const contexto = await this.fichas.contextoObligatorio(id);
    if (contexto.tipo !== 'servicio') {
      throw noEncontrado();
    }
    if (!this.fichas.esPropietario(contexto, usuario)) {
      throw sinPermiso();
    }
    const fila = await this.servicios.buscarPorId(id);
    if (!fila) {
      throw noEncontrado();
    }
    return fila;
  }

  private async resolverPrestador(
    usuario: UsuarioAutenticado,
    prestadorId?: string,
  ): Promise<string> {
    if (prestadorId !== undefined) {
      const objetivo = await this.prestadores.buscarPorId(prestadorId);
      if (!objetivo) {
        throw datosInvalidos('prestadorId', 'El prestador no existe.');
      }
      if (
        !this.fichas.esAdmin(usuario) &&
        objetivo.usuario_id !== usuario.id
      ) {
        throw sinPermiso();
      }
      return objetivo.id;
    }

    const propio = await this.prestadores.buscarPorUsuario(usuario.id);
    if (!propio) {
      throw sinPermiso();
    }
    return propio.id;
  }

  private async resolverLugar(
    lugarId: string | null,
  ): Promise<{ categoria_id: number; destino_id: number } | null> {
    if (lugarId === null) {
      return null;
    }
    const lugar = await this.lugares.buscarPorFichaId(lugarId);
    if (!lugar) {
      throw datosInvalidos('lugarId', 'El lugar no existe.');
    }
    return lugar;
  }

  private async resolverCategoria(
    slug: string,
  ): Promise<{ id: number }> {
    const categorias = await this.catalogo.listarCategorias();
    const categoria = categorias.find((actual) => actual.slug === slug);
    if (!categoria) {
      throw datosInvalidos('categoriaSlug', `Categoría desconocida: ${slug}.`);
    }
    return categoria;
  }
}

function noEncontrado(): NotFoundException {
  return new NotFoundException({
    codigo: 'NO_ENCONTRADO',
    mensaje: 'Servicio no encontrado.',
  });
}

function sinPermiso(): ForbiddenException {
  return new ForbiddenException({
    codigo: 'SIN_PERMISO',
    mensaje: 'No tienes permiso sobre este recurso.',
  });
}

/** Error de contrato final (OLA-4-B1): servicio sin lugar, punto ni área. */
function servicioSinUbicacion(): BadRequestException {
  return new BadRequestException({
    codigo: 'SERVICIO_SIN_UBICACION',
    mensaje:
      'Un servicio necesita lugar, punto de encuentro o área de cobertura.',
  });
}

function datosInvalidos(campo: string, mensaje: string): BadRequestException {
  return new BadRequestException({
    codigo: 'DATOS_INVALIDOS',
    mensaje: 'Los datos enviados no son válidos.',
    detalles: [{ campo, mensaje }],
  });
}
