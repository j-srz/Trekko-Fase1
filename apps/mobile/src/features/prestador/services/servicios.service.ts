/**
 * Servicios del prestador (E-49).
 *
 * La lista de `GET /servicios` incluye los borradores del dueño cuando viaja el
 * Bearer; se filtra por `prestadorId` para mostrar solo los propios.
 *
 * Reglas de la ola aplicadas en el cliente (y respaldadas por el API):
 * - `clase = renta` ⇒ `modalidad = en_sitio` (se fuerza).
 * - `en_sitio` ⇒ lugar obligatorio.
 * - `punto_encuentro`/`a_domicilio`/`zona` ⇒ punto de referencia obligatorio.
 */
import type {
  ActualizarServicioPeticion,
  ClaseServicio,
  CrearServicioPeticion,
  EstadoOferta,
  FichaDetalle,
  ModalidadServicio,
  RespuestaPaginada,
  Servicio,
  UnidadPrecio,
} from '@trekko/contracts';

import { clienteApi } from '@/core/api';

import { esNoEncontrado } from './errores-prestador';
import {
  aCoordenada,
  aEntero,
  aNumero,
  listaSeparada,
  textoOpcional,
} from './formulario';
import {
  RUTAS_API_PRESTADOR,
  rutaFicha,
  rutaServicio,
  rutaServiciosDePrestador,
} from './rutas-api';
import type { PuertoClientePrestador } from './prestador.service';

/** Estado del formulario tal como lo maneja la pantalla (texto). */
export interface DatosServicioForm {
  nombre: string;
  descripcion: string;
  clase: ClaseServicio;
  modalidad: ModalidadServicio;
  lugarId: string | null;
  puntoLat: string;
  puntoLng: string;
  duracionMin: string;
  duracionMax: string;
  precio: string;
  unidadPrecio: UnidadPrecio | null;
  capacidad: string;
  idiomas: string;
  incluye: string;
  requiereReserva: boolean;
  temporada: string;
  estado: EstadoOferta;
  telefono: string;
  whatsapp: string;
}

export type ErrorServicio =
  | 'nombre'
  | 'lugarId'
  | 'puntoEncuentro'
  | 'duracionMin'
  | 'duracionMax'
  | 'precio'
  | 'capacidad';

export type ErroresServicio = Partial<Record<ErrorServicio, string>>;

export interface DependenciasServicios {
  cliente: PuertoClientePrestador;
}

export interface ServicioServicios {
  listarDePrestador(prestadorId: string): Promise<Servicio[]>;
  obtener(id: string): Promise<Servicio | null>;
  validar(datos: DatosServicioForm): ErroresServicio;
  crear(datos: DatosServicioForm): Promise<Servicio>;
  actualizar(id: string, datos: DatosServicioForm): Promise<Servicio>;
  eliminar(id: string): Promise<void>;
}

/** `renta` siempre se ofrece en sitio (regla de la ola). */
export function modalidadEfectiva(
  clase: ClaseServicio,
  modalidad: ModalidadServicio,
): ModalidadServicio {
  return clase === 'renta' ? 'en_sitio' : modalidad;
}

interface Punto {
  lat: number;
  lng: number;
}

function puntoDe(datos: DatosServicioForm): Punto | null {
  const lat = aCoordenada(datos.puntoLat, 90);
  const lng = aCoordenada(datos.puntoLng, 180);
  if (lat === null || lng === null || Number.isNaN(lat) || Number.isNaN(lng)) {
    return null;
  }
  return { lat, lng };
}

function aPeticion(datos: DatosServicioForm): CrearServicioPeticion {
  const modalidad = modalidadEfectiva(datos.clase, datos.modalidad);
  const precio = aNumero(datos.precio);
  const duracionMin = aEntero(datos.duracionMin);
  const duracionMax = aEntero(datos.duracionMax);
  const capacidad = aEntero(datos.capacidad);
  const punto = modalidad === 'en_sitio' ? null : puntoDe(datos);

  const cuerpo: CrearServicioPeticion = {
    nombre: datos.nombre.trim(),
    clase: datos.clase,
    modalidad,
    lugarId: modalidad === 'en_sitio' ? datos.lugarId : null,
    puntoEncuentro: punto,
    idiomas: listaSeparada(datos.idiomas),
    incluye: listaSeparada(datos.incluye),
    requiereReserva: datos.requiereReserva,
    estado: datos.estado,
  };
  if (precio !== null && !Number.isNaN(precio)) cuerpo.precio = precio;
  if (duracionMin !== null && !Number.isNaN(duracionMin)) {
    cuerpo.duracionMin = duracionMin;
  }
  if (duracionMax !== null && !Number.isNaN(duracionMax)) {
    cuerpo.duracionMax = duracionMax;
  }
  if (capacidad !== null && !Number.isNaN(capacidad)) {
    cuerpo.capacidad = capacidad;
  }
  if (datos.unidadPrecio !== null) cuerpo.unidadPrecio = datos.unidadPrecio;

  const descripcion = textoOpcional(datos.descripcion);
  const temporada = textoOpcional(datos.temporada);
  const telefono = textoOpcional(datos.telefono);
  const whatsapp = textoOpcional(datos.whatsapp);
  if (descripcion !== undefined) cuerpo.descripcion = descripcion;
  if (temporada !== undefined) cuerpo.temporada = temporada;
  if (telefono !== undefined) cuerpo.telefono = telefono;
  if (whatsapp !== undefined) cuerpo.whatsapp = whatsapp;
  return cuerpo;
}

export class ServiciosService implements ServicioServicios {
  constructor(
    private readonly deps: DependenciasServicios = dependenciasPorDefecto,
  ) {}

  async listarDePrestador(prestadorId: string): Promise<Servicio[]> {
    const pagina = await this.deps.cliente.get<RespuestaPaginada<Servicio>>(
      rutaServiciosDePrestador(prestadorId),
    );
    return pagina.data;
  }

  async obtener(id: string): Promise<Servicio | null> {
    try {
      const ficha = await this.deps.cliente.get<FichaDetalle>(rutaFicha(id));
      return ficha.servicio ?? null;
    } catch (error) {
      if (esNoEncontrado(error)) {
        return null;
      }
      throw error;
    }
  }

  validar(datos: DatosServicioForm): ErroresServicio {
    const errores: ErroresServicio = {};
    if (datos.nombre.trim().length === 0) {
      errores.nombre = 'nombre';
    }

    const modalidad = modalidadEfectiva(datos.clase, datos.modalidad);
    if (modalidad === 'en_sitio') {
      if (datos.lugarId === null) {
        errores.lugarId = 'lugarId';
      }
    } else if (puntoDe(datos) === null) {
      errores.puntoEncuentro = 'puntoEncuentro';
    }

    const duracionMin = aEntero(datos.duracionMin);
    if (duracionMin !== null && (Number.isNaN(duracionMin) || duracionMin < 1)) {
      errores.duracionMin = 'duracionMin';
    }
    const duracionMax = aEntero(datos.duracionMax);
    if (duracionMax !== null && (Number.isNaN(duracionMax) || duracionMax < 1)) {
      errores.duracionMax = 'duracionMax';
    }
    const precio = aNumero(datos.precio);
    if (precio !== null && (Number.isNaN(precio) || precio < 0)) {
      errores.precio = 'precio';
    }
    const capacidad = aEntero(datos.capacidad);
    if (capacidad !== null && (Number.isNaN(capacidad) || capacidad < 1)) {
      errores.capacidad = 'capacidad';
    }
    return errores;
  }

  crear(datos: DatosServicioForm): Promise<Servicio> {
    return this.deps.cliente.post<Servicio>(
      RUTAS_API_PRESTADOR.servicios,
      aPeticion(datos),
    );
  }

  actualizar(id: string, datos: DatosServicioForm): Promise<Servicio> {
    const cuerpo: ActualizarServicioPeticion = aPeticion(datos);
    return this.deps.cliente.patch<Servicio>(rutaServicio(id), cuerpo);
  }

  async eliminar(id: string): Promise<void> {
    await this.deps.cliente.delete<void>(rutaServicio(id));
  }
}

const dependenciasPorDefecto: DependenciasServicios = {
  cliente: clienteApi,
};

export const serviciosService = new ServiciosService();
