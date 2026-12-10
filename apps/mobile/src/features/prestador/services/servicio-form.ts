/** Valores iniciales del formulario de servicio (nuevo o existente). */
import type { Servicio } from '@trekko/contracts';

import { modalidadEfectiva, type DatosServicioForm } from './servicios.service';

export function servicioVacio(): DatosServicioForm {
  return {
    nombre: '',
    descripcion: '',
    clase: 'guia',
    modalidad: 'punto_encuentro',
    lugarId: null,
    puntoLat: '',
    puntoLng: '',
    duracionMin: '',
    duracionMax: '',
    precio: '',
    unidadPrecio: 'persona',
    capacidad: '',
    idiomas: '',
    incluye: '',
    requiereReserva: false,
    temporada: '',
    estado: 'publicado',
    telefono: '',
    whatsapp: '',
  };
}

export function servicioDesde(servicio: Servicio | null): DatosServicioForm {
  if (servicio === null) {
    return servicioVacio();
  }
  return {
    nombre: servicio.nombre,
    descripcion: servicio.descripcion ?? '',
    clase: servicio.clase,
    modalidad: modalidadEfectiva(servicio.clase, servicio.modalidad),
    lugarId: servicio.lugarId,
    puntoLat:
      servicio.puntoEncuentro === null
        ? ''
        : String(servicio.puntoEncuentro.lat),
    puntoLng:
      servicio.puntoEncuentro === null
        ? ''
        : String(servicio.puntoEncuentro.lng),
    duracionMin:
      servicio.duracionMin === null ? '' : String(servicio.duracionMin),
    duracionMax:
      servicio.duracionMax === null ? '' : String(servicio.duracionMax),
    precio: servicio.precio === null ? '' : String(servicio.precio),
    unidadPrecio: servicio.unidadPrecio,
    capacidad: servicio.capacidad === null ? '' : String(servicio.capacidad),
    idiomas: servicio.idiomas.join(', '),
    incluye: servicio.incluye.join(', '),
    requiereReserva: servicio.requiereReserva,
    temporada: servicio.temporada ?? '',
    estado: servicio.estado,
    telefono: servicio.telefono ?? '',
    whatsapp: servicio.whatsapp ?? '',
  };
}
