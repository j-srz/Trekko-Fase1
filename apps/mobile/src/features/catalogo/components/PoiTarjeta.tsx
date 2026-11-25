import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, espacio, radio, tipografia } from '@/core/theme/tokens';
import { Icono, Tarjeta } from '@/shared/ui';

import {
  etiquetaAccesibleTarjeta,
  formatearCosto,
  textoResenas,
} from '../formato';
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
 * Tarjeta del directorio (DESIGN.md §6.1). Es UN solo elemento accesible con
 * etiqueta completa ("nombre, categoría, estado, costo") y pista "Ver la ficha
 * del lugar" (tarea 6). El bloque de categoría sustituye a la fotografía: E-08
 * no incluye fotos y nunca se dejan huecos (regla del rediseño).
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
      <Tarjeta>
        <View style={estilos.encabezado}>
          <View style={estilos.iconoCategoria}>
            <Icono
              color={colores.azulProfundo}
              name={iconoDeCategoria(poi.categoria.slug)}
              size={22}
            />
          </View>
          <View style={estilos.columna}>
            <View style={estilos.filaTitulo}>
              <Text allowFontScaling style={estilos.nombre}>
                {poi.nombre}
              </Text>
              {poi.destacado ? (
                <View style={estilos.destacado}>
                  <Icono color={colores.terracotaTexto} name={ICONOS.destacado} size={14} />
                  <Text allowFontScaling style={estilos.destacadoTexto}>
                    {t('catalogo.destacado')}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text allowFontScaling style={estilos.categoria}>
              {poi.categoria.nombre}
            </Text>
          </View>
        </View>

        <EstadoAbierto accesible={false} estado={estado} />

        <View style={estilos.filaDatos}>
          <Text allowFontScaling style={estilos.dato}>
            {formatearCosto(poi.costoPromedio)}
          </Text>
          <Text allowFontScaling style={estilos.dato}>
            {textoResenas(poi.puntuacionVisible, poi.numResenas)}
          </Text>
        </View>
      </Tarjeta>
    </Pressable>
  );
}

/** Las tarjetas no se vuelven a pintar si sus datos no cambian (300 POIs). */
export const PoiTarjeta = memo(PoiTarjetaBase);

const estilos = StyleSheet.create({
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.sm,
  },
  /** Bloque de categoría (patrón Stitch con miniatura, sin foto en E-08). */
  iconoCategoria: {
    width: 48,
    height: 48,
    borderRadius: radio.boton,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.verdeSuave,
  },
  columna: {
    flexShrink: 1,
    gap: espacio.xs,
  },
  filaTitulo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espacio.sm,
  },
  nombre: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
    flexShrink: 1,
  },
  /** *Eyebrow* de categoría en versalitas verdes (DESIGN.md §6.1). */
  categoria: {
    ...tipografia.etiqueta,
    color: colores.verdeAventuraTexto,
  },
  destacado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
    paddingHorizontal: espacio.sm,
    paddingVertical: espacio.xs,
    borderRadius: radio.chip,
    backgroundColor: colores.avisoFondo,
  },
  destacadoTexto: {
    ...tipografia.pie,
    fontWeight: '700',
    color: colores.terracotaTexto,
  },
  filaDatos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: espacio.sm,
  },
  dato: {
    ...tipografia.secundario,
    color: colores.textoPrimario,
  },
});
