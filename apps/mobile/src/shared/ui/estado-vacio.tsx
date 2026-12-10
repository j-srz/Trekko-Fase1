import { StyleSheet, Text, View } from 'react-native';

import { cadenas } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';

import { Icono } from './icono';

type Props = {
  /** Si no se indica, se usa la cadena común de vacío. */
  titulo?: string;
  mensaje?: string;
  testID?: string;
};

export function EstadoVacio({ titulo, mensaje, testID }: Props) {
  const tituloFinal = titulo ?? cadenas.comun.vacio;
  const mensajeFinal = mensaje ?? cadenas.comun.vacioDetalle;

  return (
    <View
      accessible
      accessibilityHint={mensajeFinal}
      accessibilityLabel={tituloFinal}
      accessibilityRole="summary"
      style={estilos.contenedor}
      testID={testID}
    >
      {/* Círculo suave con el ícono (mismo lenguaje que SinFoto, DESIGN §6.7). */}
      <View style={estilos.icono}>
        <Icono color={colores.azulProfundo} name="compass-outline" size={36} />
      </View>
      <Text allowFontScaling style={estilos.titulo}>
        {tituloFinal}
      </Text>
      <Text allowFontScaling style={estilos.mensaje}>
        {mensajeFinal}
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
  icono: {
    width: 80,
    height: 80,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.verdeSuave,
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
