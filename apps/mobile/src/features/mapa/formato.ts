/**
 * Formato de textos del mapa (FRONT-05). Todo lo visible sale de
 * `core/i18n/es.ts`; aquí solo se combinan valores y etiquetas.
 */
import { t, type ClaveCadena } from '@/core/i18n/es';
import { etiquetaEstado } from '@/features/catalogo/formato';
import type { EstadoHorario } from '@/features/catalogo/services/horario';

import type { PoiMapa } from './types';

const CLAVES_CATEGORIA: Record<string, ClaveCadena> = {
  restaurante: 'mapa.categorias.restaurante',
  hospedaje: 'mapa.categorias.hospedaje',
  artesania: 'mapa.categorias.artesania',
  atractivo: 'mapa.categorias.atractivo',
  aventura: 'mapa.categorias.aventura',
  guia: 'mapa.categorias.guia',
};

/** Etiqueta corta de categoría para el pin; si el slug es nuevo, usa el nombre. */
export function etiquetaCategoriaMapa(slug: string, nombre: string): string {
  const clave = CLAVES_CATEGORIA[slug];
  return clave === undefined ? nombre : t(clave);
}

/**
 * Distancia legible: `A 850 m` / `A 1.2 km`. Devuelve `null` cuando no hay
 * ubicación real del usuario (nunca se muestra una distancia desde el centroide).
 */
export function textoDistancia(metros: number | null): string | null {
  if (metros === null || !Number.isFinite(metros) || metros < 0) {
    return null;
  }

  if (metros < 1000) {
    return `${t('mapa.distanciaA')} ${Math.round(metros)} ${t('mapa.metros')}`;
  }

  const km = metros / 1000;
  const valor = km < 10 ? km.toFixed(1) : String(Math.round(km));
  return `${t('mapa.distanciaA')} ${valor} ${t('mapa.kilometros')}`;
}

/** Etiqueta accesible del pin: nombre, categoría, destacado y estado. */
export function etiquetaAccesiblePin(poi: PoiMapa, estado: EstadoHorario): string {
  const partes = [poi.nombre, poi.categoria.nombre];
  if (poi.destacado) {
    partes.push(t('catalogo.destacado'));
  }
  partes.push(etiquetaEstado(estado));

  const distancia = textoDistancia(poi.distanciaM);
  if (distancia !== null) {
    partes.push(distancia);
  }

  return partes.join(', ');
}

/** Etiqueta del pin de grupo ("3 lugares en esta zona"). */
export function etiquetaGrupo(cantidad: number): string {
  if (cantidad === 1) {
    return t('mapa.unLugar');
  }
  return `${cantidad} ${t('mapa.lugares')}`;
}

/** Texto del chip de radio ("5 km"). */
export function textoRadio(metros: number): string {
  return `${metros / 1000} ${t('mapa.km')}`;
}
