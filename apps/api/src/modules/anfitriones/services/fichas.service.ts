import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  EstadoPublicacion,
  FichaAdmin,
  FichaDetalle,
  RespuestaPaginada,
} from '@trekko/contracts';
import type { UsuarioAutenticado } from '../../../common/decorators/usuario-actual.decorator';
import { respuestaPaginada } from '../../../common/dto/paginacion.dto';
import { ActividadRepository } from '../repositories/actividad.repository';
import {
  FichaRepository,
  type ContextoFicha,
  type FiltrosFichaAdmin,
  type TipoFicha,
} from '../repositories/ficha.repository';
import { LugarRepository } from '../repositories/lugar.repository';
import { MediaRepository } from '../repositories/media.repository';
import { ServicioRepository } from '../repositories/servicio.repository';
import {
  aActividad,
  aFichaAdmin,
  aLugar,
  aMedia,
  aServicio,
  contactoDeContexto,
  esPropietarioDeContexto,
} from './presentacion-ola2';
import { Rol } from '@trekko/contracts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Reglas compartidas de fichas: contexto, propiedad y lectura genérica. */
@Injectable()
export class FichasService {
  constructor(
    private readonly fichas: FichaRepository,
    private readonly lugares: LugarRepository,
    private readonly servicios: ServicioRepository,
    private readonly actividades: ActividadRepository,
    private readonly media: MediaRepository,
  ) {}

  async contextoObligatorio(id: string): Promise<ContextoFicha> {
    if (!UUID.test(id)) {
      throw noEncontrado();
    }
    const contexto = await this.fichas.buscarContexto(id);
    if (!contexto) {
      throw noEncontrado();
    }
    return contexto;
  }

  esAdmin(usuario: UsuarioAutenticado): boolean {
    return usuario.roles.includes(Rol.Admin);
  }

  esPropietario(
    contexto: ContextoFicha,
    usuario: UsuarioAutenticado,
  ): boolean {
    return esPropietarioDeContexto(
      contexto,
      usuario.id,
      this.esAdmin(usuario),
    );
  }

  /**
   * Contexto solo si la ficha es visible para el usuario: publicada, o propia
   * de su dueño/admin. Se responde 404 (no 403) para no revelar la existencia.
   */
  async contextoVisible(
    id: string,
    usuario: UsuarioAutenticado | null,
  ): Promise<ContextoFicha> {
    const contexto = await this.contextoObligatorio(id);
    if (
      contexto.estado !== 'publicado' &&
      (!usuario || !this.esPropietario(contexto, usuario))
    ) {
      throw noEncontrado();
    }
    return contexto;
  }

  /** GET /fichas/:id (público con Bearer opcional): contacto + subtipo. */
  async detalle(
    id: string,
    usuario: UsuarioAutenticado | null,
  ): Promise<FichaDetalle> {
    const contexto = await this.contextoVisible(id, usuario);
    const { contacto, contactoOrigen } = contactoDeContexto(contexto);
    const media = (await this.media.listarPorFicha(id)).map(aMedia);

    const base: FichaDetalle = {
      id: contexto.ficha_id,
      tipo: contexto.tipo,
      nombre: contexto.nombre,
      estado: contexto.estado as EstadoPublicacion,
      esEjemplo: false,
      contacto,
      contactoOrigen,
      media,
    };

    if (contexto.tipo === 'lugar') {
      const fila = await this.lugares.buscarPorFichaId(id);
      if (fila) {
        base.lugar = aLugar(fila, contexto);
        base.esEjemplo = fila.es_ejemplo;
      }
    } else if (contexto.tipo === 'servicio') {
      const fila = await this.servicios.buscarPorId(id);
      if (fila) {
        base.servicio = aServicio(fila, contexto);
        base.esEjemplo = fila.es_ejemplo;
      }
    } else if (contexto.tipo === 'actividad') {
      const fila = await this.actividades.buscarPorId(id);
      if (fila) {
        base.actividad = aActividad(fila, contexto);
        base.esEjemplo = fila.es_ejemplo;
      }
    }

    return base;
  }

  /** GET /admin/fichas: filtros tipo, esEjemplo y estado. */
  async listarAdmin(
    filtros: FiltrosFichaAdmin,
  ): Promise<RespuestaPaginada<FichaAdmin>> {
    const { filas, total } = await this.fichas.listarAdmin(filtros);
    return respuestaPaginada(
      filas.map(aFichaAdmin),
      { page: filtros.page, limit: filtros.limit, total },
    );
  }

  /** API pública (gamificacion): `true` si la ficha existe. */
  async existeFicha(id: string): Promise<boolean> {
    if (!UUID.test(id)) {
      return false;
    }
    return this.fichas.existe(id);
  }

  /** API pública (gamificacion): declaración de duración de la ficha. */
  async duracionDeclarada(
    id: string,
  ): Promise<{
    duracionMin: number | null;
    duracionMax: number | null;
  } | null> {
    if (!UUID.test(id)) {
      return null;
    }
    const fila = await this.fichas.buscarDuracion(id);
    if (!fila) {
      return null;
    }
    return {
      duracionMin: fila.duracion_visita_min,
      duracionMax: fila.duracion_visita_max,
    };
  }
}

/** `true` si el texto es uno de los tipos de ficha. */
export function esTipoFicha(valor: string | undefined): valor is TipoFicha {
  return (
    valor === 'lugar' ||
    valor === 'evento' ||
    valor === 'actividad' ||
    valor === 'servicio'
  );
}

function noEncontrado(): NotFoundException {
  return new NotFoundException({
    codigo: 'NO_ENCONTRADO',
    mensaje: 'Ficha no encontrada.',
  });
}
