import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, espacio, radio, tactil, tipografia } from '@/core/theme/tokens';
import { Icono } from '@/shared/ui';

import { ICONOS, ROLES, testIdOpcionCalificacion } from '../types';

type Props = {
  etiqueta: string;
  valor: number;
  onCambiar: (valor: number) => void;
  /** Prefijo del testID: `<prefijo>-<valor>`. */
  prefijo: string;
};

const VALORES = [1, 2, 3, 4, 5] as const;

function etiquetaOpcion(etiqueta: string, numero: number): string {
  return `${etiqueta}: ${numero} ${t('ficha.experiencia.calificacionTexto')}`;
}

/** Calificación de 1 a 5 con número visible y estado anunciado. */
export function SelectorCalificacion({
  etiqueta,
  valor,
  onCambiar,
  prefijo,
}: Props) {
  return (
    <View style={estilos.contenedor}>
      <Text allowFontScaling style={estilos.etiqueta}>
        {etiqueta}
      </Text>
      <View style={estilos.fila}>
        {VALORES.map((numero) => {
          const activo = numero === valor;
          return (
            <Pressable
              accessibilityLabel={etiquetaOpcion(etiqueta, numero)}
              accessibilityRole={ROLES.boton}
              accessibilityState={{ selected: activo }}
              key={numero}
              onPress={() => onCambiar(numero)}
              style={({ pressed }) => [
                estilos.opcion,
                activo ? estilos.activa : null,
                pressed ? estilos.presionada : null,
              ]}
              testID={testIdOpcionCalificacion(prefijo, numero)}
            >
              <Icono
                color={activo ? colores.textoInverso : colores.terracotaTexto}
                name={activo ? ICONOS.estrella : ICONOS.estrellaVacia}
                size={18}
              />
              <Text
                allowFontScaling
                style={[estilos.numero, activo ? estilos.numeroActivo : null]}
              >
                {String(numero)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.xs,
  },
  etiqueta: {
    ...tipografia.secundario,
    fontWeight: '600',
    color: colores.textoPrimario,
  },
  fila: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacio.sm,
  },
  opcion: {
    minWidth: tactil.minimo,
    minHeight: tactil.minimo,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacio.xs,
    paddingHorizontal: espacio.sm,
    borderRadius: radio.chip,
    borderWidth: 1.5,
    borderColor: colores.borde,
    backgroundColor: colores.superficie,
  },
  activa: {
    borderColor: colores.verdeAventuraTexto,
    backgroundColor: colores.verdeAventuraTexto,
  },
  presionada: {
    opacity: 0.85,
  },
  numero: {
    ...tipografia.secundario,
    color: colores.textoPrimario,
  },
  numeroActivo: {
    color: colores.textoInverso,
    fontWeight: '700',
  },
});
