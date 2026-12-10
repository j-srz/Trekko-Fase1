import { memo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, espacio, radio, tipografia } from '@/core/theme/tokens';
import { Icono } from '@/shared/ui';

import {
  etiquetaAccesibleTarjeta,
  formatearCosto,
} from '../formato';
import { estadoDeHorario } from '../services/horario';
import { ICONOS, ROLES, TESTID, iconoDeCategoria, type PoiVista } from '../types';

const REDIMENSION_IMAGEN = 'cover' as const;

type Props = {
  poi: PoiVista;
  /** Solo para pruebas: instante con el que se calcula "Abierto ahora". */
  ahora?: Date;
  onPress: (id: string) => void;
  testID?: string;
};

/**
 * Tarjeta de lugar. Es UN solo elemento accesible con etiqueta
 * completa; usa foto cacheada cuando existe y una alternativa de categoría si
 * aún no se ha descargado.
 */
function PoiTarjetaBase({ poi, ahora, onPress, testID }: Props) {
  const estado = estadoDeHorario(poi.horario, ahora ?? new Date());
  const etiqueta = etiquetaAccesibleTarjeta(poi, estado);

  return (
    <Pressable
      accessibilityHint={t('inicio.verFicha')}
      accessibilityLabel={etiqueta}
      accessibilityRole={ROLES.boton}
      onPress={() => onPress(poi.id)}
      testID={testID ?? TESTID.tarjeta}
    >
      <View style={estilos.tarjeta}>
        <View style={[estilos.foto, poi.categoria.slug === 'hospedaje' ? estilos.fotoHospedaje : null]}>
          {poi.fotos[0] !== undefined ? (
            <Image
              accessible={false}
              resizeMode={REDIMENSION_IMAGEN}
              source={{ uri: poi.fotos[0] }}
              style={estilos.imagen}
            />
          ) : (
            <View style={estilos.sinFoto}>
              <Icono
                color={colores.azulProfundo}
                name={iconoDeCategoria(poi.categoria.slug)}
                size={28}
              />
            </View>
          )}
          {poi.puntuacionVisible !== null ? (
            <View style={estilos.calificacion}>
              <Icono color={colores.terracota} name={ICONOS.destacado} size={10} />
              <Text allowFontScaling style={estilos.textoCalificacion}>
                {poi.puntuacionVisible.toFixed(1)}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={estilos.detalle}>
          <Text allowFontScaling numberOfLines={2} style={estilos.nombre}>
            {poi.nombre}
          </Text>
          {poi.esEjemplo ? (
            <Text allowFontScaling style={estilos.ejemplo}>
              {t('catalogo.datosEjemplo')}
            </Text>
          ) : null}
          <Text allowFontScaling style={estilos.dato}>
            {formatearCosto(poi.costoPromedio)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

/** Las tarjetas no se vuelven a pintar si sus datos no cambian (300 POIs). */
export const PoiTarjeta = memo(PoiTarjetaBase);

const estilos = StyleSheet.create({
  tarjeta: {
    padding: 0,
    gap: 0,
    borderRadius: radio.boton,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    overflow: 'hidden',
  },
  foto: {
    height: 96,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: colores.verdeSuave,
  },
  fotoHospedaje: {
    height: 104,
  },
  imagen: {
    width: '100%',
    height: '100%',
  },
  sinFoto: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calificacion: {
    position: 'absolute',
    top: 4,
    right: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: radio.chip,
    backgroundColor: colores.superficie,
  },
  textoCalificacion: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    color: colores.textoPrimario,
  },
  detalle: {
    minHeight: 76,
    justifyContent: 'space-between',
    gap: espacio.xs,
    padding: espacio.sm,
  },
  nombre: {
    ...tipografia.secundario,
    fontWeight: '700',
    color: colores.textoPrimario,
    flexShrink: 1,
  },
  ejemplo: {
    ...tipografia.pie,
    fontWeight: '700',
    color: colores.terracotaTexto,
  },
  dato: {
    ...tipografia.pie,
    color: colores.textoPrimario,
  },
});
