/**
 * Fotos de una ficha por URL (E-54). No existe endpoint de subida: la app solo
 * registra una URL pública; las imágenes se muestran con `Image`.
 */
import type { CrearMediaPeticion, FichaDetalle, Media } from '@trekko/contracts';

import { clienteApi } from '@/core/api';

import { esNoEncontrado } from './errores-prestador';
import { aEntero, textoOpcional } from './formulario';
import { RUTAS_API_PRESTADOR, rutaFicha } from './rutas-api';
import type { PuertoClientePrestador } from './prestador.service';

export interface DatosFotoForm {
  url: string;
  alt: string;
  credito: string;
  orden: string;
  esPortada: boolean;
}

export interface DependenciasFotos {
  cliente: PuertoClientePrestador;
}

export interface ServicioFotos {
  obtenerFicha(fichaId: string): Promise<FichaDetalle | null>;
  validar(datos: DatosFotoForm): string | null;
  crear(fichaId: string, datos: DatosFotoForm): Promise<Media>;
}

const URL_VALIDA = /^https?:\/\/\S+$/i;

export class FotosService implements ServicioFotos {
  constructor(private readonly deps: DependenciasFotos = dependenciasPorDefecto) {}

  async obtenerFicha(fichaId: string): Promise<FichaDetalle | null> {
    try {
      return await this.deps.cliente.get<FichaDetalle>(rutaFicha(fichaId));
    } catch (error) {
      if (esNoEncontrado(error)) {
        return null;
      }
      throw error;
    }
  }

  /** Devuelve la clave de error de la URL o `null` si es válida. */
  validar(datos: DatosFotoForm): string | null {
    return URL_VALIDA.test(datos.url.trim()) ? null : 'url';
  }

  crear(fichaId: string, datos: DatosFotoForm): Promise<Media> {
    const cuerpo: CrearMediaPeticion = {
      fichaId,
      url: datos.url.trim(),
      esPortada: datos.esPortada,
    };
    const alt = textoOpcional(datos.alt);
    const credito = textoOpcional(datos.credito);
    const orden = aEntero(datos.orden);
    if (alt !== undefined) cuerpo.alt = alt;
    if (credito !== undefined) cuerpo.credito = credito;
    if (orden !== null && !Number.isNaN(orden) && orden >= 0) {
      cuerpo.orden = orden;
    }
    return this.deps.cliente.post<Media>(
      RUTAS_API_PRESTADOR.media,
      cuerpo,
    );
  }
}

const dependenciasPorDefecto: DependenciasFotos = {
  cliente: clienteApi,
};

export const fotosService = new FotosService();
