/**
 * Actividades del prestador (E-50).
 *
 * `GET /actividades` no filtra por dueño: el API devuelve las publicadas y los
 * borradores propios. Para listar «mis actividades» se cruzan los lugares del
 * negocio y los servicios del prestador con `lugarId`/`servicioId` de cada
 * actividad (decisión OLA2B5-05). Una actividad sin lugar ni servicio solo la
 * puede crear un admin, así que el formulario exige uno de los dos.
 */
import type {
  Actividad,
  ActualizarActividadPeticion,
  CrearActividadPeticion,
  DificultadActividad,
  EstadoOferta,
  FichaDetalle,
  Lugar,
  ModoActividad,
  NegocioPropio,
  PrestadorPropio,
  RespuestaPaginada,
  Servicio,
} from '@trekko/contracts';

import { clienteApi } from '@/core/api';

import { esNoEncontrado, esSinPerfil } from './errores-prestador';
import { aEntero, aNumero, textoOpcional } from './formulario';
import {
  RUTAS_API_PRESTADOR,
  RUTA_ACTIVIDADES_PAGINA,
  rutaActividad,
  rutaFicha,
  rutaLugaresDeNegocio,
  rutaServiciosDePrestador,
} from './rutas-api';
import type { PuertoClientePrestador } from './prestador.service';

export type OrigenActividad = 'lugar' | 'servicio';

export interface DatosActividadForm {
  nombre: string;
  descripcion: string;
  modo: ModoActividad;
  origen: OrigenActividad;
  lugarId: string | null;
  servicioId: string | null;
  dificultad: DificultadActividad | null;
  duracionMin: string;
  duracionMax: string;
  temporada: string;
  requiereEquipo: boolean;
  edadMin: string;
  costo: string;
  estado: EstadoOferta;
}

export type ErrorActividad =
  | 'nombre'
  | 'origen'
  | 'duracionMin'
  | 'duracionMax'
  | 'edadMin'
  | 'costo';

export type ErroresActividad = Partial<Record<ErrorActividad, string>>;

export interface DependenciasActividades {
  cliente: PuertoClientePrestador;
}

export interface ServicioActividades {
  listarPropias(): Promise<Actividad[]>;
  obtener(id: string): Promise<Actividad | null>;
  validar(datos: DatosActividadForm): ErroresActividad;
  crear(datos: DatosActividadForm): Promise<Actividad>;
  actualizar(id: string, datos: DatosActividadForm): Promise<Actividad>;
  eliminar(id: string): Promise<void>;
}

function aPeticion(datos: DatosActividadForm): CrearActividadPeticion {
  const cuerpo: CrearActividadPeticion = {
    nombre: datos.nombre.trim(),
    modo: datos.modo,
    lugarId: datos.origen === 'lugar' ? datos.lugarId : null,
    servicioId: datos.origen === 'servicio' ? datos.servicioId : null,
    requiereEquipo: datos.requiereEquipo,
    estado: datos.estado,
  };
  if (datos.dificultad !== null) cuerpo.dificultad = datos.dificultad;

  const duracionMin = aEntero(datos.duracionMin);
  const duracionMax = aEntero(datos.duracionMax);
  const edadMin = aEntero(datos.edadMin);
  const costo = aNumero(datos.costo);
  if (duracionMin !== null && !Number.isNaN(duracionMin)) {
    cuerpo.duracionMin = duracionMin;
  }
  if (duracionMax !== null && !Number.isNaN(duracionMax)) {
    cuerpo.duracionMax = duracionMax;
  }
  if (edadMin !== null && !Number.isNaN(edadMin)) cuerpo.edadMin = edadMin;
  if (costo !== null && !Number.isNaN(costo)) cuerpo.costo = costo;

  const descripcion = textoOpcional(datos.descripcion);
  const temporada = textoOpcional(datos.temporada);
  if (descripcion !== undefined) cuerpo.descripcion = descripcion;
  if (temporada !== undefined) cuerpo.temporada = temporada;
  return cuerpo;
}

export class ActividadesService implements ServicioActividades {
  constructor(
    private readonly deps: DependenciasActividades = dependenciasPorDefecto,
  ) {}

  async listarPropias(): Promise<Actividad[]> {
    let prestador: PrestadorPropio;
    try {
      prestador = await this.deps.cliente.get<PrestadorPropio>(
        RUTAS_API_PRESTADOR.prestadorMio,
      );
    } catch (error) {
      if (esSinPerfil(error)) {
        return [];
      }
      throw error;
    }

    let negocios: NegocioPropio[] = [];
    try {
      negocios = await this.deps.cliente.get<NegocioPropio[]>(
        RUTAS_API_PRESTADOR.negociosMios,
      );
    } catch (error) {
      if (!esSinPerfil(error)) {
        throw error;
      }
    }

    const lugarIds = new Set<string>();
    for (const negocio of negocios) {
      const lugares = await this.deps.cliente.get<Lugar[]>(
        rutaLugaresDeNegocio(negocio.id),
      );
      for (const lugar of lugares) {
        lugarIds.add(lugar.id);
      }
    }

    const servicios = await this.deps.cliente.get<
      RespuestaPaginada<Servicio>
    >(rutaServiciosDePrestador(prestador.id));
    const servicioIds = new Set(servicios.data.map((servicio) => servicio.id));

    const pagina = await this.deps.cliente.get<RespuestaPaginada<Actividad>>(
      RUTA_ACTIVIDADES_PAGINA,
    );

    return pagina.data.filter((actividad) => {
      if (actividad.lugarId !== null && lugarIds.has(actividad.lugarId)) {
        return true;
      }
      return (
        actividad.servicioId !== null &&
        servicioIds.has(actividad.servicioId)
      );
    });
  }

  async obtener(id: string): Promise<Actividad | null> {
    try {
      const ficha = await this.deps.cliente.get<FichaDetalle>(rutaFicha(id));
      return ficha.actividad ?? null;
    } catch (error) {
      if (esNoEncontrado(error)) {
        return null;
      }
      throw error;
    }
  }

  validar(datos: DatosActividadForm): ErroresActividad {
    const errores: ErroresActividad = {};
    if (datos.nombre.trim().length === 0) {
      errores.nombre = 'nombre';
    }

    const referencia =
      datos.origen === 'lugar' ? datos.lugarId : datos.servicioId;
    if (referencia === null) {
      errores.origen = 'origen';
    }

    const duracionMin = aEntero(datos.duracionMin);
    if (duracionMin !== null && (Number.isNaN(duracionMin) || duracionMin < 1)) {
      errores.duracionMin = 'duracionMin';
    }
    const duracionMax = aEntero(datos.duracionMax);
    if (duracionMax !== null && (Number.isNaN(duracionMax) || duracionMax < 1)) {
      errores.duracionMax = 'duracionMax';
    }
    const edadMin = aEntero(datos.edadMin);
    if (edadMin !== null && (Number.isNaN(edadMin) || edadMin < 0)) {
      errores.edadMin = 'edadMin';
    }
    const costo = aNumero(datos.costo);
    if (costo !== null && (Number.isNaN(costo) || costo < 0)) {
      errores.costo = 'costo';
    }
    return errores;
  }

  crear(datos: DatosActividadForm): Promise<Actividad> {
    return this.deps.cliente.post<Actividad>(
      RUTAS_API_PRESTADOR.actividades,
      aPeticion(datos),
    );
  }

  actualizar(id: string, datos: DatosActividadForm): Promise<Actividad> {
    const cuerpo: ActualizarActividadPeticion = aPeticion(datos);
    return this.deps.cliente.patch<Actividad>(rutaActividad(id), cuerpo);
  }

  async eliminar(id: string): Promise<void> {
    await this.deps.cliente.delete<void>(rutaActividad(id));
  }
}

const dependenciasPorDefecto: DependenciasActividades = {
  cliente: clienteApi,
};

export const actividadesService = new ActividadesService();
