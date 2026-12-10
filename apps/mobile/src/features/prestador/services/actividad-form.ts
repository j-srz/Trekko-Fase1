/** Valores iniciales del formulario de actividad (nueva o existente). */
import type { Actividad } from '@trekko/contracts';

import type { DatosActividadForm } from './actividades.service';

export function actividadVacia(): DatosActividadForm {
  return {
    nombre: '',
    descripcion: '',
    modo: 'autoguiada',
    origen: 'lugar',
    lugarId: null,
    servicioId: null,
    dificultad: null,
    duracionMin: '',
    duracionMax: '',
    temporada: '',
    requiereEquipo: false,
    edadMin: '',
    costo: '',
    estado: 'publicado',
  };
}

export function actividadDesde(actividad: Actividad | null): DatosActividadForm {
  if (actividad === null) {
    return actividadVacia();
  }
  return {
    nombre: actividad.nombre,
    descripcion: actividad.descripcion ?? '',
    modo: actividad.modo,
    origen: actividad.lugarId !== null ? 'lugar' : 'servicio',
    lugarId: actividad.lugarId,
    servicioId: actividad.servicioId,
    dificultad: actividad.dificultad,
    duracionMin:
      actividad.duracionMin === null ? '' : String(actividad.duracionMin),
    duracionMax:
      actividad.duracionMax === null ? '' : String(actividad.duracionMax),
    temporada: actividad.temporada ?? '',
    requiereEquipo: actividad.requiereEquipo,
    edadMin: actividad.edadMin === null ? '' : String(actividad.edadMin),
    costo: actividad.costo === null ? '' : String(actividad.costo),
    estado: actividad.estado,
  };
}
