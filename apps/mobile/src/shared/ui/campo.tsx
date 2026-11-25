import type { ComponentProps } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { useAnuncioAccesible } from '@/core/a11y/use-anuncio';
import { cadenas } from '@/core/i18n/es';
import { colores, espacio, radio, tactil, tipografia } from '@/core/theme/tokens';

import { Icono } from './icono';

/** Acción opcional al final del campo (p. ej. "Mostrar contraseña"). */
export type AccionCampo = {
  etiqueta: string;
  onPress: () => void;
  /** Estado anunciado por el lector (p. ej. contraseña visible). */
  activo?: boolean;
  testID?: string;
};

type Props = {
  etiqueta: string;
  valor: string;
  onChangeText: (texto: string) => void;
  marcador?: string;
  ayuda?: string;
  /** El error se comunica con texto, nunca solo con color. */
  error?: string;
  seguro?: boolean;
  /**
   * Icono decorativo al inicio del campo (p. ej. lupa del buscador, DESIGN.md
   * §6.6); se oculta al lector de pantalla.
   */
  icono?: ComponentProps<typeof Icono>['name'];
  /** Teclado específico del campo (`email-address`, …). */
  tipoTeclado?: TextInputProps['keyboardType'];
  /** Autocompletado del sistema (`email`, `new-password`, …). */
  autoCompletar?: TextInputProps['autoComplete'];
  /** Tipo de contenido para iOS/gestores de contraseñas. */
  tipoContenido?: TextInputProps['textContentType'];
  /** Acción opcional dentro del campo, con área táctil mínima. */
  accion?: AccionCampo;
  testID?: string;
};

export function Campo({
  etiqueta,
  valor,
  onChangeText,
  marcador,
  ayuda,
  error,
  seguro = false,
  icono,
  tipoTeclado,
  autoCompletar,
  tipoContenido,
  accion,
  testID,
}: Props) {
  const pista = error !== undefined ? error : ayuda;

  useAnuncioAccesible(error === undefined ? null : `${cadenas.comun.errorDeCampo}: ${error}`);

  return (
    <View style={estilos.contenedor}>
      <Text allowFontScaling style={estilos.etiqueta}>
        {etiqueta}
      </Text>
      <View style={[estilos.cajaCampo, error !== undefined ? estilos.campoConError : null]}>
        {icono !== undefined ? (
          <Icono color={colores.textoSecundario} name={icono} size={18} />
        ) : null}
        <TextInput
          accessibilityLabel={etiqueta}
          accessibilityHint={pista}
          allowFontScaling
          autoCapitalize="none"
          autoComplete={autoCompletar}
          autoCorrect={false}
          keyboardType={tipoTeclado}
          onChangeText={onChangeText}
          placeholder={marcador}
          placeholderTextColor={colores.textoSecundario}
          secureTextEntry={seguro}
          style={estilos.campo}
          testID={testID}
          textContentType={tipoContenido}
          value={valor}
        />
        {accion !== undefined ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={accion.etiqueta}
            accessibilityState={{ selected: accion.activo === true }}
            hitSlop={8}
            onPress={accion.onPress}
            style={({ pressed }) => [estilos.accion, pressed ? estilos.accionPresionada : null]}
            testID={accion.testID}
          >
            <Text allowFontScaling style={estilos.accionTexto}>
              {accion.etiqueta}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {error !== undefined ? (
        <Text
          accessibilityLiveRegion="polite"
          allowFontScaling
          style={estilos.error}
          testID={testID === undefined ? undefined : `${testID}-error`}
        >
          {`${cadenas.comun.errorDeCampo}: ${error}`}
        </Text>
      ) : null}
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
  /**
   * Caja de fondo suave sin borde (patrón `bg-slate-50` de Stitch, calentado,
   * DESIGN.md §6.6); el error SÍ se marca con borde y texto.
   */
  cajaCampo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
    minHeight: tactil.minimo,
    borderRadius: radio.boton,
    backgroundColor: colores.superficieSuave,
    paddingHorizontal: espacio.sm,
  },
  campo: {
    flex: 1,
    minHeight: tactil.minimo,
    paddingHorizontal: espacio.sm,
    paddingVertical: espacio.sm,
    color: colores.textoPrimario,
    ...tipografia.cuerpo,
  },
  campoConError: {
    borderWidth: 1.5,
    borderColor: colores.errorTexto,
  },
  accion: {
    minHeight: tactil.minimo,
    justifyContent: 'center',
    paddingHorizontal: espacio.sm,
  },
  accionPresionada: {
    opacity: 0.7,
  },
  accionTexto: {
    ...tipografia.secundario,
    fontWeight: '600',
    color: colores.verdeAventuraTexto,
  },
  error: {
    ...tipografia.secundario,
    color: colores.errorTexto,
  },
});
