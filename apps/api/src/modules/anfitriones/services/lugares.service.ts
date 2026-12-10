import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  ActualizarLugarPeticion,
  CrearLugarPeticion,
  Lugar,
} from '@trekko/contracts';
import type { UsuarioAutenticado } from '../../../common/decorators/usuario-actual.decorator';
import { CatalogoService } from '../../catalogo';
import type { CambiosLugar, DatosNuevoLugar } from '../repositories/lugar.repository';
import { LugarRepository } from '../repositories/lugar.repository';
import { NegocioRepository } from '../repositories/negocio.repository';
import { PrestadorRepository } from '../repositories/prestador.repository';
import { FichasService } from './fichas.service';
import { aLugar } from './presentacion-ola2';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Lugar físico de un negocio (E-48). */
@Injectable()
export class LugaresService {
  constructor(
    private readonly lugares: LugarRepository,
    private readonly negocios: NegocioRepository,
    private readonly prestadores: PrestadorRepository,
    private readonly catalogo: CatalogoService,
    private readonly fichas: FichasService,
  ) {}

  /** POST /negocios/:id/lugares. */
  async crear(
    negocioId: string,
    usuario: UsuarioAutenticado,
    dto: CrearLugarPeticion,
  ): Promise<Lugar> {
    if (!UUID.test(negocioId)) {
      throw noEncontradoNegocio();
    }
    const negocio = await this.negocios.buscarPorId(negocioId);
    if (!negocio) {
      throw noEncontradoNegocio();
    }
    await this.validarDuenoNegocio(negocio, usuario);

    const categoria = await this.resolverCategoria(dto.categoriaSlug);
    await this.validarMunicipio(dto.municipioId);

    const fila = await this.lugares.insertar({
      negocioId,
      nombre: dto.nombre.trim(),
      descripcion: dto.descripcion ?? null,
      categoriaId: categoria.id,
      municipioId: dto.municipioId,
      destinoId: dto.destinoId ?? null,
      lat: dto.lat,
      lng: dto.lng,
      direccion: dto.direccion ?? null,
      calle: dto.calle ?? null,
      numExterior: dto.numExterior ?? null,
      numInterior: dto.numInterior ?? null,
      colonia: dto.colonia ?? null,
      zona: dto.zona ?? null,
      localidad: dto.localidad ?? null,
      codigoPostal: dto.codigoPostal ?? null,
      referencias: dto.referencias ?? null,
      costoPromedio: dto.costoPromedio ?? 0,
      duracionVisitaMin: dto.duracionVisitaMin ?? 60,
      horario: dto.horario ?? ({} as DatosNuevoLugar['horario']),
      contacto: {
        ...(dto.telefono ? { telefono: dto.telefono } : {}),
        ...(dto.whatsapp ? { whatsapp: dto.whatsapp } : {}),
        ...(dto.sitioWeb ? { sitioWeb: dto.sitioWeb } : {}),
      },
      telefono: dto.telefono ?? null,
      whatsapp: dto.whatsapp ?? null,
      sitioWeb: dto.sitioWeb ?? null,
      instagram: dto.instagram ?? null,
      fotos: dto.fotos ?? [],
      puntoSeguro: dto.puntoSeguro ?? false,
      esEjemplo: dto.esEjemplo ?? false,
      estado: dto.estado ?? 'publicado',
    });

    const contexto = await this.fichas.contextoObligatorio(fila.id);
    return aLugar(fila, contexto);
  }

  /** GET /negocios/:id/lugares: fichas `tipo='lugar'` del negocio. */
  async listarDeNegocio(
    negocioId: string,
    usuario: UsuarioAutenticado,
  ): Promise<Lugar[]> {
    if (!UUID.test(negocioId)) {
      throw noEncontradoNegocio();
    }
    const negocio = await this.negocios.buscarPorId(negocioId);
    if (!negocio) {
      throw noEncontradoNegocio();
    }
    await this.validarDuenoNegocio(negocio, usuario);

    const filas = await this.lugares.listarPorNegocio(negocioId);
    const lugares: Lugar[] = [];
    for (const fila of filas) {
      const contexto = await this.fichas.contextoObligatorio(fila.id);
      lugares.push(aLugar(fila, contexto));
    }
    return lugares;
  }

  /** PATCH /lugares/:id: solo el dueño del negocio o admin. */
  async actualizar(
    id: string,
    usuario: UsuarioAutenticado,
    dto: ActualizarLugarPeticion,
  ): Promise<Lugar> {
    const contexto = await this.fichas.contextoObligatorio(id);
    if (contexto.tipo !== 'lugar') {
      throw noEncontrado();
    }
    if (!this.fichas.esPropietario(contexto, usuario)) {
      throw sinPermiso();
    }

    const cambios: CambiosLugar = {};
    if (dto.nombre !== undefined) cambios.nombre = dto.nombre.trim();
    if (dto.descripcion !== undefined) cambios.descripcion = dto.descripcion;
    if (dto.categoriaSlug !== undefined) {
      cambios.categoriaId = (
        await this.resolverCategoria(dto.categoriaSlug)
      ).id;
    }
    if (dto.municipioId !== undefined) {
      await this.validarMunicipio(dto.municipioId);
      cambios.municipioId = dto.municipioId;
    }
    if (dto.destinoId !== undefined) cambios.destinoId = dto.destinoId;
    if (dto.lat !== undefined) cambios.lat = dto.lat;
    if (dto.lng !== undefined) cambios.lng = dto.lng;
    if (dto.direccion !== undefined) cambios.direccion = dto.direccion;
    if (dto.calle !== undefined) cambios.calle = dto.calle;
    if (dto.numExterior !== undefined) cambios.numExterior = dto.numExterior;
    if (dto.numInterior !== undefined) cambios.numInterior = dto.numInterior;
    if (dto.colonia !== undefined) cambios.colonia = dto.colonia;
    if (dto.zona !== undefined) cambios.zona = dto.zona;
    if (dto.localidad !== undefined) cambios.localidad = dto.localidad;
    if (dto.codigoPostal !== undefined) cambios.codigoPostal = dto.codigoPostal;
    if (dto.referencias !== undefined) cambios.referencias = dto.referencias;
    if (dto.costoPromedio !== undefined) {
      cambios.costoPromedio = dto.costoPromedio;
    }
    if (dto.duracionVisitaMin !== undefined) {
      cambios.duracionVisitaMin = dto.duracionVisitaMin;
    }
    if (dto.horario !== undefined) cambios.horario = dto.horario;
    if (dto.telefono !== undefined) cambios.telefono = dto.telefono;
    if (dto.whatsapp !== undefined) cambios.whatsapp = dto.whatsapp;
    if (dto.sitioWeb !== undefined) cambios.sitioWeb = dto.sitioWeb;
    if (dto.instagram !== undefined) cambios.instagram = dto.instagram;
    if (dto.fotos !== undefined) cambios.fotos = dto.fotos;
    if (dto.puntoSeguro !== undefined) cambios.puntoSeguro = dto.puntoSeguro;
    if (dto.esEjemplo !== undefined) cambios.esEjemplo = dto.esEjemplo;
    if (dto.activo !== undefined) cambios.activo = dto.activo;
    if (dto.estado !== undefined) cambios.estado = dto.estado;

    const fila = await this.lugares.actualizar(id, cambios);
    if (!fila) {
      throw noEncontrado();
    }
    const actualizado = await this.fichas.contextoObligatorio(id);
    return aLugar(fila, actualizado);
  }

  private async validarDuenoNegocio(
    negocio: { propietario_id: string | null; prestador_id: string | null },
    usuario: UsuarioAutenticado,
  ): Promise<void> {
    if (this.fichas.esAdmin(usuario)) {
      return;
    }
    if (negocio.propietario_id === usuario.id) {
      return;
    }
    if (negocio.prestador_id) {
      const prestador = await this.prestadores.buscarPorId(
        negocio.prestador_id,
      );
      if (prestador?.usuario_id === usuario.id) {
        return;
      }
    }
    throw sinPermiso();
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

  private async validarMunicipio(municipioId: number): Promise<void> {
    const municipios = await this.catalogo.listarMunicipios();
    if (!municipios.some((municipio) => municipio.id === municipioId)) {
      throw datosInvalidos('municipioId', 'El municipio no existe.');
    }
  }
}

function noEncontrado(): NotFoundException {
  return new NotFoundException({
    codigo: 'NO_ENCONTRADO',
    mensaje: 'Lugar no encontrado.',
  });
}

function noEncontradoNegocio(): NotFoundException {
  return new NotFoundException({
    codigo: 'NO_ENCONTRADO',
    mensaje: 'Negocio no encontrado.',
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
