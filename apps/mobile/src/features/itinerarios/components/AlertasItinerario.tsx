import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import type {
  AdvertenciaItinerario,
  SugerenciaItinerario,
} from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Boton } from '@/shared/ui';

import {
  claveAdvertencia,
  ICONOS,
  ROLES,
  testIdSugerencia,
  VARIANTE,
} from '../types';

type Props = {
  advertencias: AdvertenciaItinerario[];
  sugerencias: SugerenciaItinerario[];
  onDividirDias?: () => void;
  onVerAlternativa?: (poiId: string) => void;
};

/** Advertencias y sugerencias con acciones aplicables (FRONT-06 tarea 3). */
export function AlertasItinerario({
  advertencias,
  sugerencias,
  onDividirDias,
  onVerAlternativa,
}: Props) {
  if (advertencias.length === 0 && sugerencias.length === 0) {
    return null;
  }

  return (
    <View style={estilos.contenedor}>
      {advertencias.length > 0 ? (
        <View style={estilos.bloque}>
          <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
            {t('itinerarios.alertas.advertencias')}
          </Text>
          {advertencias.map((advertencia, indice) => (
            <View
              key={claveAdvertencia(advertencia.codigo, indice)}
              style={estilos.fila}
            >
              <Ionicons
                name={ICONOS.fuera}
                size={18}
                color={colores.avisoTexto}
              />
              <Text allowFontScaling style={estilos.mensaje}>
                {advertencia.mensaje}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {sugerencias.length > 0 ? (
        <View style={estilos.bloque}>
          <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
            {t('itinerarios.alertas.sugerencias')}
          </Text>
          {sugerencias.map((sugerencia, indice) => {
            const clave = `${sugerencia.tipo}-${indice}`;
            const puedeDividir =
              sugerencia.tipo === 'DIVIDIR_DOS_DIAS' && onDividirDias !== undefined;
            const puedeVerAlternativa =
              sugerencia.tipo === 'ALTERNATIVA_ECONOMICA' &&
              sugerencia.poiId !== undefined &&
              onVerAlternativa !== undefined;

            return (
              <View key={clave} style={estilos.sugerencia}>
                <View style={estilos.fila}>
                  <Ionicons
                    name={
                      sugerencia.tipo === 'DIVIDIR_DOS_DIAS'
                        ? ICONOS.dividir
                        : ICONOS.alternativas
                    }
                    size={18}
                    color={colores.verdeAventuraTexto}
                  />
                  <Text allowFontScaling style={estilos.mensaje}>
                    {sugerencia.mensaje}
                  </Text>
                </View>
                {puedeDividir ? (
                  <Boton
                    etiqueta={t('itinerarios.alertas.dividirDias')}
                    onPress={onDividirDias}
                    testID={testIdSugerencia(sugerencia.tipo)}
                    variante={VARIANTE.secundario}
                  />
                ) : null}
                {puedeVerAlternativa && sugerencia.poiId !== undefined ? (
                  <Boton
                    etiqueta={t('itinerarios.alertas.verAlternativa')}
                    onPress={() => onVerAlternativa(sugerencia.poiId ?? '')}
                    testID={testIdSugerencia(sugerencia.tipo)}
                    variante={VARIANTE.texto}
                  />
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.md,
  },
  bloque: {
    gap: espacio.xs,
  },
  titulo: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espacio.xs,
  },
  mensaje: {
    ...tipografia.secundario,
    color: colores.textoPrimario,
    flexShrink: 1,
  },
  sugerencia: {
    gap: espacio.xs,
    paddingVertical: espacio.xs,
  },
});
