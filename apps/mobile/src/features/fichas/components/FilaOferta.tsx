import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Icono, Insignia } from '@/shared/ui';

import { detalleOferta } from '../formato';
import { ICONOS, ROLES, TIPO_OFERTA, TONO, type OfertaLugar } from '../types';

type Props = {
  oferta: OfertaLugar;
  onPress: () => void;
  testID: string;
};

function etiquetaOferta(oferta: OfertaLugar, detalle: string): string {
  return detalle.length > 0 ? `${oferta.nombre}. ${detalle}` : oferta.nombre;
}

/** Fila de un servicio o actividad del lugar; navega a su ficha. */
export function FilaOferta({ oferta, onPress, testID }: Props) {
  const detalle = detalleOferta(oferta);
  return (
    <Pressable
      accessibilityHint={t('ficha.verFicha')}
      accessibilityLabel={etiquetaOferta(oferta, detalle)}
      accessibilityRole={ROLES.boton}
      onPress={onPress}
      style={({ pressed }) => [estilos.fila, pressed ? estilos.presionado : null]}
      testID={testID}
    >
      <Icono
        color={colores.azulProfundo}
        name={oferta.tipo === TIPO_OFERTA.servicio ? ICONOS.servicio : ICONOS.actividad}
        size={20}
      />
      <View style={estilos.textos}>
        <Text allowFontScaling style={estilos.nombre}>
          {oferta.nombre}
        </Text>
        {detalle.length > 0 ? (
          <Text allowFontScaling style={estilos.detalle}>
            {detalle}
          </Text>
        ) : null}
        {oferta.esEjemplo ? (
          <Insignia etiqueta={t('ficha.ejemplo')} icono={ICONOS.ejemplo} tono={TONO.aviso} />
        ) : null}
      </View>
      <Icono color={colores.textoPrimario} name={ICONOS.siguiente} size={20} />
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.sm,
    paddingVertical: espacio.sm,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  presionado: {
    opacity: 0.85,
  },
  textos: {
    flex: 1,
    gap: espacio.xs,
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
});
