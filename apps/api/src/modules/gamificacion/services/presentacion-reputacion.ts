import type {
  Aporte,
  CheckIn,
  FuenteDuracionObservada,
  Resena,
  ResenaFicha,
} from '@trekko/contracts';
import type { FilaAporte } from '../repositories/aporte.repository';
import type { FilaCheckIn } from '../repositories/check-in.repository';
import type { FilaDuracionObservada } from '../repositories/duracion.repository';
import type {
  FilaResena,
  FilaResenaPublica,
} from '../repositories/resena.repository';

export function aCheckIn(fila: FilaCheckIn): CheckIn {
  return {
    id: fila.id,
    usuarioId: fila.usuario_id,
    fichaId: fila.ficha_id,
    metodo: fila.metodo,
    ubicacion:
      fila.lat === null || fila.lng === null
        ? null
        : { lat: Number(fila.lat), lng: Number(fila.lng) },
    precisionM: fila.precision_m,
    distanciaM: fila.distancia_m,
    duracionMin: fila.duracion_min,
    opId: fila.op_id,
    fecha: new Date(fila.fecha).toISOString(),
    sincronizado: fila.sincronizado,
  };
}

export function aAporte(fila: FilaAporte): Aporte {
  return {
    id: fila.id,
    fichaId: fila.ficha_id,
    usuarioId: fila.usuario_id,
    tipo: fila.tipo,
    texto: fila.texto,
    duracionMin: fila.duracion_min,
    fotos: fila.fotos ?? [],
    estado: fila.estado,
    creadoEn: new Date(fila.creado_en).toISOString(),
  };
}

export function aFuenteDuracion(
  fila: FilaDuracionObservada,
): FuenteDuracionObservada {
  return {
    fuente: fila.fuente,
    p50Min: fila.p50_min,
    p90Min: fila.p90_min,
    n: fila.n,
    actualizadoEn: new Date(fila.actualizado_en).toISOString(),
  };
}

export function aResena(fila: FilaResena): Resena {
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

export function aResenaFicha(fila: FilaResenaPublica): ResenaFicha {
  return {
    id: fila.id,
    calificacion: fila.calificacion,
    texto: fila.texto,
    origen: fila.origen,
    creadoEn: new Date(fila.creado_en).toISOString(),
    autor: { nombre: fila.autor_nombre },
  };
}
