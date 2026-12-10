/**
 * Resolución pura del contacto con herencia (OLA-2-B1).
 *
 * Precedencia: `ficha → negocio → prestador`. En B1 la tabla `ficha` todavía
 * no existe (B2); el nivel se acepta aquí para que el resolutor sea el punto
 * de extensión único cuando se agregue. La precedencia es por **nivel**, no
 * campo por campo: el primer nivel con al menos un dato usable proporciona el
 * bloque completo, igual que `PoiDetalle.contactoOrigen` de OLA-1.
 */

/** Campos de contacto que pueden heredarse entre niveles. */
export type CampoContactoHeredado =
  | 'telefono'
  | 'whatsapp'
  | 'sitioWeb'
  | 'instagram'
  | 'correoContacto';

/** Contacto de un nivel (ficha, negocio o prestador). */
export type NivelContactoHeredado = Partial<
  Record<CampoContactoHeredado, string | null | undefined>
>;

/** Niveles disponibles, del más específico al más general. */
export interface NivelesContactoHeredado {
  /** Ficha (B2). Ausente en B1. */
  ficha?: NivelContactoHeredado | null;
  negocio?: NivelContactoHeredado | null;
  prestador?: NivelContactoHeredado | null;
}

/** Origen del contacto resuelto; `null` si ningún nivel tiene datos. */
export type OrigenContactoHeredado = 'ficha' | 'negocio' | 'prestador';

export interface ResultadoContactoHeredado {
  contacto: NivelContactoHeredado;
  origen: OrigenContactoHeredado | null;
}

const CAMPOS: readonly CampoContactoHeredado[] = [
  'telefono',
  'whatsapp',
  'sitioWeb',
  'instagram',
  'correoContacto',
];

const ORDEN_NIVELES: ReadonlyArray<{
  origen: OrigenContactoHeredado;
  clave: keyof NivelesContactoHeredado;
}> = [
  { origen: 'ficha', clave: 'ficha' },
  { origen: 'negocio', clave: 'negocio' },
  { origen: 'prestador', clave: 'prestador' },
];

/** Copia solo los campos con texto no vacío; el resto se descarta. */
function limpiarNivel(
  nivel: NivelContactoHeredado | null | undefined,
): NivelContactoHeredado {
  const limpio: NivelContactoHeredado = {};
  for (const campo of CAMPOS) {
    const valor = nivel?.[campo];
    if (typeof valor === 'string') {
      const texto = valor.trim();
      if (texto !== '') {
        limpio[campo] = texto;
      }
    }
  }
  return limpio;
}

/**
 * Devuelve el contacto del primer nivel utilizable y su origen. No inventa
 * datos: sin contacto devuelve `{ contacto: {}, origen: null }`.
 */
export function resolverContactoHeredado(
  niveles: NivelesContactoHeredado,
): ResultadoContactoHeredado {
  for (const { origen, clave } of ORDEN_NIVELES) {
    const contacto = limpiarNivel(niveles[clave]);
    if (Object.keys(contacto).length > 0) {
      return { contacto, origen };
    }
  }
  return { contacto: {}, origen: null };
}
