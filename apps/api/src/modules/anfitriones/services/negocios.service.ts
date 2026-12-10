import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  Rol,
  type ActualizarNegocioPeticion,
  type ActualizarNegocioPropioPeticion,
  type CategoriaPublica,
  type ContactoNegocio,
  type CrearNegocioPeticion,
  type NegocioPropio,
} from '@trekko/contracts';
import { AuthService, type UsuarioPublicoDto } from '../../auth';
import { CatalogoService } from '../../catalogo';
import { NegocioDto } from '../dto/negocio.dto';
import type {
  CambiosNegocio,
  FilaNegocio,
  FilaNegocioPropio,
} from '../repositories/negocio.repository';
import { NegocioRepository } from '../repositories/negocio.repository';
import { PrestadorRepository } from '../repositories/prestador.repository';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Reglas de negocio de los negocios (A-01 y E-21).
 * Los cambios del panel interno se registran en la bitácora estructurada con
 * `adminId` (decisión B0105-07); no se guardan datos sensibles.
 */
@Injectable()
export class NegociosService {
  private readonly logger = new Logger(NegociosService.name);

  constructor(
    private readonly negocios: NegocioRepository,
    private readonly catalogo: CatalogoService,
    private readonly auth: AuthService,
    private readonly prestadores: PrestadorRepository,
  ) {}

  /** POST /admin/negocios */
  async crear(
    datos: CrearNegocioPeticion,
    adminId: string,
  ): Promise<NegocioDto> {
    const categoria = await this.resolverCategoria(datos.categoriaSlug);

    if (datos.propietarioId !== undefined) {
      await this.prepararPropietario(datos.propietarioId);
    }

    const fila = await this.negocios.crear({
      nombre: datos.nombre,
      categoriaId: categoria.id,
      contacto: this.normalizarContacto(datos.contacto),
      propietarioId: datos.propietarioId ?? null,
      creadoPor: adminId,
    });

    this.registrarBitacora('negocio.crear', adminId, fila.id, [
      'nombre',
      'categoria',
      'contacto',
      ...(datos.propietarioId ? ['propietarioId'] : []),
    ]);

    return NegocioDto.desde(fila, categoria);
  }

  /**
   * POST /negocios (E-48): alta del negocio del prestador autenticado. El
   * dueño y el prestador salen del token; no se acepta `propietarioId`.
   */
  async crearPropio(
    usuarioId: string,
    datos: { nombre: string; categoriaSlug: string; contacto?: ContactoNegocio },
  ): Promise<NegocioDto> {
    const prestador = await this.prestadores.buscarPorUsuario(usuarioId);
    if (!prestador) {
      throw new ForbiddenException({
        codigo: 'SIN_PERMISO',
        mensaje: 'Registra un prestador antes de crear un negocio.',
      });
    }

    const categoria = await this.resolverCategoria(datos.categoriaSlug);
    const fila = await this.negocios.crear({
      nombre: datos.nombre,
      categoriaId: categoria.id,
      contacto: this.normalizarContacto(datos.contacto),
      propietarioId: usuarioId,
      creadoPor: usuarioId,
      prestadorId: prestador.id,
    });

    this.logger.log(
      {
        bitacora: 'anfitriones',
        accion: 'negocio.crear.propio',
        usuarioId,
        negocioId: fila.id,
        prestadorId: prestador.id,
      },
      NegociosService.name,
    );

    return NegocioDto.desde(fila, categoria);
  }

  /**
   * GET /negocios/mio: todos los negocios del prestador. El esquema permite
   * `prestador 1─* negocio`, así que se devuelve una lista (OLA2B5-19).
   */
  async listarPropios(usuarioId: string): Promise<NegocioPropio[]> {
    const prestador = await this.prestadores.buscarPorUsuario(usuarioId);
    if (!prestador) {
      throw new NotFoundException({
        codigo: 'NO_ENCONTRADO',
        mensaje: 'No tienes un prestador registrado.',
      });
    }

    const filas = await this.negocios.listarPorPrestador(prestador.id);
    return filas.map((fila) => this.aNegocioPropio(fila));
  }

  private aNegocioPropio(fila: FilaNegocioPropio): NegocioPropio {
    return {
      id: fila.id,
      nombre: fila.nombre,
      categoria: {
        id: fila.categoria_id,
        slug: fila.categoria_slug,
        nombre: fila.categoria_nombre,
      },
      contacto: fila.contacto,
      verificado: fila.verificado,
      propietarioId: fila.propietario_id,
      prestadorId: fila.prestador_id,
      suscripcion:
        fila.susc_plan !== null && fila.susc_estado !== null
          ? {
              plan: fila.susc_plan,
              estado: fila.susc_estado,
              vigenciaInicio: fila.susc_vigencia_inicio,
              vigenciaFin: fila.susc_vigencia_fin,
            }
          : null,
      creadoEn: new Date(fila.created_at).toISOString(),
      actualizadoEn: new Date(fila.updated_at).toISOString(),
    };
  }
  async actualizar(
    id: string,
    datos: ActualizarNegocioPeticion,
    adminId: string,
  ): Promise<NegocioDto> {
    const existente = await this.buscarObligatorio(id);
    const categoria = await this.resolverCategoriaOpcional(
      datos.categoriaSlug,
      existente,
    );

    if (datos.propietarioId !== undefined) {
      await this.prepararPropietario(datos.propietarioId);
    }

    const cambios: CambiosNegocio = {};
    if (datos.nombre !== undefined) {
      cambios.nombre = datos.nombre;
    }
    if (datos.categoriaSlug !== undefined) {
      cambios.categoriaId = categoria.id;
    }
    if (datos.contacto !== undefined) {
      cambios.contacto = this.normalizarContacto(datos.contacto);
    }
    if (datos.propietarioId !== undefined) {
      cambios.propietarioId = datos.propietarioId;
    }

    if (Object.keys(cambios).length === 0) {
      throw datosInvalidos(
        'cuerpo',
        'Debe indicar al menos un campo para actualizar.',
      );
    }

    const fila = await this.negocios.actualizar(id, cambios);
    if (!fila) {
      throw noEncontrado();
    }

    this.registrarBitacora(
      'negocio.actualizar',
      adminId,
      fila.id,
      Object.keys(cambios),
    );

    return NegocioDto.desde(fila, categoria);
  }

  /**
   * PATCH /negocios/:id (E-21). Un negocio inexistente y uno ajeno responden
   * el mismo 404 para no filtrar la existencia del recurso (B0105-12).
   */
  async actualizarPropio(
    id: string,
    usuarioId: string,
    datos: ActualizarNegocioPropioPeticion,
  ): Promise<NegocioDto> {
    if (!UUID.test(id)) {
      throw noEncontrado();
    }

    const existente = await this.negocios.buscarPorId(id);
    if (!existente || existente.propietario_id !== usuarioId) {
      throw noEncontrado();
    }

    const cambios: CambiosNegocio = {};
    if (datos.nombre !== undefined) {
      cambios.nombre = datos.nombre;
    }
    if (datos.contacto !== undefined) {
      cambios.contacto = this.normalizarContacto(datos.contacto);
    }

    if (Object.keys(cambios).length === 0) {
      throw datosInvalidos(
        'cuerpo',
        'Debe indicar al menos un campo para actualizar.',
      );
    }

    const actualizado = await this.negocios.actualizar(id, cambios);
    if (!actualizado) {
      throw noEncontrado();
    }

    const categoria = await this.resolverCategoriaOpcional(
      undefined,
      actualizado,
    );

    this.logger.log(
      {
        bitacora: 'anfitriones',
        accion: 'negocio.actualizar.propio',
        usuarioId,
        negocioId: actualizado.id,
        campos: Object.keys(cambios),
      },
      NegociosService.name,
    );

    return NegocioDto.desde(actualizado, categoria);
  }

  private async buscarObligatorio(id: string): Promise<FilaNegocio> {
    if (!UUID.test(id)) {
      throw noEncontrado();
    }

    const fila = await this.negocios.buscarPorId(id);
    if (!fila) {
      throw noEncontrado();
    }
    return fila;
  }

  private async resolverCategoria(slug: string): Promise<CategoriaPublica> {
    const categorias = await this.catalogo.listarCategorias();
    const categoria = categorias.find((actual) => actual.slug === slug);
    if (!categoria) {
      throw datosInvalidos(
        'categoriaSlug',
        `Categoría desconocida: ${slug}.`,
      );
    }
    return categoria;
  }

  private async resolverCategoriaOpcional(
    slug: string | undefined,
    existente: FilaNegocio,
  ): Promise<CategoriaPublica> {
    if (slug === undefined) {
      const categorias = await this.catalogo.listarCategorias();
      const actual = categorias.find(
        (categoria) => categoria.id === existente.categoria_id,
      );
      if (!actual) {
        // No debería ocurrir por la FK; se responde 400 antes que un 500.
        throw datosInvalidos(
          'categoriaSlug',
          'La categoría actual del negocio no existe.',
        );
      }
      return actual;
    }
    return this.resolverCategoria(slug);
  }

  /**
   * Valida que el usuario exista y le otorga `anfitrion` si aún no lo tiene
   * (decisión B0105-08). El alta del negocio y la asignación no son una
   * transacción única: si la asignación falla, el alta no se intenta.
   */
  private async prepararPropietario(usuarioId: string): Promise<void> {
    let usuario: UsuarioPublicoDto;
    try {
      usuario = await this.auth.obtenerPerfil(usuarioId);
    } catch {
      throw datosInvalidos(
        'propietarioId',
        'El usuario indicado no existe.',
      );
    }

    if (!usuario.roles.includes(Rol.Anfitrion)) {
      await this.auth.otorgarRol(usuarioId, Rol.Anfitrion);
    }
  }

  /** Solo se persisten los campos del contrato, sin undefined. */
  private normalizarContacto(
    contacto: ContactoNegocio | undefined,
  ): ContactoNegocio {
    const normalizado: ContactoNegocio = {};
    if (contacto?.telefono !== undefined) {
      normalizado.telefono = contacto.telefono;
    }
    if (contacto?.whatsapp !== undefined) {
      normalizado.whatsapp = contacto.whatsapp;
    }
    return normalizado;
  }

  private registrarBitacora(
    accion: string,
    adminId: string,
    negocioId: string,
    campos: string[],
  ): void {
    this.logger.log(
      {
        bitacora: 'anfitriones',
        accion,
        adminId,
        negocioId,
        campos,
      },
      NegociosService.name,
    );
  }
}

function noEncontrado(): NotFoundException {
  return new NotFoundException({
    codigo: 'NO_ENCONTRADO',
    mensaje: 'Negocio no encontrado.',
  });
}

function datosInvalidos(campo: string, mensaje: string): BadRequestException {
  return new BadRequestException({
    codigo: 'DATOS_INVALIDOS',
    mensaje: 'Los datos enviados no son válidos.',
    detalles: [{ campo, mensaje }],
  });
}
