import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { t, VERSION_AVISO_PRIVACIDAD } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { ACCESIBILIDAD, RUTAS, VARIANTE } from '@/features/auth/types';
import { Pantalla, Boton } from '@/shared/ui';

/**
 * Aviso de privacidad (FRONT-03 tarea 7). El texto es un borrador editable
 * por el equipo legal; declara el uso de ubicación solo durante la sesión y la
 * anonimización de datos compartidos con terceros.
 */
export default function PantallaAvisoPrivacidad() {
  const router = useRouter();
  const version = `${t('auth.aviso.versionEtiqueta')}: ${VERSION_AVISO_PRIVACIDAD}`;

  const volver = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(RUTAS.login);
  };

  return (
    <Pantalla conScroll titulo={t('auth.aviso.titulo')}>
      <Text allowFontScaling style={estilos.version}>
        {version}
      </Text>
      <Text allowFontScaling style={estilos.parrafo}>
        {t('auth.aviso.intro')}
      </Text>
      <View style={estilos.seccion}>
        <Text accessibilityRole={ACCESIBILIDAD.encabezado} allowFontScaling style={estilos.subtitulo}>
          {t('auth.aviso.ubicacionTitulo')}
        </Text>
        <Text allowFontScaling style={estilos.parrafo}>
          {t('auth.aviso.ubicacion')}
        </Text>
      </View>
      <View style={estilos.seccion}>
        <Text accessibilityRole={ACCESIBILIDAD.encabezado} allowFontScaling style={estilos.subtitulo}>
          {t('auth.aviso.anonimizacionTitulo')}
        </Text>
        <Text allowFontScaling style={estilos.parrafo}>
          {t('auth.aviso.anonimizacion')}
        </Text>
      </View>
      <View style={estilos.seccion}>
        <Text accessibilityRole={ACCESIBILIDAD.encabezado} allowFontScaling style={estilos.subtitulo}>
          {t('auth.aviso.datosTitulo')}
        </Text>
        <Text allowFontScaling style={estilos.parrafo}>
          {t('auth.aviso.datos')}
        </Text>
      </View>
      <Text allowFontScaling style={estilos.aceptacion}>
        {t('auth.aviso.aceptacion')}
      </Text>
      <Boton etiqueta={t('auth.comun.volver')} onPress={volver} variante={VARIANTE.secundario} />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  version: {
    ...tipografia.pie,
    color: colores.textoSecundario,
  },
  seccion: {
    gap: espacio.xs,
  },
  subtitulo: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  parrafo: {
    ...tipografia.cuerpo,
    color: colores.textoPrimario,
  },
  aceptacion: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
});
