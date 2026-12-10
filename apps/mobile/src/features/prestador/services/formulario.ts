/** Conversión de campos de texto de formularios a los tipos del contrato. */

export function textoOpcional(valor: string): string | undefined {
  const limpio = valor.trim();
  return limpio.length > 0 ? limpio : undefined;
}

export function listaSeparada(valor: string): string[] {
  return valor
    .split(',')
    .map((elemento) => elemento.trim())
    .filter((elemento) => elemento.length > 0);
}

/** `null` si está vacío; `NaN` si no es un número válido. */
export function aNumero(valor: string): number | null {
  const limpio = valor.trim().replace(',', '.');
  if (limpio.length === 0) {
    return null;
  }
  const numero = Number(limpio);
  return Number.isFinite(numero) ? numero : Number.NaN;
}

/** `null` si está vacío; `NaN` si no es un entero válido. */
export function aEntero(valor: string): number | null {
  const numero = aNumero(valor);
  if (numero === null || Number.isNaN(numero)) {
    return numero;
  }
  return Number.isInteger(numero) ? numero : Number.NaN;
}

/** Coordenada válida si el texto es numérico y cae en el rango. */
export function aCoordenada(
  valor: string,
  limite: number,
): number | null {
  const numero = aNumero(valor);
  if (numero === null || Number.isNaN(numero)) {
    return numero;
  }
  return Math.abs(numero) <= limite ? numero : Number.NaN;
}
