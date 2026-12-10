import { StyleSheet, View } from 'react-native';

import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { espacio } from '@/core/theme/tokens';
import { useActualizarPerfil } from '@/features/auth/hooks/useActualizarPerfil';
import { useSesion } from '@/features/auth/hooks/useSesion';
import { AUTOCOMPLETAR, TESTID, TIPO_BANNER } from '@/features/auth/types';
import { Banner, Boton, Cabecera, Campo, Pantalla } from '@/shared/ui';

/**
 * Edición del nombre visible (E-06, `PATCH /perfil`). El correo y los roles no
 * son editables desde la app en Fase 1.
 */
export default function PantallaEditarPerfil() {
  const router = useRouter();
  const { usuario } = useSesion();
  const perfil = useActualizarPerfil({ nombreInicial: usuario?.nombre ?? '' });

  const guardar = async () => {
    const actualizado = await perfil.guardar();
    if (actualizado) {
      // La pestaña Cuenta muestra el aviso de confirmación.
      router.replace('/perfil?actualizado=1');
    }
  };

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={() => router.back()} titulo={t('perfil.editarTitulo')} />

      {perfil.error !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={perfil.error}
          onReintentar={() => void guardar()}
          tipo={TIPO_BANNER.error}
          titulo={t('comun.error')}
        />
      ) : null}

      <View style={estilos.formulario}>
        <Campo
          autoCompletar={AUTOCOMPLETAR.nombre}
          ayuda={t('perfil.nombreAyuda')}
          error={perfil.errorNombre}
          etiqueta={t('perfil.nombre')}
          onChangeText={perfil.cambiarNombre}
          testID={TESTID.perfilNombre}
          valor={perfil.nombre}
        />
        <Boton
          cargando={perfil.guardando}
          etiqueta={
            perfil.guardando ? t('perfil.guardando') : t('perfil.guardar')
          }
          onPress={() => void guardar()}
          testID={TESTID.perfilGuardar}
        />
      </View>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  formulario: {
    gap: espacio.md,
  },
});
