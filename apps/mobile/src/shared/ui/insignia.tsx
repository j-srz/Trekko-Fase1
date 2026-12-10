import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colores, espacio, radio, tipografia } from '@/core/theme/tokens';

import { Icono } from './icono';

export type TonoInsignia = 'verde' | 'neutro' | 'oscuro' | 'aviso';

type Props = {
  etiqueta: string;
  icono?: ComponentProps<typeof Icono>['name'];
  tono?: TonoInsignia;
  testID?: string;
};

const FONDO: Record<TonoInsignia, string> = {
  verde: colores.verdeSuave,
  neutro: colores.superficieSuave,
  oscuro: colores.azulProfundo,
  aviso: colores.avisoFondo,
};

const TEXTO: Record<TonoInsignia, string> = {
  verde: colores.verdeAventuraTexto,
  neutro: colores.textoPrimario,
  oscuro: colores.textoInverso,
  aviso: colores.terracotaTexto,
};

/**
 * Píldora informativa no interactiva (DESIGN.md §6.8): categorías, conteos y
 * estados. Nunca es un botón; si hay que tocarla, usa `Chip`.
 */
export function Insignia({ etiqueta, icono, tono = 'neutro', testID }: Props) {
  return (
    <View style={[estilos.base, { backgroundColor: FONDO[tono] }]} testID={testID}>
      {icono !== undefined ? <Icono color={TEXTO[tono]} name={icono} size={14} /> : null}
      <Text allowFontScaling style={[estilos.texto, { color: TEXTO[tono] }]}>
        {etiqueta}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  base: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
    paddingHorizontal: espacio.sm,
    paddingVertical: espacio.xs,
    borderRadius: radio.chip,
  },
  texto: {
    ...tipografia.pie,
    fontWeight: '700',
  },
});
