import { StyleSheet, Text, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Campo, Chip } from '@/shared/ui';

import type { DiaHorario, HorarioEditor } from '../types';
import { DIAS_HORARIO, testIdDia } from '../types';
import { etiquetaDia } from './etiquetas';

type Props = {
  valor: HorarioEditor;
  onCambiar: (nuevo: HorarioEditor) => void;
  error?: string;
  testIDPrefijo: string;
};

/** Editor de los 7 días: abierto/cerrado y un rango por día. */
export function EditorHorario({
  valor,
  onCambiar,
  error,
  testIDPrefijo,
}: Props) {
  const cambiarDia = (dia: DiaHorario, cambios: Partial<HorarioEditor[DiaHorario]>) => {
    onCambiar({ ...valor, [dia]: { ...valor[dia], ...cambios } });
  };

  return (
    <View style={estilos.contenedor}>
      {DIAS_HORARIO.map((dia) => {
        const diaEditor = valor[dia];
        return (
          <View key={dia} style={estilos.dia}>
            <View style={estilos.cabeceraDia}>
              <Text allowFontScaling style={estilos.nombreDia}>
                {etiquetaDia(dia)}
              </Text>
              <View style={estilos.estadoDia}>
                <Chip
                  etiqueta={t('prestador.lugar.abierto')}
                  onPress={() => cambiarDia(dia, { abierto: true })}
                  seleccionado={diaEditor.abierto}
                  testID={testIdDia(testIDPrefijo, dia, 'abierto')}
                />
                <Chip
                  etiqueta={t('prestador.lugar.cerrado')}
                  onPress={() => cambiarDia(dia, { abierto: false })}
                  seleccionado={!diaEditor.abierto}
                  testID={testIdDia(testIDPrefijo, dia, 'cerrado')}
                />
              </View>
            </View>
            {diaEditor.abierto ? (
              <View style={estilos.horas}>
                <View style={estilos.mitad}>
                  <Campo
                    etiqueta={t('prestador.lugar.apertura')}
                    onChangeText={(texto) => cambiarDia(dia, { apertura: texto })}
                    testID={testIdDia(testIDPrefijo, dia, 'apertura')}
                    valor={diaEditor.apertura}
                  />
                </View>
                <View style={estilos.mitad}>
                  <Campo
                    etiqueta={t('prestador.lugar.cierre')}
                    onChangeText={(texto) => cambiarDia(dia, { cierre: texto })}
                    testID={testIdDia(testIDPrefijo, dia, 'cierre')}
                    valor={diaEditor.cierre}
                  />
                </View>
              </View>
            ) : null}
          </View>
        );
      })}
      {error !== undefined ? (
        <Text allowFontScaling style={estilos.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.md,
  },
  dia: {
    gap: espacio.sm,
    paddingBottom: espacio.sm,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  cabeceraDia: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacio.sm,
  },
  nombreDia: {
    ...tipografia.cuerpo,
    fontWeight: '600',
    color: colores.textoPrimario,
  },
  estadoDia: {
    flexDirection: 'row',
    gap: espacio.sm,
  },
  horas: {
    flexDirection: 'row',
    gap: espacio.md,
  },
  mitad: {
    flex: 1,
  },
  error: {
    ...tipografia.secundario,
    color: colores.errorTexto,
  },
});
