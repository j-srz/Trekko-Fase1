import { StyleSheet, Text, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { ROLES } from '@/features/catalogo/types';

/**
 * Sección "Trekko Originals". La spec la muestra desde el hito H3; hasta
 * entonces permanece oculta (FRONT-04 tarea 2). FRONT-06 la poblará con rutas.
 */
export const ORIGINALS_DISPONIBLE = false;

type Props = {
  visible?: boolean;
};

export function RutasDestacadas({ visible = ORIGINALS_DISPONIBLE }: Props) {
  if (!visible) {
    return null;
  }

  return (
    <View style={estilos.contenedor}>
      <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
        {t('inicio.originalsTitulo')}
      </Text>
      <Text allowFontScaling style={estilos.detalle}>
        {t('inicio.originalsDetalle')}
      </Text>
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
  detalle: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
});
