import { StyleSheet, Text, View } from 'react-native';

import type { ResenaFicha } from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Icono, Insignia } from '@/shared/ui';

import { textoCalificacion } from '../formato';
import { ICONOS, TESTID, TONO, testIdResena } from '../types';

type Props = {
  resenas: ResenaFicha[];
  cargando: boolean;
  error: string | null;
  sinRed: boolean;
};

/**
 * Reseñas públicas (E-31). Las de `origen === 'semilla'` se etiquetan como
 * «Ejemplo»; nunca se generan reseñas en el cliente.
 */
export function ListaResenas({ resenas, cargando, error, sinRed }: Props) {
  if (cargando) {
    return (
      <Text allowFontScaling style={estilos.aviso}>
        {t('ficha.cargandoResenas')}
      </Text>
    );
  }

  if (error !== null) {
    return (
      <Text allowFontScaling style={estilos.error}>
        {error}
      </Text>
    );
  }

  if (sinRed) {
    return (
      <Text allowFontScaling style={estilos.aviso}>
        {t('ficha.sinConexionSeccion')}
      </Text>
    );
  }

  if (resenas.length === 0) {
    return (
      <Text allowFontScaling style={estilos.aviso}>
        {t('ficha.sinResenas')}
      </Text>
    );
  }

  return (
    <View style={estilos.lista} testID={TESTID.resenas}>
      {resenas.map((resena) => (
        <View key={resena.id} style={estilos.tarjeta} testID={testIdResena(resena.id)}>
          <View style={estilos.cabecera}>
            <Text allowFontScaling style={estilos.autor}>
              {resena.autor.nombre}
            </Text>
            <View style={estilos.calificacion}>
              <Icono color={colores.terracotaTexto} name={ICONOS.estrella} size={15} />
              <Text allowFontScaling style={estilos.calificacionTexto}>
                {textoCalificacion(resena.calificacion)}
              </Text>
            </View>
          </View>
          {resena.origen === 'semilla' ? (
            <View style={estilos.ejemplo}>
              <Insignia
                etiqueta={t('ficha.ejemplo')}
                icono={ICONOS.ejemplo}
                testID={TESTID.resenaEjemplo}
                tono={TONO.aviso}
              />
              <Text allowFontScaling style={estilos.ayuda}>
                {t('ficha.semillaAyuda')}
              </Text>
            </View>
          ) : null}
          {resena.texto !== null && resena.texto.trim().length > 0 ? (
            <Text allowFontScaling style={estilos.texto}>
              {resena.texto}
            </Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  lista: {
    gap: espacio.sm,
  },
  tarjeta: {
    gap: espacio.xs,
    paddingVertical: espacio.sm,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacio.sm,
  },
  autor: {
    ...tipografia.secundario,
    fontWeight: '700',
    color: colores.textoPrimario,
    flexShrink: 1,
  },
  calificacion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
  },
  calificacionTexto: {
    ...tipografia.secundario,
    color: colores.textoPrimario,
  },
  ejemplo: {
    gap: espacio.xs,
  },
  ayuda: {
    ...tipografia.pie,
    color: colores.textoSecundario,
  },
  texto: {
    ...tipografia.secundario,
    color: colores.textoPrimario,
  },
  aviso: {
    ...tipografia.cuerpo,
    color: colores.textoSecundario,
  },
  error: {
    ...tipografia.secundario,
    color: colores.errorTexto,
  },
});
