/**
 * Perfil del prestador (E-47). Única puerta a `/prestadores`.
 *
 * `GET /prestadores/mio` responde 404 cuando la cuenta no ha registrado un
 * prestador y 403 mientras no tenga el rol `anfitrion`; ambos casos se traducen
 * a «sin perfil» para que el panel ofrezca el alta (decisión OLA2B5-03).
 */
import type {
  ActualizarPrestadorPeticion,
  CrearPrestadorPeticion,
  PrestadorPropio,
} from '@trekko/contracts';

import { clienteApi } from '@/core/api';

import { esSinPerfil } from './errores-prestador';
import { RUTAS_API_PRESTADOR } from './rutas-api';
import type { DatosPrestadorForm } from '../types';

/** Parte del cliente HTTP que usa este servicio. */
export interface PuertoClientePrestador {
  get<T>(ruta: string): Promise<T>;
  post<T>(ruta: string, cuerpo?: unknown): Promise<T>;
  patch<T>(ruta: string, cuerpo?: unknown): Promise<T>;
  delete<T>(ruta: string): Promise<T>;
}

export interface DependenciasPrestador {
  cliente: PuertoClientePrestador;
}

/** Contrato que consumen los hooks (sustituible por un doble). */
export interface ServicioPrestador {
  obtenerMio(): Promise<PrestadorPropio | null>;
  crear(datos: DatosPrestadorForm): Promise<PrestadorPropio>;
  actualizar(datos: DatosPrestadorForm): Promise<PrestadorPropio>;
}

export function separarIdiomas(texto: string): string[] {
  return texto
    .split(',')
    .map((idioma) => idioma.trim())
    .filter((idioma) => idioma.length > 0);
}

function textoOpcional(valor: string): string | undefined {
  const limpio = valor.trim();
  return limpio.length > 0 ? limpio : undefined;
}

function cuerpoCreacion(datos: DatosPrestadorForm): CrearPrestadorPeticion {
  const cuerpo: CrearPrestadorPeticion = {
    tipo: datos.tipo,
    nombre: datos.nombre.trim(),
    idiomas: separarIdiomas(datos.idiomas),
  };
  const descripcion = textoOpcional(datos.descripcion);
  const telefono = textoOpcional(datos.telefono);
  const whatsapp = textoOpcional(datos.whatsapp);
  const correoContacto = textoOpcional(datos.correoContacto);
  const sitioWeb = textoOpcional(datos.sitioWeb);
  const instagram = textoOpcional(datos.instagram);
  if (descripcion !== undefined) cuerpo.descripcion = descripcion;
  if (telefono !== undefined) cuerpo.telefono = telefono;
  if (whatsapp !== undefined) cuerpo.whatsapp = whatsapp;
  if (correoContacto !== undefined) cuerpo.correoContacto = correoContacto;
  if (sitioWeb !== undefined) cuerpo.sitioWeb = sitioWeb;
  if (instagram !== undefined) cuerpo.instagram = instagram;
  return cuerpo;
}

function cuerpoActualizacion(
  datos: DatosPrestadorForm,
): ActualizarPrestadorPeticion {
  return {
    tipo: datos.tipo,
    nombre: datos.nombre.trim() || undefined,
    descripcion: textoOpcional(datos.descripcion) ?? null,
    telefono: textoOpcional(datos.telefono) ?? null,
    whatsapp: textoOpcional(datos.whatsapp) ?? null,
    correoContacto: textoOpcional(datos.correoContacto) ?? null,
    sitioWeb: textoOpcional(datos.sitioWeb) ?? null,
    instagram: textoOpcional(datos.instagram) ?? null,
    idiomas: separarIdiomas(datos.idiomas),
  };
}

export class PrestadorService implements ServicioPrestador {
  constructor(
    private readonly deps: DependenciasPrestador = dependenciasPorDefecto,
  ) {}

  async obtenerMio(): Promise<PrestadorPropio | null> {
    try {
      return await this.deps.cliente.get<PrestadorPropio>(
        RUTAS_API_PRESTADOR.prestadorMio,
      );
    } catch (error) {
      if (esSinPerfil(error)) {
        return null;
      }
      throw error;
    }
  }

  crear(datos: DatosPrestadorForm): Promise<PrestadorPropio> {
    return this.deps.cliente.post<PrestadorPropio>(
      RUTAS_API_PRESTADOR.prestadores,
      cuerpoCreacion(datos),
    );
  }

  /** `verificado` y `estado` no se envían: son de administración. */
  actualizar(datos: DatosPrestadorForm): Promise<PrestadorPropio> {
    return this.deps.cliente.patch<PrestadorPropio>(
      RUTAS_API_PRESTADOR.prestadorMio,
      cuerpoActualizacion(datos),
    );
  }
}

const dependenciasPorDefecto: DependenciasPrestador = {
  cliente: clienteApi,
};

export const prestadorService = new PrestadorService();
