import { Link, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, espacio, tactil, tipografia } from '@/core/theme/tokens';
import { FormularioLogin } from '@/features/auth/components/FormularioLogin';
import { RUTAS } from '@/features/auth/types';
import { Pantalla } from '@/shared/ui';

/** Pantalla de login (FRONT-03, E-02). */
export default function PantallaLogin() {
  const router = useRouter();

  return (
    <Pantalla conScroll titulo={t('auth.login.titulo')}>
      <Text allowFontScaling style={estilos.subtitulo}>
        {t('auth.login.subtitulo')}
      </Text>
      <FormularioLogin alEntrar={() => router.replace(RUTAS.inicio)} />
      <View style={estilos.pie}>
        <Text allowFontScaling style={estilos.textoPie}>
          {t('auth.login.sinCuenta')}
        </Text>
        <Link href={RUTAS.registro} style={estilos.enlace}>
          {t('auth.login.crearCuenta')}
        </Link>
      </View>
      <Link href={RUTAS.avisoPrivacidad} style={estilos.enlace}>
        {t('auth.login.avisoEnlace')}
      </Link>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  subtitulo: {
    ...tipografia.cuerpo,
    color: colores.textoSecundario,
  },
  pie: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: espacio.xs,
    marginTop: espacio.sm,
  },
  textoPie: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  enlace: {
    ...tipografia.cuerpo,
    color: colores.verdeAventuraTexto,
    fontWeight: '600',
    minHeight: tactil.minimo,
    textAlignVertical: 'center',
  },
});
