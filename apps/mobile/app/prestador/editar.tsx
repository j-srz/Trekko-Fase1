import { StyleSheet, Text } from 'react-native';

import { useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { colores, tipografia } from '@/core/theme/tokens';
import { FormularioPrestador } from '@/features/prestador/components/FormularioPrestador';
import { usePrestador } from '@/features/prestador/hooks/usePrestador';
import { RUTAS_PRESTADOR, TESTID, type DatosPrestadorForm } from '@/features/prestador/types';
import { Cabecera, Cargando, Pantalla } from '@/shared/ui';

/** Edición del perfil de prestador (PATCH /prestadores/mio). */
export default function PantallaEditarPrestador() {
  const router = useRouter();
  const {
    prestador,
    cargando,
    actualizar,
    guardando,
    errorGuardar,
    errores,
  } = usePrestador();

  const guardar = async (datos: DatosPrestadorForm) => {
    const actualizado = await actualizar(datos);
    if (actualizado) {
      router.replace(RUTAS_PRESTADOR.panel);
    }
  };

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={() => router.back()} titulo={t('prestador.editar.titulo')} />
      <Text allowFontScaling style={estilos.ayuda}>
        {t('prestador.editar.subtitulo')}
      </Text>
      {cargando ? <Cargando mensaje={t('prestador.cargando')} /> : null}
      {!cargando && prestador !== null ? (
        <FormularioPrestador
          error={errorGuardar}
          errores={errores}
          etiquetaGuardando={t('prestador.editar.guardando')}
          etiquetaGuardar={t('prestador.editar.guardar')}
          guardando={guardando}
          inicial={{
            tipo: prestador.tipo,
            nombre: prestador.nombre,
            descripcion: prestador.descripcion ?? '',
            telefono: prestador.telefono ?? '',
            whatsapp: prestador.whatsapp ?? '',
            correoContacto: prestador.correoContacto ?? '',
            sitioWeb: prestador.sitioWeb ?? '',
            instagram: prestador.instagram ?? '',
            idiomas: prestador.idiomas.join(', '),
          }}
          onGuardar={(datos) => void guardar(datos)}
          testIDGuardar={TESTID.editarGuardar}
          testIDNombre={TESTID.editarNombre}
        />
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  ayuda: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
});
