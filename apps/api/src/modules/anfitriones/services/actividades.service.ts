import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  Actividad,
  ActualizarActividadPeticion,
  CrearActividadPeticion,
  RespuestaPaginada,
} from '@trekko/contracts';
import type { UsuarioAutenticado } from '../../../common/decorators/usuario-actual.decorator';
import { respuestaPaginada } from '../../../common/dto/paginacion.dto';
import { CatalogoService } from '../../catalogo';
import {
  FichaRepository,
  type ContextoFicha,
} from '../repositories/ficha.repository';
import { LugarRepository } from '../repositories/lugar.repository';
import { ServicioRepository } from '../repositories/servicio.repository';
import type {
  CambiosActividad,
  FiltrosActividad,
} from '../repositories/actividad.repository';
import { ActividadRepository } from '../repositories/actividad.repository';
import { FichasService } from './fichas.service';
import { aActividad } from './presentacion-ola2';

/** Actividades en un lugar, sendero o con un prestador (E-50). */
@Injectable()
export class ActividadesService {
  constructor(
    private readonly actividades: ActividadRepository,
    private readonly servicios: ServicioRepository,
    private readonly lugares: LugarRepository,
    private readonly fichas: FichasService,
    private readonly fichasRepo: FichaRepository,
    private readonly catalogo: CatalogoService,
  ) {}

  /** POST /actividades. */
  async crear(
    usuario: UsuarioAutenticado,
    dto: CrearActividadPeticion,
  ): Promise<Actividad> {
    const lugar = await this.resolverLugar(dto.lugarId ?? null);
    const servicio = await this.resolverServicio(dto.servicioId ?? null);
    await this.validarPermisoCreacion(usuario, lugar?.id ?? null, servicio);

    const categoriaId =
      dto.categoriaSlug !== undefined
        ? (await this.resolverCategoria(dto.categoriaSlug)).id
        : (lugar?.categoria_id ?? null);
    const destinoId =
      dto.destinoId ?? lugar?.destino_id ?? null;

    const fila = await this.actividades.insertar({
      lugarId: dto.lugarId ?? null,
      servicioId: dto.servicioId ?? null,
      nombre: dto.nombre.trim(),
      modo: dto.modo,
      sendero: dto.sendero ?? null,
      dificultad: dto.dificultad ?? null,
      descripcion: dto.descripcion ?? null,
      categoriaId,
      destinoId,
      duracionMin: dto.duracionMin ?? null,
      duracionMax: dto.duracionMax ?? null,
      temporada: dto.temporada ?? null,
      requiereEquipo: dto.requiereEquipo ?? false,
      edadMin: dto.edadMin ?? null,
      costo: dto.costo ?? null,
      esRecomendacion: dto.esRecomendacion ?? false,
      estado: dto.estado ?? 'publicado',
      esEjemplo: dto.esEjemplo ?? false,
    });

    const contexto = await this.fichas.contextoObligatorio(fila.id);
    return aActividad(fila, contexto);
  }

  /** PATCH /actividades/:id. */
  async actualizar(
    id: string,
    usuario: UsuarioAutenticado,
    dto: ActualizarActividadPeticion,
  ): Promise<Actividad> {
    const contexto = await this.obtenerPropio(id, usuario);
    await this.validarPermisoCreacion(
      usuario,
      dto.lugarId !== undefined ? dto.lugarId : null,
      dto.servicioId !== undefined
        ? await this.resolverServicio(dto.servicioId)
        : null,
      true,
    );

    if (dto.lugarId !== undefined) {
      await this.resolverLugar(dto.lugarId);
    }

    const cambios: CambiosActividad = {};
    if (dto.lugarId !== undefined) cambios.lugarId = dto.lugarId;
    if (dto.servicioId !== undefined) cambios.servicioId = dto.servicioId;
    if (dto.nombre !== undefined) cambios.nombre = dto.nombre.trim();
    if (dto.modo !== undefined) cambios.modo = dto.modo;
    if (dto.sendero !== undefined) cambios.sendero = dto.sendero;
    if (dto.dificultad !== undefined) cambios.dificultad = dto.dificultad;
    if (dto.descripcion !== undefined) cambios.descripcion = dto.descripcion;
    if (dto.categoriaSlug !== undefined) {
      cambios.categoriaId = (
        await this.resolverCategoria(dto.categoriaSlug)
      ).id;
    }
    if (dto.destinoId !== undefined) cambios.destinoId = dto.destinoId;
    if (dto.duracionMin !== undefined) cambios.duracionMin = dto.duracionMin;
    if (dto.duracionMax !== undefined) cambios.duracionMax = dto.duracionMax;
    if (dto.temporada !== undefined) cambios.temporada = dto.temporada;
    if (dto.requiereEquipo !== undefined) {
      cambios.requiereEquipo = dto.requiereEquipo;
    }
    if (dto.edadMin !== undefined) cambios.edadMin = dto.edadMin;
    if (dto.costo !== undefined) cambios.costo = dto.costo;
    if (dto.esRecomendacion !== undefined) {
      cambios.esRecomendacion = dto.esRecomendacion;
    }
    if (dto.estado !== undefined) cambios.estado = dto.estado;
    if (dto.esEjemplo !== undefined) cambios.esEjemplo = dto.esEjemplo;

    const fila = await this.actividades.actualizar(id, cambios);
    if (!fila) {
      throw noEncontrado();
    }
    return aActividad(fila, contexto);
  }

  /** DELETE /actividades/:id. */
  async eliminar(id: string, usuario: UsuarioAutenticado): Promise<void> {
    await this.obtenerPropio(id, usuario);
    await this.fichasRepo.eliminar(id);
  }

  /** GET /actividades (público; dueño/admin ven borradores). */
  async listar(
    filtros: FiltrosActividad,
  ): Promise<RespuestaPaginada<Actividad>> {
    const { filas, total } = await this.actividades.listar(filtros);
    const data: Actividad[] = [];
    for (const fila of filas) {
      const contexto = await this.fichas.contextoObligatorio(fila.id);
      data.push(aActividad(fila, contexto));
    }
    return respuestaPaginada(data, {
      page: filtros.page,
      limit: filtros.limit,
      total,
    });
  }

  /** Categoría por slug para los filtros públicos de `GET /actividades`. */
  async resolverCategoriaId(slug?: string): Promise<number | undefined> {
    if (!slug) {
      return undefined;
    }
    return (await this.resolverCategoria(slug)).id;
  }

  private async obtenerPropio(
    id: string,
    usuario: UsuarioAutenticado,
  ): Promise<ContextoFicha> {
    const contexto = await this.fichas.contextoObligatorio(id);
    if (contexto.tipo !== 'actividad') {
      throw noEncontrado();
    }
    if (!this.fichas.esPropietario(contexto, usuario)) {
      throw sinPermiso();
    }
    return contexto;
  }

  /**
   * El dueño se resuelve por el lugar o el servicio. Una actividad sin ambos
   * solo la puede crear/editar un admin (no hay columna de autor en B4).
   */
  private async validarPermisoCreacion(
    usuario: UsuarioAutenticado,
    lugarId: string | null,
    servicio:
      | { prestador_id: string; prestador_usuario_id?: string }
      | null,
    esActualizacion = false,
  ): Promise<void> {
    if (this.fichas.esAdmin(usuario)) {
      return;
    }

    if (servicio) {
      if (servicio.prestador_usuario_id === usuario.id) {
        return;
      }
      throw sinPermiso();
    }
    if (lugarId) {
      const contexto = await this.fichas.contextoObligatorio(lugarId);
      if (this.fichas.esPropietario(contexto, usuario)) {
        return;
      }
      throw sinPermiso();
    }

    if (!esActualizacion) {
      throw sinPermiso();
    }
  }

  private async resolverLugar(
    lugarId: string | null,
  ): Promise<{ id: string; categoria_id: number; destino_id: number } | null> {
    if (lugarId === null) {
      return null;
    }
    const lugar = await this.lugares.buscarPorFichaId(lugarId);
    if (!lugar) {
      throw datosInvalidos('lugarId', 'El lugar no existe.');
    }
    return lugar;
  }

  private async resolverServicio(
    servicioId: string | null,
  ): Promise<FilaActividadServicio | null> {
    if (servicioId === null) {
      return null;
    }
    const servicio = await this.servicios.buscarPorId(servicioId);
    if (!servicio) {
      throw datosInvalidos('servicioId', 'El servicio no existe.');
    }
    return servicio;
  }

  private async resolverCategoria(slug: string): Promise<{ id: number }> {
    const categorias = await this.catalogo.listarCategorias();
    const categoria = categorias.find((actual) => actual.slug === slug);
    if (!categoria) {
      throw datosInvalidos('categoriaSlug', `Categoría desconocida: ${slug}.`);
    }
    return categoria;
  }
}

type FilaActividadServicio = Awaited<
  ReturnType<ServicioRepository['buscarPorId']>
>;

function noEncontrado(): NotFoundException {
  return new NotFoundException({
    codigo: 'NO_ENCONTRADO',
    mensaje: 'Actividad no encontrada.',
  });
}

function sinPermiso(): ForbiddenException {
  return new ForbiddenException({
    codigo: 'SIN_PERMISO',
    mensaje: 'No tienes permiso sobre este recurso.',
  });
}

function datosInvalidos(campo: string, mensaje: string): BadRequestException {
  return new BadRequestException({
    codigo: 'DATOS_INVALIDOS',
    mensaje: 'Los datos enviados no son válidos.',
    detalles: [{ campo, mensaje }],
  });
}
