/**
 * Utilidades de contraste WCAG 2.1 usadas por el test del tema (FRONT-01 t3).
 * No dependen de React Native para poder probarse aisladas.
 */

/** Normaliza `#RGB`/`#RRGGBB` a canales 0–255. Lanza si el formato es inválido. */
export function canalesRgb(hex: string): [number, number, number] {
  const limpio = hex.trim().replace(/^#/, '');
  const expandido =
    limpio.length === 3
      ? limpio
          .split('')
          .map((c) => c + c)
          .join('')
      : limpio;

  if (!/^[0-9a-fA-F]{6}$/.test(expandido)) {
    throw new Error(`Color hexadecimal inválido: ${hex}`);
  }

  return [
    Number.parseInt(expandido.slice(0, 2), 16),
    Number.parseInt(expandido.slice(2, 4), 16),
    Number.parseInt(expandido.slice(4, 6), 16),
  ];
}

function lineal(canal: number): number {
  const c = canal / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Luminancia relativa según WCAG 2.1. */
export function luminanciaRelativa(hex: string): number {
  const [r, g, b] = canalesRgb(hex).map(lineal) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razón de contraste entre dos colores (1–21). */
export function razonDeContraste(hexA: string, hexB: string): number {
  const [claro, oscuro] = [luminanciaRelativa(hexA), luminanciaRelativa(hexB)].sort(
    (a, b) => b - a,
  ) as [number, number];
  return (claro + 0.05) / (oscuro + 0.05);
}

/**
 * Cumple WCAG AA: 4.5:1 para texto normal y 3:1 para texto grande (≥ 24 px o
 * ≥ 18.66 px en negrita).
 */
export function cumpleAA(
  hexA: string,
  hexB: string,
  opciones: { textoGrande?: boolean } = {},
): boolean {
  const minimo = opciones.textoGrande === true ? 3 : 4.5;
  return razonDeContraste(hexA, hexB) >= minimo;
}
