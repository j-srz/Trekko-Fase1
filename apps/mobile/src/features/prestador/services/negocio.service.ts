/**
 * Negocio y lugares del prestador (E-48, E-21 como dueño).
 *
 * `GET /negocios/mio` devuelve una lista (`prestador 1─* negocio`). El panel
 * móvil administra el primero (decisión OLA2B5-04); el resto se anuncia en la
 * pantalla. Crear un negocio exige un prestador ya registrado.
 */
import type {
  ActualizarLugarPeticion,
  ContactoNegocio,
  CrearLugarPeticion,
  Lugar,
  NegocioPropio,
} from '@trekko/contracts';

import { clienteApi } from '@/core/api';

import { esSinPerfil } from './errores-prestador';
import {
  RUTAS_API_PRESTADOR,
  rutaLugaresDeNegocio,
  rutaNegocio,
  rutaLugar,
} from './rutas-api';
import type { PuertoClientePrestador } from './prestador.service';

export interface DependenciasNegocio {
  cliente: PuertoClientePrestador;
}

export interface DatosNegocioForm {
  nombre: string;
  categoriaSlug: string;
  telefono: string;
  whatsapp: string;
}

/** Contrato que consumen los hooks. */
export interface ServicioNegocio {
  listarMios(): Promise<NegocioPropio[]>;
  crear(datos: DatosNegocioForm): Promise<NegocioPropio>;
  /** PATCH /negocios/:id solo admite nombre y contacto. */
  actualizar(
    id: string,
    datos: { nombre: string; telefono: string; whatsapp: string },
  ): Promise<NegocioPropio>;
  listarLugares(negocioId: string): Promise<Lugar[]>;
  crearLugar(negocioId: string, datos: CrearLugarPeticion): Promise<Lugar>;
  actualizarLugar(
    id: string,
    datos: ActualizarLugarPeticion,
  ): Promise<Lugar>;
}

function contactoDe(
  telefono: string,
  whatsapp: string,
): ContactoNegocio | undefined {
  const contacto: ContactoNegocio = {};
  const tel = telefono.trim();
  const wa = whatsapp.trim();
  if (tel.length > 0) contacto.telefono = tel;
  if (wa.length > 0) contacto.whatsapp = wa;
  return Object.keys(contacto).length > 0 ? contacto : undefined;
}

export class NegocioService implements ServicioNegocio {
  constructor(
    private readonly deps: DependenciasNegocio = dependenciasPorDefecto,
  ) {}

  /**
   * 403 (sin rol) y 404 (prestador inexistente) significan «sin negocios».
   * La pantalla distingue «sin prestador» consultando `PrestadorService`.
   */
  async listarMios(): Promise<NegocioPropio[]> {
    try {
      return await this.deps.cliente.get<NegocioPropio[]>(
        RUTAS_API_PRESTADOR.negociosMios,
      );
    } catch (error) {
      if (esSinPerfil(error)) {
        return [];
      }
      throw error;
    }
  }

  async crear(datos: DatosNegocioForm): Promise<NegocioPropio> {
    return this.deps.cliente.post<NegocioPropio>(
      RUTAS_API_PRESTADOR.negocios,
      {
        nombre: datos.nombre.trim(),
        categoriaSlug: datos.categoriaSlug,
        contacto: contactoDe(datos.telefono, datos.whatsapp),
      },
    );
  }

  async actualizar(
    id: string,
    datos: { nombre: string; telefono: string; whatsapp: string },
  ): Promise<NegocioPropio> {
    const cuerpo: { nombre: string; contacto?: ContactoNegocio } = {
      nombre: datos.nombre.trim(),
    };
    const contacto = contactoDe(datos.telefono, datos.whatsapp);
    if (contacto !== undefined) cuerpo.contacto = contacto;
    return this.deps.cliente.patch<NegocioPropio>(rutaNegocio(id), cuerpo);
  }

  listarLugares(negocioId: string): Promise<Lugar[]> {
    return this.deps.cliente.get<Lugar[]>(rutaLugaresDeNegocio(negocioId));
  }

  crearLugar(
    negocioId: string,
    datos: CrearLugarPeticion,
  ): Promise<Lugar> {
    return this.deps.cliente.post<Lugar>(
      rutaLugaresDeNegocio(negocioId),
      datos,
    );
  }

  actualizarLugar(
    id: string,
    datos: ActualizarLugarPeticion,
  ): Promise<Lugar> {
    return this.deps.cliente.patch<Lugar>(rutaLugar(id), datos);
  }
}

const dependenciasPorDefecto: DependenciasNegocio = {
  cliente: clienteApi,
};

export const negocioService = new NegocioService();
