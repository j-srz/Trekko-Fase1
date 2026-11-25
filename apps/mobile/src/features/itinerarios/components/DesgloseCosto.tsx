import { StyleSheet, Text, View } from 'react-native';

import type { DesgloseCostos } from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';

import { formatearMxn } from '../formato';
import { ROLES } from '../types';

type Props = {
  desglose: DesgloseCostos;
  total: number;
};

type Fila = { clave: keyof DesgloseCostos; etiqueta: string };

/** Desglose de costos por rubro y total (FRONT-06 tarea 3). */
export function DesgloseCosto({ desglose, total }: Props) {
  const filas: Fila[] = [
    { clave: 'accesos', etiqueta: t('itinerarios.desglose.accesos') },
    { clave: 'comida', etiqueta: t('itinerarios.desglose.comida') },
    { clave: 'compras', etiqueta: t('itinerarios.desglose.compras') },
    { clave: 'hospedaje', etiqueta: t('itinerarios.desglose.hospedaje') },
    { clave: 'traslados', etiqueta: t('itinerarios.desglose.traslados') },
  ];

  return (
    <View style={estilos.contenedor}>
      <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
        {t('itinerarios.resultado.desglose')}
      </Text>
      {filas.map((fila) => (
        <View key={fila.clave} style={estilos.fila}>
          <Text allowFontScaling style={estilos.etiqueta}>
            {fila.etiqueta}
          </Text>
          <Text allowFontScaling style={estilos.valor}>
            {formatearMxn(desglose[fila.clave])}
          </Text>
        </View>
      ))}
      <View style={[estilos.fila, estilos.total]}>
        <Text allowFontScaling style={estilos.totalEtiqueta}>
          {t('itinerarios.desglose.total')}
        </Text>
        <Text allowFontScaling style={estilos.totalValor}>
          {formatearMxn(total)}
        </Text>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.xs,
  },
  titulo: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  fila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: espacio.md,
  },
  etiqueta: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  valor: {
    ...tipografia.secundario,
    color: colores.textoPrimario,
  },
  total: {
    borderTopWidth: 1,
    borderTopColor: colores.borde,
    paddingTop: espacio.xs,
  },
  totalEtiqueta: {
    ...tipografia.cuerpo,
    fontWeight: '700',
    color: colores.textoPrimario,
  },
  totalValor: {
    ...tipografia.cuerpo,
    fontWeight: '700',
    color: colores.textoPrimario,
  },
});
