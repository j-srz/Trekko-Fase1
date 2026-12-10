import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colores, elevacion, espacio, radio, tactil, tipografia } from '@/core/theme/tokens';
import { Icono } from '@/shared/ui';

import { ICONOS, ROLES } from '../types';

type Props = {
  etiqueta: string;
  detalle?: string;
  icono: ComponentProps<typeof Icono>['name'];
  onPress: () => void;
  testID?: string;
};

/** Fila de acceso del panel: icono, etiqueta, detalle y chevron. */
export function FilaEnlace({ etiqueta, detalle, icono, onPress, testID }: Props) {
  const etiquetaAccesible =
    detalle === undefined ? etiqueta : `${etiqueta}. ${detalle}`;

  return (
    <Pressable
      accessibilityHint={detalle}
      accessibilityLabel={etiquetaAccesible}
      accessibilityRole={ROLES.boton}
      onPress={onPress}
      style={({ pressed }) => [estilos.fila, pressed ? estilos.presionado : null]}
      testID={testID}
    >
      <Icono color={colores.azulProfundo} name={icono} size={22} />
      <View style={estilos.texto}>
        <Text allowFontScaling style={estilos.etiqueta}>
          {etiqueta}
        </Text>
        {detalle !== undefined ? (
          <Text allowFontScaling style={estilos.detalle}>
            {detalle}
          </Text>
        ) : null}
      </View>
      <Icono color={colores.textoSecundario} name={ICONOS.siguiente} size={20} />
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  fila: {
    minHeight: tactil.minimo,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.md,
    paddingHorizontal: espacio.md,
    paddingVertical: espacio.sm,
    borderRadius: radio.boton,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    ...elevacion.tarjeta,
  },
  texto: {
    flex: 1,
    gap: espacio.xs,
  },
  etiqueta: {
    ...tipografia.cuerpo,
    fontWeight: '600',
    color: colores.textoPrimario,
  },
  detalle: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  presionado: {
    opacity: 0.85,
  },
});
