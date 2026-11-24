import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { cadenas } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';

type Props = {
  /** Si no se indica, se usa la cadena común de vacío. */
  titulo?: string;
  mensaje?: string;
  testID?: string;
};

export function EstadoVacio({ titulo, mensaje, testID }: Props) {
  return (
    <View style={estilos.contenedor} testID={testID}>
      <Ionicons name="compass-outline" size={40} color={colores.textoSecundario} />
      <Text allowFontScaling style={estilos.titulo}>
        {titulo ?? cadenas.comun.vacio}
      </Text>
      <Text allowFontScaling style={estilos.mensaje}>
        {mensaje ?? cadenas.comun.vacioDetalle}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacio.sm,
    paddingVertical: espacio.xl,
  },
  titulo: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
    textAlign: 'center',
  },
  mensaje: {
    ...tipografia.cuerpo,
    color: colores.textoSecundario,
    textAlign: 'center',
  },
});
