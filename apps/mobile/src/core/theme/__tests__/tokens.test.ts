import { Platform } from 'react-native';

import { colores, espacio, radio, tactil, tema, tipografia } from '../tokens';

describe('tokens del tema', () => {
  it('conserva los colores de marca exactos de la spec', () => {
    expect(colores.azulProfundo).toBe('#0A3641');
    expect(colores.verdeAventura).toBe('#00A86B');
    expect(colores.terracota).toBe('#F4A261');
    expect(colores.blancoHueso).toBe('#F8F9FA');
  });

  it('define las variantes accesibles aprobadas', () => {
    expect(colores.verdeAventuraTexto).toBe('#00754A');
    expect(colores.terracotaTexto).toBe('#9A4F0F');
    expect(colores.textoSecundario).toBe('#4A5A5F');
    expect(colores.borde).toBe('#D5DBDE');
  });

  it('fija espaciado y radios de la spec', () => {
    expect(espacio.margenLateral).toBe(24);
    expect(radio.tarjeta).toBe(16);
    expect(radio.boton).toBe(12);
  });

  it('usa el área táctil mínima según la plataforma', () => {
    expect(tactil.minimo).toBe(Platform.OS === 'android' ? 48 : 44);
  });

  it('define la escala tipográfica', () => {
    expect(tipografia.titulo.fontSize).toBe(24);
    expect(tipografia.cuerpo.fontSize).toBe(16);
    expect(tipografia.pie.fontSize).toBe(12);
  });

  it('expone el tema agregado', () => {
    expect(tema.colores).toBe(colores);
    expect(tema.espacio).toBe(espacio);
  });
});
