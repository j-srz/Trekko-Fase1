import { colores } from '@/core/theme/tokens';

import { canalesRgb, cumpleAA, luminanciaRelativa, razonDeContraste } from '../contraste';

describe('contraste', () => {
  it('normaliza colores y calcula la luminancia relativa', () => {
    expect(canalesRgb('#F8F9FA')).toEqual([248, 249, 250]);
    expect(canalesRgb('#fff')).toEqual([255, 255, 255]);
    expect(luminanciaRelativa('#FFFFFF')).toBeCloseTo(1, 5);
    expect(luminanciaRelativa('#000000')).toBeCloseTo(0, 5);
  });

  it('rechaza hexadecimales inválidos', () => {
    expect(() => canalesRgb('#12')).toThrow(/inválido/);
    expect(() => canalesRgb('azul')).toThrow(/inválido/);
  });

  it('la razón es simétrica y está entre 1 y 21', () => {
    expect(razonDeContraste('#FFFFFF', '#000000')).toBeCloseTo(21, 1);
    expect(razonDeContraste('#000000', '#FFFFFF')).toBeCloseTo(
      razonDeContraste('#FFFFFF', '#000000'),
      5,
    );
    expect(razonDeContraste('#F8F9FA', '#F8F9FA')).toBeCloseTo(1, 5);
  });

  /**
   * Matriz de TODAS las combinaciones texto/fondo que usa el tema.
   * Si se agrega una combinación nueva, debe añadirse aquí (criterio de FRONT-01).
   */
  it.each([
    ['textoPrimario sobre blancoHueso', colores.textoPrimario, colores.blancoHueso],
    ['textoPrimario sobre superficie', colores.textoPrimario, colores.superficie],
    ['textoSecundario sobre blancoHueso', colores.textoSecundario, colores.blancoHueso],
    ['textoSecundario sobre superficie', colores.textoSecundario, colores.superficie],
    ['textoInverso (botón primario)', colores.textoInverso, colores.verdeAventuraTexto],
    ['azulProfundo (botón secundario)', colores.azulProfundo, colores.superficie],
    ['verdeAventuraTexto (botón de texto)', colores.verdeAventuraTexto, colores.blancoHueso],
    ['azulProfundo sobre terracota', colores.azulProfundo, colores.terracota],
    ['terracotaTexto sobre blancoHueso', colores.terracotaTexto, colores.blancoHueso],
    ['textoInverso sobre azulProfundo (chip activo)', colores.textoInverso, colores.azulProfundo],
    ['errorTexto sobre errorFondo', colores.errorTexto, colores.errorFondo],
    ['avisoTexto sobre avisoFondo', colores.avisoTexto, colores.avisoFondo],
    ['textoInverso sobre terracotaTexto (pin de artesanía)', colores.textoInverso, colores.terracotaTexto],
    ['verdeAventuraTexto sobre errorFondo (reintentar)', colores.verdeAventuraTexto, colores.errorFondo],
    ['verdeAventuraTexto sobre avisoFondo (reintentar)', colores.verdeAventuraTexto, colores.avisoFondo],
    ['terracotaTexto sobre avisoFondo (destacado)', colores.terracotaTexto, colores.avisoFondo],
    ['textoPrimario sobre fondo (lienzo cálido, DESIGN §2.3)', colores.textoPrimario, colores.fondo],
    ['textoSecundario sobre fondo', colores.textoSecundario, colores.fondo],
    ['verdeAventuraTexto sobre fondo (precios y enlaces)', colores.verdeAventuraTexto, colores.fondo],
    ['terracotaTexto sobre fondo', colores.terracotaTexto, colores.fondo],
    ['verdeAventuraTexto sobre verdeSuave (insignias suaves)', colores.verdeAventuraTexto, colores.verdeSuave],
    ['textoPrimario sobre verdeSuave (SinFoto y EstadoVacio)', colores.textoPrimario, colores.verdeSuave],
    ['textoPrimario sobre superficieSuave (campos de formulario)', colores.textoPrimario, colores.superficieSuave],
    ['textoSecundario sobre superficieSuave (marcadores)', colores.textoSecundario, colores.superficieSuave],
  ])('cumple AA: %s', (_descripcion, texto, fondo) => {
    expect(cumpleAA(texto, fondo)).toBe(true);
  });

  it('los iconos de estado cumplen 3:1 (elementos no textuales)', () => {
    expect(cumpleAA(colores.textoSecundario, colores.superficie, { textoGrande: true })).toBe(true);
    expect(cumpleAA(colores.verdeAventuraTexto, colores.superficie, { textoGrande: true })).toBe(
      true,
    );
  });

  it('documenta por qué existen las variantes accesibles', () => {
    // Marca sin variante: NO usable para texto normal.
    expect(cumpleAA(colores.terracota, colores.superficie)).toBe(false);
    expect(cumpleAA(colores.textoInverso, colores.terracota)).toBe(false);
    expect(cumpleAA(colores.verdeAventura, colores.superficie)).toBe(false);
    // …pero sí para texto grande o gráficos (≥ 3:1).
    expect(cumpleAA(colores.verdeAventura, colores.superficie, { textoGrande: true })).toBe(true);
    // Las variantes sí cumplen AA como texto normal.
    expect(cumpleAA(colores.verdeAventuraTexto, colores.superficie)).toBe(true);
    expect(cumpleAA(colores.terracotaTexto, colores.superficie)).toBe(true);
  });
});
