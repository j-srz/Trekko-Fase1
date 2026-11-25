import { Link, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, espacio, tactil, tipografia } from '@/core/theme/tokens';
import { FormularioRegistro } from '@/features/auth/components/FormularioRegistro';
import { ICONOS, RUTAS } from '@/features/auth/types';
import { Icono, Pantalla } from '@/shared/ui';

/** Pantalla de registro (FRONT-03, E-01). */
export default function PantallaRegistro() {
  const router = useRouter();

  return (
    <Pantalla conScroll titulo={t('auth.registro.titulo')}>
      {/* Marca sobre el lienzo cálido (DESIGN.md §7, fila Login/Registro). */}
      <View style={estilos.marca}>
        <View style={estilos.marcaIcono}>
          <Icono color={colores.azulProfundo} name={ICONOS.brujula} size={28} />
        </View>
        <Text allowFontScaling style={estilos.marcaNombre}>
          {t('app.nombre')}
        </Text>
      </View>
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
  marca: {
    alignItems: 'center',
    gap: espacio.sm,
    paddingVertical: espacio.md,
  },
  marcaIcono: {
    width: 56,
    height: 56,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.verdeSuave,
  },
  marcaNombre: {
    ...tipografia.titulo,
    fontWeight: '800',
    color: colores.azulProfundo,
  },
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
