import { Platform, type TextStyle } from 'react-native';

/**
 * Tokens de marca (FRONT-01 tarea 3). Los cuatro colores de marca se conservan
 * EXACTOS; las variantes `*Texto` existen para cumplir contraste AA (4.5:1)
 * sobre fondos claros (decisión F0101-02).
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
  superficie: '#FFFFFF',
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
  boton: 12,
  chip: 999,
} as const;

export const tipografia = {
  titulo: { fontSize: 24, lineHeight: 32, fontWeight: '700' },
  subtitulo: { fontSize: 18, lineHeight: 26, fontWeight: '600' },
  cuerpo: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  secundario: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  pie: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
} as const satisfies Record<string, TextStyle>;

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
} as const;
