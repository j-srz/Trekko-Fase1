import { StyleSheet, Text, View } from 'react-native';

import { useAnuncioAccesible } from '@/core/a11y/use-anuncio';
import { colores, elevacion, espacio, radio, tipografia } from '@/core/theme/tokens';

import { Boton } from './boton';
import { Icono } from './icono';

export type TipoBanner = 'error' | 'aviso';

type Props = {
  tipo: TipoBanner;
  titulo: string;
  mensaje: string;
  etiquetaReintentar?: string;
  onReintentar?: () => void;
  /** Acción de cierre para avisos informativos (p. ej. «Itinerario guardado»). */
  etiquetaCerrar?: string;
  onCerrar?: () => void;
  testID?: string;
};

const PALETA: Record<
  TipoBanner,
  { fondo: string; texto: string; icono: 'alert-circle' | 'information-circle' }
> = {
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

/**
 * Banner de offline/errores: siempre lleva icono y texto, nunca solo color.
 *
 * El mensaje es un único elemento accesible con rol de alerta, pero el botón
 * «Reintentar» queda FUERA de ese grupo (FRONT-07, tarea 1): si todo el banner
 * se marca `accessible`, TalkBack deja de exponer el botón como elemento
 * enfocable.
 */
export function Banner({
  tipo,
  titulo,
  mensaje,
  etiquetaReintentar,
  onReintentar,
  etiquetaCerrar,
  onCerrar,
  testID,
}: Props) {
  const paleta = PALETA[tipo];
  const etiquetaMensaje = `${titulo}. ${mensaje}`;

  useAnuncioAccesible(tipo === 'error' ? etiquetaMensaje : null);

  return (
    <View
      style={[estilos.banner, { backgroundColor: paleta.fondo }]}
      testID={testID}
    >
      <View
        accessible
        accessibilityLabel={etiquetaMensaje}
        accessibilityLiveRegion={tipo === 'error' ? 'assertive' : 'polite'}
        accessibilityRole="alert"
        style={estilos.mensaje}
      >
        <View style={estilos.filaTitulo}>
          <Icono color={paleta.texto} name={paleta.icono} size={20} />
          <Text allowFontScaling style={[estilos.titulo, { color: paleta.texto }]}>
            {titulo}
          </Text>
        </View>
        <Text allowFontScaling style={[estilos.texto, { color: paleta.texto }]}>
          {mensaje}
        </Text>
      </View>
      {onReintentar !== undefined && etiquetaReintentar !== undefined ? (
        <Boton etiqueta={etiquetaReintentar} onPress={onReintentar} variante="texto" />
      ) : null}
      {onCerrar !== undefined && etiquetaCerrar !== undefined ? (
        <Boton
          etiqueta={etiquetaCerrar}
          onPress={onCerrar}
          testID={testID === undefined ? undefined : `${testID}-cerrar`}
          variante="texto"
        />
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  banner: {
    gap: espacio.sm,
    padding: espacio.md,
    borderRadius: radio.tarjeta,
    borderWidth: 1,
    borderColor: colores.borde,
    ...elevacion.tarjeta,
  },
  mensaje: {
    gap: espacio.xs,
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
  texto: {
    ...tipografia.secundario,
  },
});
