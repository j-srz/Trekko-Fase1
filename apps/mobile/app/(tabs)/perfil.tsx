import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useLocalSearchParams, useRouter } from 'expo-router';

import { cadenas, t } from '@/core/i18n/es';
import { colores, elevacion, espacio, radio, tactil, tipografia } from '@/core/theme/tokens';
import { useSesion } from '@/features/auth/hooks/useSesion';
import { TEMAS_INFO, TESTID, TIPO_BANNER, VARIANTE, type TemaInfo } from '@/features/auth/types';
import {
  RUTAS_PRESTADOR,
  TESTID as TESTID_PRESTADOR,
} from '@/features/prestador/types';
import { Banner, Boton, Icono, Pantalla, Tarjeta } from '@/shared/ui';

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
  prestador: 'briefcase-outline',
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
  const router = useRouter();
  const parametros = useLocalSearchParams<{ actualizado?: string | string[] }>();
  const actualizado = Array.isArray(parametros.actualizado)
    ? parametros.actualizado[0]
    : parametros.actualizado;
  const [saliendo, setSaliendo] = useState(false);
  const [avisoPerfil, setAvisoPerfil] = useState(actualizado === '1');
  const enCurso = useRef(false);

  // Confirmación del PATCH /perfil: se limpia de la URL para no repetirla.
  useEffect(() => {
    if (actualizado !== '1') {
      return undefined;
    }
    const tarea = setTimeout(() => {
      setAvisoPerfil(true);
      router.setParams({ actualizado: '' });
    }, 0);
    return () => clearTimeout(tarea);
  }, [actualizado, router]);

  const abrirTema = (tema: TemaInfo) => {
    router.push({ pathname: '/informacion', params: { tema } });
  };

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
      {avisoPerfil ? (
        <Banner
          etiquetaCerrar={t('comun.cerrar')}
          mensaje={t('perfil.actualizadoDetalle')}
          onCerrar={() => setAvisoPerfil(false)}
          testID={TESTID.perfilAviso}
          tipo={TIPO_BANNER.aviso}
          titulo={t('perfil.actualizado')}
        />
      ) : null}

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
        <Boton
          etiqueta={t('perfil.editarPerfil')}
          onPress={() => router.push('/perfil/editar')}
          testID={TESTID.perfilEditar}
          variante={VARIANTE.secundario}
        />
      </Tarjeta>

      <Text allowFontScaling style={estilos.etiqueta}>
        {t('perfil.miCuenta')}
      </Text>

      <View style={estilos.menu}>
        <FilaCuenta
          etiqueta={t('prestador.entradaCuenta')}
          icono={ICONOS_CUENTA.prestador}
          onPress={() => router.push(RUTAS_PRESTADOR.panel)}
          testID={TESTID_PRESTADOR.entradaPerfil}
        />
        <Text allowFontScaling style={estilos.detalle}>
          {t('prestador.entradaDetalle')}
        </Text>
        <FilaCuenta
          etiqueta={t('perfil.guardados')}
          icono={ICONOS_CUENTA.guardados}
          onPress={() => abrirTema(TEMAS_INFO.guardados)}
        />
        <FilaCuenta
          etiqueta={t('perfil.ayuda')}
          icono={ICONOS_CUENTA.ayuda}
          onPress={() => abrirTema(TEMAS_INFO.ayuda)}
        />
        <FilaCuenta
          etiqueta={t('perfil.cuentaInfo')}
          icono={ICONOS_CUENTA.cuentaInfo}
          onPress={() => abrirTema(TEMAS_INFO.cuenta)}
        />
        <FilaCuenta
          etiqueta={t('perfil.acercaDe')}
          icono={ICONOS_CUENTA.acercaDe}
          onPress={() => abrirTema(TEMAS_INFO.acerca)}
        />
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
