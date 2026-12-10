import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, elevacion, espacio, radio, tactil, tipografia } from '@/core/theme/tokens';
import { Icono } from '@/shared/ui';

import { ICONOS, ROLES, testIdFichaPropia, type FichaPropia } from '../types';

const TIPOS: Record<FichaPropia['tipo'], string> = {
  lugar: t('prestador.tiposFicha.lugar'),
  servicio: t('prestador.tiposFicha.servicio'),
  actividad: t('prestador.tiposFicha.actividad'),
};

type Props = {
  fichas: readonly FichaPropia[];
  onElegir: (ficha: FichaPropia) => void;
  testIDPrefijo: string;
};

/** Lista de fichas propias para elegir tarifas o fotos. */
export function SelectorFicha({ fichas, onElegir, testIDPrefijo }: Props) {
  return (
    <View style={estilos.lista}>
      {fichas.map((ficha) => (
        <Pressable
          accessibilityHint={TIPOS[ficha.tipo]}
          accessibilityLabel={ficha.nombre}
          accessibilityRole={ROLES.boton}
          key={ficha.id}
          onPress={() => onElegir(ficha)}
          style={({ pressed }) => [estilos.fila, pressed ? estilos.presionado : null]}
          testID={testIdFichaPropia(testIDPrefijo, ficha.id)}
        >
          <View style={estilos.texto}>
            <Text allowFontScaling style={estilos.nombre}>
              {ficha.nombre}
            </Text>
            <Text allowFontScaling style={estilos.tipo}>
              {TIPOS[ficha.tipo]}
            </Text>
          </View>
          <Icono color={colores.textoSecundario} name={ICONOS.siguiente} size={20} />
        </Pressable>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  lista: {
    gap: espacio.sm,
  },
  fila: {
    minHeight: tactil.minimo,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.md,
    paddingHorizontal: espacio.md,
    paddingVertical: espacio.sm,
    borderRadius: radio.boton,
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
    ...elevacion.tarjeta,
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
  tipo: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  presionado: {
    opacity: 0.85,
  },
});
