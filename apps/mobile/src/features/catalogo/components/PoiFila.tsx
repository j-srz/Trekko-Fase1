import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, espacio, radio, tipografia } from '@/core/theme/tokens';
import { Icono } from '@/shared/ui';

import { etiquetaAccesibleTarjeta, formatearCosto } from '../formato';
import { estadoDeHorario } from '../services/horario';
import { ICONOS, ROLES, TESTID, iconoDeCategoria, type PoiVista } from '../types';
import { EstadoAbierto } from './EstadoAbierto';

type Props = {
  poi: PoiVista;
  /** Solo para pruebas: instante con el que se calcula "Abierto ahora". */
  ahora?: Date;
  onPress: (id: string) => void;
  testID?: string;
};

/**
 * Fila del directorio (UI-01, pantalla Directorio): miniatura de categoría,
 * nombre, costo y puntuación. Como `PoiTarjeta`, es UN solo elemento accesible
 * con la misma etiqueta completa.
 */
function PoiFilaBase({ poi, ahora, onPress, testID }: Props) {
  const estado = estadoDeHorario(poi.horario, ahora ?? new Date());
  const etiqueta = etiquetaAccesibleTarjeta(poi, estado);

  return (
    <Pressable
      accessibilityHint={t('inicio.verFicha')}
      accessibilityLabel={etiqueta}
      accessibilityRole={ROLES.boton}
      onPress={() => onPress(poi.id)}
      style={({ pressed }) => [estilos.fila, pressed ? estilos.presionado : null]}
      testID={testID ?? TESTID.tarjeta}
    >
      <View style={estilos.miniatura}>
        <Icono
          color={colores.azulProfundo}
          name={iconoDeCategoria(poi.categoria.slug)}
          size={24}
        />
      </View>

      <View style={estilos.texto}>
        <Text allowFontScaling numberOfLines={2} style={estilos.nombre}>
          {poi.nombre}
        </Text>
        <Text allowFontScaling style={estilos.meta}>
          {formatearCosto(poi.costoPromedio)}
        </Text>
        <EstadoAbierto accesible={false} estado={estado} />
      </View>

      {poi.puntuacionVisible !== null ? (
        <View style={estilos.puntuacion}>
          <Icono color={colores.verdeAventuraTexto} name={ICONOS.destacado} size={14} />
          <Text allowFontScaling style={estilos.puntuacionTexto}>
            {poi.puntuacionVisible.toFixed(1)}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/** Las filas no se vuelven a pintar si sus datos no cambian (300 POIs). */
export const PoiFila = memo(PoiFilaBase);

const estilos = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.md,
    paddingVertical: espacio.sm,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  presionado: {
    opacity: 0.85,
  },
  miniatura: {
    width: 56,
    height: 56,
    borderRadius: radio.tarjeta,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.verdeSuave,
  },
  texto: {
    flex: 1,
    gap: espacio.xs,
  },
  nombre: {
    ...tipografia.cuerpo,
    fontWeight: '600',
    color: colores.textoPrimario,
  },
  meta: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  puntuacion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
  },
  puntuacionTexto: {
    ...tipografia.secundario,
    fontWeight: '600',
    color: colores.textoPrimario,
  },
});
