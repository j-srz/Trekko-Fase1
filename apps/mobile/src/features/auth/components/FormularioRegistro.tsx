import { Link } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia, tactil } from '@/core/theme/tokens';
import { Banner, Boton, Campo } from '@/shared/ui';

import type { EstadoUseRegistro } from '../hooks/useRegistro';
import { useRegistro } from '../hooks/useRegistro';
import type { AuthService } from '../services/auth.service';
import {
  AUTOCOMPLETAR,
  RUTAS,
  TECLADO,
  TESTID,
  TIPO_BANNER,
  TIPO_CONTENIDO,
} from '../types';

import { CasillaAviso } from './CasillaAviso';

type Props = {
  alEntrar: () => void;
  /** Solo para pruebas. */
  servicio?: Pick<AuthService, 'registrar'>;
};

/**
 * Formulario de registro (FRONT-03 tareas 1 y 4): validación local, aviso de
 * privacidad obligatorio, doble toque bloqueado y errores anunciados.
 */
export function FormularioRegistro({ alEntrar, servicio }: Props) {
  const estado: EstadoUseRegistro = useRegistro(servicio === undefined ? {} : { servicio });
  const [verContrasena, setVerContrasena] = useState(false);

  const alEnviar = useCallback(() => {
    void estado.enviar().then((exito) => {
      if (exito) {
        alEntrar();
      }
    });
  }, [alEntrar, estado]);

  const alternarContrasena = useCallback(() => {
    setVerContrasena((visible) => !visible);
  }, []);

  return (
    <View style={estilos.formulario}>
      <Campo
        autoCompletar={AUTOCOMPLETAR.nombre}
        etiqueta={t('auth.registro.nombre')}
        marcador={t('auth.registro.nombreMarcador')}
        onChangeText={estado.cambiarNombre}
        testID={TESTID.registroNombre}
        valor={estado.valores.nombre}
        ayuda={t('auth.registro.nombreAyuda')}
        error={estado.errores.nombre}
      />
      <Campo
        autoCompletar={AUTOCOMPLETAR.correo}
        etiqueta={t('auth.registro.correo')}
        marcador={t('auth.login.correoMarcador')}
        onChangeText={estado.cambiarCorreo}
        tipoContenido={TIPO_CONTENIDO.correo}
        tipoTeclado={TECLADO.correo}
        testID={TESTID.registroCorreo}
        valor={estado.valores.correo}
        error={estado.errores.correo}
      />
      <Campo
        accion={{
          etiqueta: verContrasena
            ? t('auth.comun.ocultarContrasena')
            : t('auth.comun.mostrarContrasena'),
          activo: verContrasena,
          onPress: alternarContrasena,
          testID: TESTID.registroMostrarContrasena,
        }}
        autoCompletar={AUTOCOMPLETAR.contrasenaNueva}
        etiqueta={t('auth.registro.contrasena')}
        onChangeText={estado.cambiarPassword}
        seguro={!verContrasena}
        tipoContenido={TIPO_CONTENIDO.contrasenaNueva}
        testID={TESTID.registroPassword}
        valor={estado.valores.password}
        ayuda={t('auth.registro.contrasenaAyuda')}
        error={estado.errores.password}
      />
      <CasillaAviso
        aceptado={estado.valores.aceptaAviso}
        onCambiar={estado.cambiarAceptaAviso}
        etiqueta={t('auth.registro.acepto')}
        error={estado.errores.aceptaAviso}
        testID={TESTID.registroAceptaAviso}
      />
      <Link href={RUTAS.avisoPrivacidad} style={estilos.enlace}>
        {t('auth.registro.leerAviso')}
      </Link>
      {estado.errorGeneral !== null ? (
        <Banner
          etiquetaReintentar={estado.reintentable ? t('comun.reintentar') : undefined}
          mensaje={estado.errorGeneral}
          onReintentar={estado.reintentable ? alEnviar : undefined}
          testID={TESTID.registroError}
          tipo={TIPO_BANNER.error}
          titulo={t('auth.errores.titulo')}
        />
      ) : null}
      <Boton
        cargando={estado.enviando}
        deshabilitado={estado.enviando}
        etiqueta={estado.enviando ? t('auth.registro.enviando') : t('auth.registro.enviar')}
        onPress={alEnviar}
        testID={TESTID.registroEnviar}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  formulario: {
    gap: espacio.md,
  },
  enlace: {
    ...tipografia.cuerpo,
    color: colores.verdeAventuraTexto,
    fontWeight: '600',
    minHeight: tactil.minimo,
    textAlignVertical: 'center',
  },
});
