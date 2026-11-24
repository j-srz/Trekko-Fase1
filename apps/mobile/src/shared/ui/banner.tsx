import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colores, espacio, radio, tipografia } from '@/core/theme/tokens';

import { Boton } from './boton';

export type TipoBanner = 'error' | 'aviso';

type Props = {
  tipo: TipoBanner;
  titulo: string;
  mensaje: string;
  etiquetaReintentar?: string;
  onReintentar?: () => void;
  testID?: string;
};

const PALETA: Record<TipoBanner, { fondo: string; texto: string; icono: 'alert-circle' | 'information-circle' }> =
  {
    error: {
      fondo: colores.errorFondo,
      texto: colores.errorTexto,
      icono: 'alert-circle',
    },
    aviso: {
      fondo: colores.avisoFondo,
      texto: colores.avisoTexto,
      icono: 'information-circle',
    },
  };

/** Banner de offline/errores: siempre lleva icono y texto, nunca solo color. */
export function Banner({
  tipo,
  titulo,
  mensaje,
  etiquetaReintentar,
  onReintentar,
  testID,
}: Props) {
  const paleta = PALETA[tipo];

  return (
    <View
      accessible
      accessibilityLiveRegion={tipo === 'error' ? 'assertive' : 'polite'}
      accessibilityRole="alert"
      style={[estilos.banner, { backgroundColor: paleta.fondo }]}
      testID={testID}
    >
      <View style={estilos.filaTitulo}>
        <Ionicons name={paleta.icono} size={20} color={paleta.texto} />
        <Text allowFontScaling style={[estilos.titulo, { color: paleta.texto }]}>
          {titulo}
        </Text>
      </View>
      <Text allowFontScaling style={[estilos.mensaje, { color: paleta.texto }]}>
        {mensaje}
      </Text>
      {onReintentar !== undefined && etiquetaReintentar !== undefined ? (
        <Boton etiqueta={etiquetaReintentar} onPress={onReintentar} variante="texto" />
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  banner: {
    gap: espacio.xs,
    padding: espacio.md,
    borderRadius: radio.boton,
  },
  filaTitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
  },
  titulo: {
    ...tipografia.cuerpo,
    fontWeight: '700',
    flexShrink: 1,
  },
  mensaje: {
    ...tipografia.secundario,
  },
});
