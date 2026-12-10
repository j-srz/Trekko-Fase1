import type {
  Actividad,
  ContactoFicha,
  FichaAdmin,
  Lugar,
  Media,
  OrigenContactoFicha,
  PrestadorPropio,
  PrestadorPublico,
  Resena,
  Servicio,
  ServicioResumen,
  Tarifa,
} from '@trekko/contracts';
import { resolverContactoHeredado } from './contacto-heredado';
import type { ContextoFicha } from '../repositories/ficha.repository';
import type { FilaActividad } from '../repositories/actividad.repository';
import type { FilaLugar } from '../repositories/lugar.repository';
import type { FilaMedia } from '../repositories/media.repository';
import type { FilaPrestador } from '../repositories/prestador.repository';
import type { FilaServicio } from '../repositories/servicio.repository';
import type { FilaTarifa } from '../repositories/tarifa.repository';
import type { FilaFichaAdmin } from '../repositories/ficha.repository';

/** Contacto resuelto y su origen para cualquier ficha. */
export function contactoDeContexto(ctx: ContextoFicha): {
  contacto: ContactoFicha;
  contactoOrigen: OrigenContactoFicha | null;
} {
  const resultado = resolverContactoHeredado({
    ficha: {
      telefono: ctx.telefono,
      whatsapp: ctx.whatsapp,
      sitioWeb: ctx.sitio_web,
      instagram: ctx.instagram,
    },
    negocio: ctx.negocio_contacto
      ? {
          telefono: ctx.negocio_contacto.telefono,
          whatsapp: ctx.negocio_contacto.whatsapp,
        }
      : null,
    prestador: {
      telefono: ctx.prestador_telefono,
      whatsapp: ctx.prestador_whatsapp,
      sitioWeb: ctx.prestador_sitio_web,
      instagram: ctx.prestador_instagram,
      correoContacto: ctx.prestador_correo_contacto,
    },
  });

  const contacto: ContactoFicha = {};
  for (const campo of [
    'telefono',
    'whatsapp',
    'sitioWeb',
    'instagram',
    'correoContacto',
  ] as const) {
    const valor = resultado.contacto[campo];
    if (typeof valor === 'string') {
      contacto[campo] = valor;
    }
  }
  return { contacto, contactoOrigen: resultado.origen };
}

/** `true` si el usuario es dueño de la ficha o es admin. */
export function esPropietarioDeContexto(
  ctx: ContextoFicha,
  usuarioId: string,
  esAdmin: boolean,
): boolean {
  return esAdmin || ctx.propietario_usuario_id === usuarioId;
}

function numero(valor: string | number | null): number | null {
  if (valor === null) {
    return null;
  }
  return Number(valor);
}

function puntoDe(
  lat: number | null,
  lng: number | null,
): { lat: number; lng: number } | null {
  if (lat === null || lng === null) {
    return null;
  }
  return { lat: Number(lat), lng: Number(lng) };
}

function geojson<T>(valor: string | null): T | null {
  if (!valor) {
    return null;
  }
  return JSON.parse(valor) as T;
}

export function aLugar(fila: FilaLugar, ctx: ContextoFicha): Lugar {
  const { contacto, contactoOrigen } = contactoDeContexto(ctx);
  return {
    id: fila.id,
    negocioId: fila.negocio_id,
    nombre: fila.nombre,
    descripcion: fila.descripcion,
    categoria: {
      id: fila.categoria_id,
      slug: fila.categoria_slug,
      nombre: fila.categoria_nombre,
    },
    municipioId: fila.municipio_id,
    destinoId: fila.destino_id,
    ubicacion: { lat: Number(fila.lat), lng: Number(fila.lng) },
    direccion: fila.direccion,
    calle: fila.calle,
    numExterior: fila.num_exterior,
    numInterior: fila.num_interior,
    colonia: fila.colonia,
    zona: fila.zona,
    localidad: fila.localidad,
    codigoPostal: fila.codigo_postal,
    referencias: fila.referencias,
    costoPromedio: Number(fila.costo_promedio),
    duracionVisitaMin: fila.duracion_visita_min,
    horario: fila.horario,
    telefono: fila.telefono,
    whatsapp: fila.whatsapp,
    sitioWeb: fila.sitio_web,
    instagram: fila.instagram,
    fotos: fila.fotos ?? [],
    puntoSeguro: fila.punto_seguro,
    esEjemplo: fila.es_ejemplo,
    estado: fila.estado as Lugar['estado'],
    creadoEn: new Date(fila.creado_en).toISOString(),
    actualizadoEn: new Date(fila.actualizado_en).toISOString(),
    contacto,
    contactoOrigen,
  };
}

export function aServicioResumen(fila: FilaServicio): ServicioResumen {
  return {
    id: fila.id,
    prestadorId: fila.prestador_id,
    lugarId: fila.lugar_id,
    nombre: fila.nombre,
    clase: fila.clase,
    modalidad: fila.modalidad,
    precio: numero(fila.precio),
    unidadPrecio: fila.unidad_precio,
    duracionMin: fila.duracion_min,
    estado: fila.estado,
    esEjemplo: fila.es_ejemplo,
  };
}

export function aServicio(fila: FilaServicio, ctx: ContextoFicha): Servicio {
  const { contacto, contactoOrigen } = contactoDeContexto(ctx);
  return {
    ...aServicioResumen(fila),
    descripcion: fila.descripcion,
    categoriaId: fila.categoria_id,
    destinoId: fila.destino_id,
    puntoEncuentro: puntoDe(fila.punto_lat, fila.punto_lng),
    areaCobertura: geojson<Servicio['areaCobertura']>(fila.area_geojson),
    duracionMax: fila.duracion_max,
    capacidad: fila.capacidad,
    idiomas: fila.idiomas ?? [],
    incluye: fila.incluye ?? [],
    requiereReserva: fila.requiere_reserva,
    horario: fila.horario,
    temporada: fila.temporada,
    telefono: fila.ficha_telefono,
    whatsapp: fila.ficha_whatsapp,
    sitioWeb: fila.ficha_sitio_web,
    instagram: fila.ficha_instagram,
    creadoEn: new Date(fila.creado_en).toISOString(),
    actualizadoEn: new Date(fila.actualizado_en).toISOString(),
    contacto,
    contactoOrigen,
  };
}

export function aActividad(
  fila: FilaActividad,
  ctx: ContextoFicha,
): Actividad {
  const { contacto, contactoOrigen } = contactoDeContexto(ctx);
  return {
    id: fila.id,
    lugarId: fila.lugar_id,
    servicioId: fila.servicio_id,
    nombre: fila.nombre,
    modo: fila.modo,
    sendero: geojson<Actividad['sendero']>(fila.sendero_geojson),
    dificultad: fila.dificultad,
    descripcion: fila.descripcion,
    categoriaId: fila.categoria_id,
    destinoId: fila.destino_id,
    duracionMin: fila.duracion_min,
    duracionMax: fila.duracion_max,
    temporada: fila.temporada,
    requiereEquipo: fila.requiere_equipo,
    edadMin: fila.edad_min,
    costo: numero(fila.costo),
    esRecomendacion: fila.es_recomendacion,
    estado: fila.estado,
    esEjemplo: fila.es_ejemplo,
    creadoEn: new Date(fila.creado_en).toISOString(),
    actualizadoEn: new Date(fila.actualizado_en).toISOString(),
    contacto,
    contactoOrigen,
  };
}

export function aTarifa(fila: FilaTarifa): Tarifa {
  return {
    id: fila.id,
    fichaId: fila.ficha_id,
    nombre: fila.nombre,
    tipoPersona: fila.tipo_persona,
    precio: Number(fila.precio),
    moneda: fila.moneda,
    unidad: fila.unidad,
    condiciones: fila.condiciones,
    vigenciaInicio: fila.vigencia_inicio,
    vigenciaFin: fila.vigencia_fin,
    esBase: fila.es_base,
  };
}

export function aMedia(fila: FilaMedia): Media {
  return {
    id: fila.id,
    fichaId: fila.ficha_id,
    poiId: fila.poi_id,
    url: fila.url,
    miniaturaUrl: fila.miniatura_url,
    alt: fila.alt,
    credito: fila.credito,
    orden: fila.orden,
    esPortada: fila.es_portada,
    creadoEn: new Date(fila.creado_en).toISOString(),
  };
}

export function aFichaAdmin(fila: FilaFichaAdmin): FichaAdmin {
  return {
    id: fila.id,
    tipo: fila.tipo,
    nombre: fila.nombre,
    estado: fila.estado as FichaAdmin['estado'],
    esEjemplo: fila.es_ejemplo,
    categoriaId: fila.categoria_id,
    categoriaSlug: fila.categoria_slug,
    destinoId: fila.destino_id,
    precioMin: numero(fila.precio_min),
    precioMax: numero(fila.precio_max),
    unidadPrecio: fila.unidad_precio,
    creadoEn: new Date(fila.creado_en).toISOString(),
    actualizadoEn: new Date(fila.actualizado_en).toISOString(),
  };
}

export function aPrestadorPublico(
  fila: FilaPrestador,
  ocultarContacto: boolean,
): PrestadorPublico {
  return {
    id: fila.id,
    tipo: fila.tipo,
    nombre: fila.nombre,
    descripcion: fila.descripcion,
    telefono: ocultarContacto ? null : fila.telefono,
    whatsapp: ocultarContacto ? null : fila.whatsapp,
    correoContacto: ocultarContacto ? null : fila.correo_contacto,
    sitioWeb: ocultarContacto ? null : fila.sitio_web,
    instagram: ocultarContacto ? null : fila.instagram,
    idiomas: fila.idiomas ?? [],
    verificado: fila.verificado,
    estado: fila.estado,
    creadoEn: new Date(fila.creado_en).toISOString(),
    actualizadoEn: new Date(fila.actualizado_en).toISOString(),
  };
}

export function aPrestadorPropio(fila: FilaPrestador): PrestadorPropio {
  return {
    ...aPrestadorPublico(fila, false),
    usuarioId: fila.usuario_id,
  };
}

export function aResena(fila: {
  id: string;
  usuario_id: string;
  ficha_id: string;
  check_in_id: string | null;
  calificacion: number;
  texto: string | null;
  origen: 'verificada' | 'semilla';
  oculta: boolean;
  creado_en: Date;
}): Resena {
  return {
    id: fila.id,
    usuarioId: fila.usuario_id,
    fichaId: fila.ficha_id,
    checkInId: fila.check_in_id,
    calificacion: fila.calificacion,
    texto: fila.texto,
    origen: fila.origen,
    oculta: fila.oculta,
    creadoEn: new Date(fila.creado_en).toISOString(),
  };
}
