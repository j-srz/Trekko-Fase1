import { Injectable } from '@nestjs/common';
import type { ContactoPoi, EnlacesPoi } from '@trekko/contracts';

const MIN_DIGITOS = 8;
const MAX_DIGITOS = 15;

/** Normaliza a E.164 (`+` y dígitos) o `undefined` si no es un teléfono. */
function aE164(valor: unknown): string | undefined {
  if (typeof valor !== 'string') {
    return undefined;
  }

  const digitos = valor.replace(/\D/g, '');
  if (digitos.length < MIN_DIGITOS || digitos.length > MAX_DIGITOS) {
    return undefined;
  }

  return `+${digitos}`;
}

/** Solo acepta URLs absolutas http(s); descarta `javascript:`, `data:`, etc. */
function aUrlSegura(valor: unknown): string | undefined {
  if (typeof valor !== 'string') {
    return undefined;
  }

  try {
    const url = new URL(valor);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return undefined;
    }
    return url.toString();
  } catch {
    return undefined;
  }
}

/**
 * Enlaces de contacto directo (BACK-03 t3). Se construyen SIEMPRE a partir
 * del teléfono/whatsapp almacenado; nunca se reutiliza una URL del cliente.
 */
@Injectable()
export class EnlacesContactoService {
  construir(contacto: ContactoPoi | null | undefined): EnlacesPoi {
    const enlaces: EnlacesPoi = {};

    const whatsapp = aE164(contacto?.whatsapp);
    if (whatsapp) {
      enlaces.whatsapp = `https://wa.me/${whatsapp.slice(1)}`;
    }

    const telefono = aE164(contacto?.telefono);
    if (telefono) {
      enlaces.llamada = `tel:${telefono}`;
    }

    return enlaces;
  }

  /** Contacto público saneado que se devuelve en `PoiDetalle`. */
  sanear(contacto: ContactoPoi | null | undefined): ContactoPoi {
    const saneado: ContactoPoi = {};

    const telefono = aE164(contacto?.telefono);
    if (telefono) {
      saneado.telefono = telefono;
    }

    const whatsapp = aE164(contacto?.whatsapp);
    if (whatsapp) {
      saneado.whatsapp = whatsapp;
    }

    const sitioWeb = aUrlSegura(contacto?.sitioWeb);
    if (sitioWeb) {
      saneado.sitioWeb = sitioWeb;
    }

    return saneado;
  }
}
