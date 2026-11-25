import { Pressable, StyleSheet, Text } from 'react-native';

import { colores, espacio, radio, tactil, tipografia } from '@/core/theme/tokens';

import { Icono } from './icono';

type Props = {
  etiqueta: string;
  seleccionado?: boolean;
  deshabilitado?: boolean;
  onPress?: () => void;
  testID?: string;
};

export function Chip({
  etiqueta,
  seleccionado = false,
  deshabilitado = false,
  onPress,
  testID,
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ selected: seleccionado, disabled: deshabilitado }}
      disabled={deshabilitado || onPress === undefined}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        estilos.chip,
        seleccionado ? estilos.seleccionado : null,
        pressed ? estilos.presionado : null,
        deshabilitado ? estilos.deshabilitado : null,
      ]}
    >
      {seleccionado ? (
        // El estado seleccionado también se comunica con un icono.
        <Icono color={colores.textoInverso} name="checkmark" size={16} />
      ) : null}
      <Text
        allowFontScaling
        style={[estilos.texto, seleccionado ? estilos.textoSeleccionado : null]}
      >
        {etiqueta}
      </Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  chip: {
    minHeight: tactil.minimo,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacio.xs,
    paddingHorizontal: espacio.md,
    paddingVertical: espacio.xs,
    borderRadius: radio.chip,
    borderWidth: 1.5,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  seleccionado: {
    backgroundColor: colores.azulProfundo,
    borderColor: colores.azulProfundo,
  },
  presionado: {
    opacity: 0.85,
  },
  deshabilitado: {
    opacity: 0.5,
  },
  texto: {
    ...tipografia.secundario,
    color: colores.textoPrimario,
    flexShrink: 1,
    textAlign: 'center',
  },
  textoSeleccionado: {
    color: colores.textoInverso,
  },
});
