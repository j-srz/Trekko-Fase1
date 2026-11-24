import { StyleSheet, Text, TextInput, View } from 'react-native';

import { cadenas } from '@/core/i18n/es';
import { colores, espacio, radio, tactil, tipografia } from '@/core/theme/tokens';

type Props = {
  etiqueta: string;
  valor: string;
  onChangeText: (texto: string) => void;
  marcador?: string;
  ayuda?: string;
  /** El error se comunica con texto, nunca solo con color. */
  error?: string;
  seguro?: boolean;
  testID?: string;
};

export function Campo({
  etiqueta,
  valor,
  onChangeText,
  marcador,
  ayuda,
  error,
  seguro = false,
  testID,
}: Props) {
  const pista = error !== undefined ? error : ayuda;

  return (
    <View style={estilos.contenedor}>
      <Text allowFontScaling style={estilos.etiqueta}>
        {etiqueta}
      </Text>
      <TextInput
        accessibilityLabel={etiqueta}
        accessibilityHint={pista}
        allowFontScaling
        autoCapitalize="none"
        autoCorrect={false}
        onChangeText={onChangeText}
        placeholder={marcador}
        placeholderTextColor={colores.textoSecundario}
        secureTextEntry={seguro}
        style={[estilos.campo, error !== undefined ? estilos.campoConError : null]}
        testID={testID}
        value={valor}
      />
      {error !== undefined ? (
        <Text
          accessibilityLiveRegion="polite"
          allowFontScaling
          style={estilos.error}
          testID={testID === undefined ? undefined : `${testID}-error`}
        >
          {`${cadenas.comun.errorDeCampo}: ${error}`}
        </Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.xs,
  },
  etiqueta: {
    ...tipografia.secundario,
    fontWeight: '600',
    color: colores.textoPrimario,
  },
  campo: {
    minHeight: tactil.minimo,
    borderRadius: radio.boton,
    borderWidth: 1.5,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    paddingHorizontal: espacio.md,
    paddingVertical: espacio.sm,
    color: colores.textoPrimario,
    ...tipografia.cuerpo,
  },
  campoConError: {
    borderColor: colores.errorTexto,
  },
  error: {
    ...tipografia.secundario,
    color: colores.errorTexto,
  },
});
