import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { t } from '@/core/i18n/es';
import { espacio } from '@/core/theme/tokens';
import { Banner, Boton, Campo } from '@/shared/ui';

import type { EstadoUseLogin } from '../hooks/useLogin';
import { useLogin } from '../hooks/useLogin';
import type { AuthService } from '../services/auth.service';
import { AUTOCOMPLETAR, TECLADO, TESTID, TIPO_BANNER, TIPO_CONTENIDO } from '../types';

type Props = {
  alEntrar: () => void;
  /** Solo para pruebas. */
  servicio?: Pick<AuthService, 'iniciarSesion'>;
};

/**
 * Formulario de login (FRONT-03 tarea 4): botón deshabilitado y `cargando`
 * mientras hay petición, teclado de correo y "mostrar contraseña" accesible.
 */
export function FormularioLogin({ alEntrar, servicio }: Props) {
  const estado: EstadoUseLogin = useLogin(servicio === undefined ? {} : { servicio });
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
        autoCompletar={AUTOCOMPLETAR.correo}
        etiqueta={t('auth.login.correo')}
        marcador={t('auth.login.correoMarcador')}
        onChangeText={estado.cambiarCorreo}
        tipoContenido={TIPO_CONTENIDO.correo}
        tipoTeclado={TECLADO.correo}
        testID={TESTID.loginCorreo}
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
          testID: TESTID.loginMostrarContrasena,
        }}
        autoCompletar={AUTOCOMPLETAR.contrasena}
        etiqueta={t('auth.login.contrasena')}
        marcador={t('auth.login.contrasenaMarcador')}
        onChangeText={estado.cambiarPassword}
        seguro={!verContrasena}
        tipoContenido={TIPO_CONTENIDO.contrasena}
        testID={TESTID.loginPassword}
        valor={estado.valores.password}
        error={estado.errores.password}
      />
      {estado.errorGeneral !== null ? (
        <Banner
          etiquetaReintentar={estado.reintentable ? t('comun.reintentar') : undefined}
          mensaje={estado.errorGeneral}
          onReintentar={estado.reintentable ? alEnviar : undefined}
          testID={TESTID.loginError}
          tipo={TIPO_BANNER.error}
          titulo={t('auth.errores.titulo')}
        />
      ) : null}
      <Boton
        cargando={estado.enviando}
        deshabilitado={estado.enviando}
        etiqueta={estado.enviando ? t('auth.login.enviando') : t('auth.login.enviar')}
        onPress={alEnviar}
        testID={TESTID.loginEnviar}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  formulario: {
    gap: espacio.md,
  },
});
