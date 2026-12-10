import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Tokens de marca (FRONT-01 tarea 3). Los cuatro colores de marca se conservan
 * EXACTOS; las variantes `*Texto` existen para cumplir contraste AA (4.5:1)
 * sobre fondos claros (decisión F0101-02).
 *
 * Rediseño visual 2026-11 (`docs/DESIGN.md`): tokens **aditivos** — lienzo
 * cálido, tonos suaves, elevaciones teñidas de azul, radio de héroes y rol
 * tipográfico `etiqueta` para micro-etiquetas. Ningún valor existente cambia.
 */
export const colores = {
  // Marca
  azulProfundo: '#0A3641',
  verdeAventura: '#00A86B',
  terracota: '#F4A261',
  blancoHueso: '#F8F9FA',

  // Variantes accesibles y superficies
  verdeAventuraTexto: '#00754A',
  terracotaTexto: '#9A4F0F',
  /** Lienzo cálido de pantalla (DESIGN.md §2.3); `blancoHueso` queda como color de marca. */
  fondo: '#FAF8F5',
  superficie: '#FFFFFF',
  /** Insignias suaves y fondos de acento (traducción de `greenLight` de Stitch). */
  verdeSuave: '#E6F7F0',
  /** Paneles incrustados y campos de formulario sobre tarjeta blanca. */
  superficieSuave: '#F0EDE6',
  textoPrimario: '#0A3641',
  textoInverso: '#FFFFFF',
  textoSecundario: '#4A5A5F',
  borde: '#D5DBDE',

  // Estados (siempre acompañados de texto o icono, nunca solo color)
  errorTexto: '#8C1D18',
  errorFondo: '#FDECEA',
  avisoTexto: '#7A4E00',
  avisoFondo: '#FFF4E5',
} as const;

export const espacio = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  /** Margen lateral obligatorio de todas las pantallas. */
  margenLateral: 24,
} as const;

export const radio = {
  tarjeta: 16,
  /** Héroes con imagen y contenedores destacados (DESIGN.md §5). */
  imagen: 24,
  boton: 12,
  chip: 999,
} as const;

export const tipografia = {
  titulo: { fontSize: 24, lineHeight: 32, fontWeight: '700' },
  subtitulo: { fontSize: 18, lineHeight: 26, fontWeight: '600' },
  cuerpo: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  secundario: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  pie: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
  /**
   * Micro-etiquetas ("eyebrows", DESIGN.md §3): categoría en tarjeta,
   * TREKKO ORIGINALS, PUNTO N · HH:MM. La versalilla es solo visual
   * (`textTransform`); las cadenas viven en i18n con caja normal.
   */
  etiqueta: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
} as const satisfies Record<string, TextStyle>;

/**
 * Elevaciones (DESIGN.md §4): sombras suaves **teñidas con el azul de marca**
 * (traducción de Stitch `0 4px 18px rgba(11,55,91,0.07)`), nunca negras duras.
 * El hairline de las tarjetas se conserva además de la sombra para que la
 * frontera siga visible en gamas bajas donde `elevation` apenas se percibe.
 */
export const elevacion = {
  /** Tarjetas, tarjetas con imagen y paneles. */
  tarjeta: {
    shadowColor: colores.azulProfundo,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 9,
    elevation: 2,
  },
  /** Barra de navegación flotante, barras de acción fijas y hoja inferior. */
  flotante: {
    shadowColor: colores.azulProfundo,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 6,
  },
} as const satisfies Record<string, ViewStyle>;

/**
 * Área táctil mínima: 48 dp en Android y 44 pt en iOS.
 * `Platform.select` deja el valor resuelto una sola vez al cargar el módulo.
 */
export const tactil = {
  minimo: Platform.select({ android: 48, ios: 44, default: 48 }) ?? 48,
} as const;

export const tema = {
  colores,
  espacio,
  radio,
  tipografia,
  tactil,
  elevacion,
} as const;
