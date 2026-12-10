import { Pressable, StyleSheet } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, espacio, tactil } from '@/core/theme/tokens';
import { Icono } from '@/shared/ui';

import { ICONOS, ROLES } from '../types';

type Props = {
  activo: boolean;
  deshabilitado?: boolean;
  cargando?: boolean;
  onPress: () => void;
  testID: string;
};

/**
 * Corazón de favoritos (E-52). El estado se comunica con relleno del icono y
 * `accessibilityState.selected`; nunca solo con color.
 */
export function BotonFavorito({
  activo,
  deshabilitado = false,
  cargando = false,
  onPress,
  testID,
}: Props) {
  const bloqueado = deshabilitado || cargando;
  return (
    <Pressable
      accessibilityLabel={activo ? t('ficha.favQuitar') : t('ficha.favAgregar')}
      accessibilityRole={ROLES.boton}
      accessibilityState={{ disabled: bloqueado, busy: cargando, selected: activo }}
      disabled={bloqueado}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.boton,
        activo ? estilos.activo : null,
        pressed && !bloqueado ? estilos.presionado : null,
        bloqueado ? estilos.bloqueado : null,
      ]}
      testID={testID}
    >
      <Icono
        color={activo ? colores.errorTexto : colores.azulProfundo}
        name={activo ? ICONOS.favoritoActivo : ICONOS.favorito}
        size={24}
      />
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: {
    width: tactil.minimo,
    height: tactil.minimo,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    padding: espacio.xs,
  },
  activo: {
    borderColor: colores.errorTexto,
  },
  presionado: {
    opacity: 0.8,
  },
  bloqueado: {
    opacity: 0.5,
  },
});
