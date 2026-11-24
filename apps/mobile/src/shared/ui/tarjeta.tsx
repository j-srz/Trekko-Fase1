import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { colores, espacio, radio } from '@/core/theme/tokens';

type Props = PropsWithChildren<{
  /** Si se indica, toda la tarjeta se anuncia como un solo elemento. */
  accessibilityLabel?: string;
  testID?: string;
}>;

export function Tarjeta({ children, accessibilityLabel, testID }: Props) {
  return (
    <View
      accessible={accessibilityLabel !== undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityLabel === undefined ? undefined : 'summary'}
      testID={testID}
      style={estilos.tarjeta}
    >
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    backgroundColor: colores.superficie,
    borderRadius: radio.tarjeta,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: espacio.md,
    gap: espacio.sm,
  },
});
