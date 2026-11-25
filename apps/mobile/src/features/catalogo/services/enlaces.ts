/**
 * Enlaces de contacto y mapas (FRONT-04 tareas 3 y 5).
 *
 * Los enlaces del API (`PoiResumen.enlaces`) son la primera opción; si faltan,
 * se construyen desde `contacto` validando E.164 (8–15 dígitos). Nunca se abre
 * una URL arbitraria del servidor: solo `https://wa.me/…` y `tel:…`.
 */
import { Linking } from 'react-native';

import type { ContactoPoi, EnlacesPoi } from '@trekko/contracts';

import type { PoiVista } from '../types';

const MIN_DIGITOS = 8;
const MAX_DIGITOS = 15;

/** Normaliza a E.164 (`+` y dígitos) o `null` si no es un teléfono válido. */
export function aE164(valor: unknown): string | null {
  if (typeof valor !== 'string') {
    return null;
  }

  const digitos = valor.replace(/\D/g, '');
  if (digitos.length < MIN_DIGITOS || digitos.length > MAX_DIGITOS) {
    return null;
  }

  return `+${digitos}`;
}

export function enlaceWhatsApp(numero: unknown): string | null {
  const e164 = aE164(numero);
  return e164 === null ? null : `https://wa.me/${e164.slice(1)}`;
}

export function enlaceLlamada(numero: unknown): string | null {
  const e164 = aE164(numero);
  return e164 === null ? null : `tel:${e164}`;
}

function whatsAppValido(enlace: string | undefined): string | null {
  if (typeof enlace !== 'string') {
    return null;
  }
  const coincidencia = /^https:\/\/wa\.me\/(\d{8,15})$/.exec(enlace);
  return coincidencia?.[1] ? `https://wa.me/${coincidencia[1]}` : null;
}

function llamadaValida(enlace: string | undefined): string | null {
  if (typeof enlace !== 'string') {
    return null;
  }
  const coincidencia = /^tel:\+?(\d{8,15})$/.exec(enlace);
  return coincidencia?.[1] ? `tel:+${coincidencia[1]}` : null;
}

/**
 * Enlaces finales del POI: primero los del API y, si faltan, los construidos
 * desde el contacto saneado. Un dato inválido se descarta (botón oculto).
 */
export function enlacesDeContacto(
  enlaces: EnlacesPoi | null | undefined,
  contacto: ContactoPoi | null | undefined,
): EnlacesPoi {
  const resultado: EnlacesPoi = {};

  const whatsapp =
    whatsAppValido(enlaces?.whatsapp) ??
    enlaceWhatsApp(contacto?.whatsapp) ??
    null;
  if (whatsapp !== null) {
    resultado.whatsapp = whatsapp;
  }

  const llamada =
    llamadaValida(enlaces?.llamada) ?? enlaceLlamada(contacto?.telefono) ?? null;
  if (llamada !== null) {
    resultado.llamada = llamada;
  }

  return resultado;
}

/** URL universal de indicaciones (funciona con o sin app de mapas). */
export function enlaceMapa(ubicacion: Pick<PoiVista, 'ubicacion'>['ubicacion']): string {
  const lat = Number(ubicacion.lat.toFixed(6));
  const lng = Number(ubicacion.lng.toFixed(6));
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

/** Abre un enlace; `false` si el dispositivo no puede (la UI avisa). */
export async function abrirEnlace(url: string): Promise<boolean> {
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}
