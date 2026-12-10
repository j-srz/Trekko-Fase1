import { StyleSheet, Text, View } from 'react-native';

import type { Tarifa } from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Icono, Insignia } from '@/shared/ui';

import { textoTarifa } from '../formato';
import { ICONOS, TESTID, TONO, testIdTarifa } from '../types';

type Props = {
  tarifas: Tarifa[];
};

/**
 * Lista de tarifas de una ficha (E-51). La tarifa base se marca con insignia y
 * texto, porque es la que usa el generador.
 */
export function ListaTarifas({ tarifas }: Props) {
  if (tarifas.length === 0) {
    return (
      <Text allowFontScaling style={estilos.vacio}>
        {t('ficha.sinTarifas')}
      </Text>
    );
  }

  return (
    <View style={estilos.lista} testID={TESTID.tarifas}>
      {tarifas.map((tarifa) => (
        <View key={tarifa.id} style={estilos.fila} testID={testIdTarifa(tarifa.id)}>
          <View style={estilos.filaIcono}>
            <Icono color={colores.textoSecundario} name={ICONOS.dinero} size={18} />
            <View style={estilos.textos}>
              <Text allowFontScaling style={estilos.nombre}>
                {tarifa.nombre}
              </Text>
              <Text allowFontScaling style={estilos.detalle}>
                {textoTarifa(tarifa)}
              </Text>
              {tarifa.condiciones !== null && tarifa.condiciones.trim().length > 0 ? (
                <Text allowFontScaling style={estilos.detalle}>
                  {tarifa.condiciones}
                </Text>
              ) : null}
            </View>
          </View>
          {tarifa.esBase ? (
            <Insignia
              etiqueta={t('ficha.base')}
              icono={ICONOS.estrella}
              testID={TESTID.tarifaBase}
              tono={TONO.verde}
            />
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
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacio.sm,
    paddingVertical: espacio.xs,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  filaIcono: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espacio.sm,
  },
  textos: {
    flex: 1,
    gap: 2,
  },
  nombre: {
    ...tipografia.secundario,
    fontWeight: '700',
    color: colores.textoPrimario,
  },
  detalle: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  vacio: {
    ...tipografia.cuerpo,
    color: colores.textoSecundario,
  },
});
