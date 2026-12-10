/**
 * Formulario de lugar: validación y conversión al contrato E-48.
 * La dirección estructurada y el texto libre se envían juntos; el API decide
 * qué columnas guarda.
 */
import type {
  ActualizarLugarPeticion,
  CrearLugarPeticion,
  Lugar,
} from '@trekko/contracts';

import { aCoordenada, textoOpcional } from './formulario';
import {
  editorAHorario,
  editorHorarioValido,
  horarioEditorVacio,
} from './horario-editor';
import type { HorarioEditor } from '../types';

export interface DatosLugarForm {
  nombre: string;
  descripcion: string;
  categoriaSlug: string;
  municipioId: number | null;
  direccion: string;
  calle: string;
  numExterior: string;
  numInterior: string;
  colonia: string;
  zona: string;
  localidad: string;
  codigoPostal: string;
  referencias: string;
  lat: string;
  lng: string;
  horario: HorarioEditor;
  telefono: string;
  whatsapp: string;
  estado: 'publicado' | 'oculto';
}

export type ErrorLugar =
  | 'nombre'
  | 'categoriaSlug'
  | 'municipioId'
  | 'ubicacion'
  | 'horario';

export type ErroresLugar = Partial<Record<ErrorLugar, string>>;

export function lugarVacio(): DatosLugarForm {
  return {
    nombre: '',
    descripcion: '',
    categoriaSlug: '',
    municipioId: null,
    direccion: '',
    calle: '',
    numExterior: '',
    numInterior: '',
    colonia: '',
    zona: '',
    localidad: '',
    codigoPostal: '',
    referencias: '',
    lat: '',
    lng: '',
    horario: horarioEditorVacio(),
    telefono: '',
    whatsapp: '',
    estado: 'publicado',
  };
}

export function validarLugar(datos: DatosLugarForm): ErroresLugar {
  const errores: ErroresLugar = {};
  if (datos.nombre.trim().length === 0) {
    errores.nombre = 'nombre';
  }
  if (datos.categoriaSlug.length === 0) {
    errores.categoriaSlug = 'categoriaSlug';
  }
  if (datos.municipioId === null) {
    errores.municipioId = 'municipioId';
  }
  const lat = aCoordenada(datos.lat, 90);
  const lng = aCoordenada(datos.lng, 180);
  if (lat === null || lng === null || Number.isNaN(lat) || Number.isNaN(lng)) {
    errores.ubicacion = 'ubicacion';
  }
  if (!editorHorarioValido(datos.horario)) {
    errores.horario = 'horario';
  }
  return errores;
}

function camposComunes(
  datos: DatosLugarForm,
): Omit<CrearLugarPeticion, 'nombre' | 'categoriaSlug' | 'municipioId' | 'lat' | 'lng'> {
  const campos: Omit<
    CrearLugarPeticion,
    'nombre' | 'categoriaSlug' | 'municipioId' | 'lat' | 'lng'
  > = {
    horario: editorAHorario(datos.horario),
    estado: datos.estado,
  };
  const descripcion = textoOpcional(datos.descripcion);
  const direccion = textoOpcional(datos.direccion);
  const calle = textoOpcional(datos.calle);
  const numExterior = textoOpcional(datos.numExterior);
  const numInterior = textoOpcional(datos.numInterior);
  const colonia = textoOpcional(datos.colonia);
  const zona = textoOpcional(datos.zona);
  const localidad = textoOpcional(datos.localidad);
  const codigoPostal = textoOpcional(datos.codigoPostal);
  const referencias = textoOpcional(datos.referencias);
  const telefono = textoOpcional(datos.telefono);
  const whatsapp = textoOpcional(datos.whatsapp);
  if (descripcion !== undefined) campos.descripcion = descripcion;
  if (direccion !== undefined) campos.direccion = direccion;
  if (calle !== undefined) campos.calle = calle;
  if (numExterior !== undefined) campos.numExterior = numExterior;
  if (numInterior !== undefined) campos.numInterior = numInterior;
  if (colonia !== undefined) campos.colonia = colonia;
  if (zona !== undefined) campos.zona = zona;
  if (localidad !== undefined) campos.localidad = localidad;
  if (codigoPostal !== undefined) campos.codigoPostal = codigoPostal;
  if (referencias !== undefined) campos.referencias = referencias;
  if (telefono !== undefined) campos.telefono = telefono;
  if (whatsapp !== undefined) campos.whatsapp = whatsapp;
  return campos;
}

export function datosLugarDesde(lugar: Lugar, horario: HorarioEditor): DatosLugarForm {
  return {
    nombre: lugar.nombre,
    descripcion: lugar.descripcion ?? '',
    categoriaSlug: lugar.categoria.slug,
    municipioId: lugar.municipioId,
    direccion: lugar.direccion ?? '',
    calle: lugar.calle ?? '',
    numExterior: lugar.numExterior ?? '',
    numInterior: lugar.numInterior ?? '',
    colonia: lugar.colonia ?? '',
    zona: lugar.zona ?? '',
    localidad: lugar.localidad ?? '',
    codigoPostal: lugar.codigoPostal ?? '',
    referencias: lugar.referencias ?? '',
    lat: String(lugar.ubicacion.lat),
    lng: String(lugar.ubicacion.lng),
    horario,
    telefono: lugar.telefono ?? '',
    whatsapp: lugar.whatsapp ?? '',
    estado: lugar.estado === 'oculto' ? 'oculto' : 'publicado',
  };
}

export function aCreacionLugar(datos: DatosLugarForm): CrearLugarPeticion {
  return {
    ...camposComunes(datos),
    nombre: datos.nombre.trim(),
    categoriaSlug: datos.categoriaSlug,
    municipioId: datos.municipioId ?? 0,
    lat: aCoordenada(datos.lat, 90) as number,
    lng: aCoordenada(datos.lng, 180) as number,
  };
}

export function aActualizacionLugar(
  datos: DatosLugarForm,
  lugar: Lugar,
): ActualizarLugarPeticion {
  const actualizacion: ActualizarLugarPeticion = {
    ...camposComunes(datos),
    nombre: datos.nombre.trim(),
    categoriaSlug: datos.categoriaSlug,
    municipioId: datos.municipioId ?? lugar.municipioId,
    lat: aCoordenada(datos.lat, 90) as number,
    lng: aCoordenada(datos.lng, 180) as number,
  };
  // El PATCH acepta los cuatro estados de publicación; el formulario móvil
  // solo ofrece publicado/oculto (los demás son del panel admin).
  if (lugar.estado === 'borrador' || lugar.estado === 'en_revision') {
    actualizacion.estado = lugar.estado;
  }
  return actualizacion;
}
