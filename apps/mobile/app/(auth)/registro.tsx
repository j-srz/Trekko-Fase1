import { Link, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, espacio, tactil, tipografia } from '@/core/theme/tokens';
import { FormularioRegistro } from '@/features/auth/components/FormularioRegistro';
import { RUTAS } from '@/features/auth/types';
import { Pantalla } from '@/shared/ui';

/** Pantalla de registro (FRONT-03, E-01). */
export default function PantallaRegistro() {
  const router = useRouter();

  return (
    <Pantalla conScroll titulo={t('auth.registro.titulo')}>
      <Text allowFontScaling style={estilos.subtitulo}>
        {t('auth.registro.subtitulo')}
      </Text>
      <FormularioRegistro alEntrar={() => router.replace(RUTAS.inicio)} />
      <View style={estilos.pie}>
        <Text allowFontScaling style={estilos.textoPie}>
          {t('auth.registro.yaTengoCuenta')}
        </Text>
        <Link href={RUTAS.login} style={estilos.enlace}>
          {t('auth.registro.entrar')}
        </Link>
      </View>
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
