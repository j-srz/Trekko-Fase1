import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, espacio, radio, tactil, tipografia } from '@/core/theme/tokens';

import { Icono } from './icono';

type Props = {
  titulo: string;
  /** Micro-etiqueta sobre el título (versalitas, DESIGN.md §3). */
  eyebrow?: string;
  onVolver: () => void;
  testID?: string;
};

/**
 * Cabecera de pantallas de flujo (UI-01): botón "volver" circular y título.
 * El título es el encabezado accesible de la pantalla.
 */
export function Cabecera({ titulo, eyebrow, onVolver, testID }: Props) {
  return (
    <View style={estilos.fila} testID={testID}>
      <Pressable
        accessibilityLabel={t('comun.volver')}
        accessibilityRole="button"
        onPress={onVolver}
        style={({ pressed }) => [estilos.volver, pressed ? estilos.presionado : null]}
      >
        <Icono color={colores.textoPrimario} name="arrow-back-outline" size={20} />
      </Pressable>
      <View style={estilos.texto}>
        {eyebrow !== undefined ? (
          <Text allowFontScaling style={estilos.eyebrow}>
            {eyebrow}
          </Text>
        ) : null}
        <Text accessibilityRole="header" allowFontScaling style={estilos.titulo}>
          {titulo}
        </Text>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.md,
  },
  volver: {
    width: tactil.minimo,
    height: tactil.minimo,
    borderRadius: radio.chip,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.superficieSuave,
  },
  presionado: {
    opacity: 0.85,
  },
  texto: {
    flex: 1,
    gap: espacio.xs,
  },
  eyebrow: {
    ...tipografia.etiqueta,
    color: colores.verdeAventuraTexto,
  },
  titulo: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
});
