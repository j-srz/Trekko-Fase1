import { StyleSheet, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { espacio } from '@/core/theme/tokens';
import { Campo } from '@/shared/ui';

import { testIdCampo } from '../types';

export interface ValoresDireccion {
  direccion: string;
  calle: string;
  numExterior: string;
  numInterior: string;
  colonia: string;
  zona: string;
  localidad: string;
  codigoPostal: string;
  referencias: string;
}

type Props = {
  valores: ValoresDireccion;
  onCambiar: (campo: keyof ValoresDireccion, valor: string) => void;
  testIDPrefijo: string;
};

/** Dirección estructurada + texto libre (E-48). */
export function CamposDireccion({ valores, onCambiar, testIDPrefijo }: Props) {
  return (
    <View style={estilos.contenedor}>
      <Campo
        etiqueta={t('prestador.lugar.direccion')}
        onChangeText={(valor) => onCambiar('direccion', valor)}
        testID={testIdCampo(testIDPrefijo, 'direccion')}
        valor={valores.direccion}
      />
      <Campo
        etiqueta={t('prestador.lugar.calle')}
        onChangeText={(valor) => onCambiar('calle', valor)}
        testID={testIdCampo(testIDPrefijo, 'calle')}
        valor={valores.calle}
      />
      <View style={estilos.fila}>
        <View style={estilos.mitad}>
          <Campo
            etiqueta={t('prestador.lugar.numExterior')}
            onChangeText={(valor) => onCambiar('numExterior', valor)}
            testID={testIdCampo(testIDPrefijo, 'num-exterior')}
            valor={valores.numExterior}
          />
        </View>
        <View style={estilos.mitad}>
          <Campo
            etiqueta={t('prestador.lugar.numInterior')}
            onChangeText={(valor) => onCambiar('numInterior', valor)}
            testID={testIdCampo(testIDPrefijo, 'num-interior')}
            valor={valores.numInterior}
          />
        </View>
      </View>
      <Campo
        etiqueta={t('prestador.lugar.colonia')}
        onChangeText={(valor) => onCambiar('colonia', valor)}
        testID={testIdCampo(testIDPrefijo, 'colonia')}
        valor={valores.colonia}
      />
      <View style={estilos.fila}>
        <View style={estilos.mitad}>
          <Campo
            etiqueta={t('prestador.lugar.zona')}
            onChangeText={(valor) => onCambiar('zona', valor)}
            testID={testIdCampo(testIDPrefijo, 'zona')}
            valor={valores.zona}
          />
        </View>
        <View style={estilos.mitad}>
          <Campo
            etiqueta={t('prestador.lugar.codigoPostal')}
            onChangeText={(valor) => onCambiar('codigoPostal', valor)}
            testID={testIdCampo(testIDPrefijo, 'cp')}
            valor={valores.codigoPostal}
          />
        </View>
      </View>
      <Campo
        etiqueta={t('prestador.lugar.localidad')}
        onChangeText={(valor) => onCambiar('localidad', valor)}
        testID={testIdCampo(testIDPrefijo, 'localidad')}
        valor={valores.localidad}
      />
      <Campo
        etiqueta={t('prestador.lugar.referencias')}
        onChangeText={(valor) => onCambiar('referencias', valor)}
        testID={testIdCampo(testIDPrefijo, 'referencias')}
        valor={valores.referencias}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.md,
  },
  fila: {
    flexDirection: 'row',
    gap: espacio.md,
  },
  mitad: {
    flex: 1,
  },
});
