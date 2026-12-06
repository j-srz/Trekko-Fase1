import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cadenas, t } from '@/core/i18n/es';
import { colores, elevacion, espacio, radio, tactil, tipografia } from '@/core/theme/tokens';
import { useSesion } from '@/features/auth/hooks/useSesion';
import { TESTID, VARIANTE } from '@/features/auth/types';
import { Boton, Icono, Pantalla, Tarjeta } from '@/shared/ui';

/** Iniciales de hasta dos palabras del nombre visible (avatar del diseño). */
function iniciales(nombre: string): string {
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join('');
}

const ROL_BOTON = 'button' as const;

const ICONOS_CUENTA = {
  guardados: 'heart-outline',
  ayuda: 'help-buoy-outline',
  cuentaInfo: 'book-outline',
  acercaDe: 'information-circle-outline',
  salir: 'log-out-outline',
} as const;

type FilaCuentaProps = {
  etiqueta: string;
  icono: (typeof ICONOS_CUENTA)[keyof typeof ICONOS_CUENTA];
  onPress?: () => void;
  testID?: string;
};

/**
 * Fila del menú de Cuenta (UI-01). Sin `onPress` se muestra deshabilitada: la
 * función aún no tiene contrato en Fase 1 (UI-01-08).
 */
function FilaCuenta({ etiqueta, icono, onPress, testID }: FilaCuentaProps) {
  const deshabilitada = onPress === undefined;
  return (
    <Pressable
      accessibilityLabel={etiqueta}
      accessibilityRole={ROL_BOTON}
      accessibilityState={{ disabled: deshabilitada }}
      disabled={deshabilitada}
      onPress={onPress}
      style={({ pressed }) => [
        estilos.fila,
        deshabilitada ? estilos.filaDeshabilitada : null,
        pressed && !deshabilitada ? estilos.presionado : null,
      ]}
      testID={testID}
    >
      <Icono color={colores.textoPrimario} name={icono} size={20} />
      <Text allowFontScaling style={estilos.filaTexto}>
        {etiqueta}
      </Text>
    </Pressable>
  );
}

/**
 * Cuenta (UI-01, pantalla «Cuenta» del diseño). El cierre de sesión conserva la
 * lógica de FRONT-03: revoca el refresh, borra tokens y purga los datos del
 * usuario en la base local; el catálogo se conserva.
 */
export default function PantallaPerfil() {
  const { usuario, cerrarSesion } = useSesion();
  const [saliendo, setSaliendo] = useState(false);
  const enCurso = useRef(false);

  const alCerrarSesion = useCallback(() => {
    if (enCurso.current) {
      return;
    }
    enCurso.current = true;
    setSaliendo(true);
    void cerrarSesion().finally(() => {
      enCurso.current = false;
      setSaliendo(false);
    });
  }, [cerrarSesion]);

  return (
    <Pantalla conScroll titulo={cadenas.pestanas.perfil}>
      <Tarjeta>
        <View style={estilos.perfil}>
          <View style={estilos.avatar}>
            <Text allowFontScaling style={estilos.avatarTexto}>
              {usuario !== null ? iniciales(usuario.nombre) : ''}
            </Text>
          </View>
          {usuario !== null ? (
            <Text allowFontScaling style={estilos.usuario}>
              {usuario.nombre}
            </Text>
          ) : null}
        </View>
        {/* TODO: Conectar con DeepSeek - editar el nombre visible (PATCH /perfil existe en el contrato; la pantalla de edición queda para después). */}
        <Boton
          deshabilitado
          etiqueta={t('perfil.editarPerfil')}
          onPress={() => undefined}
          variante={VARIANTE.secundario}
        />
      </Tarjeta>

      <Text allowFontScaling style={estilos.etiqueta}>
        {t('perfil.miCuenta')}
      </Text>

      <View style={estilos.menu}>
        {/* TODO: Conectar con DeepSeek - «Guardados» (lugares guardados): sin endpoint en Fase 1. */}
        <FilaCuenta etiqueta={t('perfil.guardados')} icono={ICONOS_CUENTA.guardados} />
        {/* TODO: Conectar con DeepSeek - pantalla de ayuda: sin contenido ni ruta en Fase 1. */}
        <FilaCuenta etiqueta={t('perfil.ayuda')} icono={ICONOS_CUENTA.ayuda} />
        {/* TODO: Conectar con DeepSeek - cuenta e información: sin pantalla en Fase 1. */}
        <FilaCuenta etiqueta={t('perfil.cuentaInfo')} icono={ICONOS_CUENTA.cuentaInfo} />
        {/* TODO: Conectar con DeepSeek - acerca de la app: sin pantalla en Fase 1. */}
        <FilaCuenta etiqueta={t('perfil.acercaDe')} icono={ICONOS_CUENTA.acercaDe} />
        <FilaCuenta
          etiqueta={saliendo ? t('perfil.saliendo') : cadenas.perfil.cerrarSesion}
          icono={ICONOS_CUENTA.salir}
          onPress={alCerrarSesion}
          testID={TESTID.perfilCerrarSesion}
        />
      </View>

      <Text allowFontScaling style={estilos.detalle}>
        {cadenas.perfil.cerrarSesionDetalle}
      </Text>

      {/* Ocupa el hueco de la barra flotante (DESIGN.md §6.10). */}
      <View style={estilos.espaciador} />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  perfil: {
    gap: espacio.sm,
    alignItems: 'center',
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.verdeSuave,
  },
  avatarTexto: {
    ...tipografia.subtitulo,
    fontWeight: '700',
    color: colores.azulProfundo,
  },
  usuario: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  etiqueta: {
    ...tipografia.etiqueta,
    color: colores.textoSecundario,
  },
  menu: {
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
  filaDeshabilitada: {
    opacity: 0.5,
  },
  filaTexto: {
    ...tipografia.cuerpo,
    color: colores.textoPrimario,
  },
  presionado: {
    opacity: 0.85,
  },
  detalle: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  espaciador: {
    height: espacio.xl * 2,
  },
});
