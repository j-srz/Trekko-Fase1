import Constants from 'expo-constants';
import { StyleSheet, Text, View } from 'react-native';

import { useLocalSearchParams, useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { useSesion } from '@/features/auth/hooks/useSesion';
import { TEMAS_INFO, VARIANTE, type TemaInfo } from '@/features/auth/types';
import {
  Boton,
  Cabecera,
  EstadoVacio,
  Pantalla,
  Tarjeta,
} from '@/shared/ui';

const TITULOS: Record<TemaInfo, string> = {
  [TEMAS_INFO.guardados]: t('perfil.guardados'),
  [TEMAS_INFO.ayuda]: t('perfil.ayuda'),
  [TEMAS_INFO.cuenta]: t('perfil.cuentaInfo'),
  [TEMAS_INFO.acerca]: t('perfil.acercaDe'),
};

function esTema(valor: string | undefined): valor is TemaInfo {
  return Object.values(TEMAS_INFO).includes(valor as TemaInfo);
}

function Fila({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <View style={estilos.fila}>
      <Text allowFontScaling style={estilos.etiqueta}>
        {etiqueta}
      </Text>
      <Text allowFontScaling style={estilos.valor}>
        {valor}
      </Text>
    </View>
  );
}

/**
 * Pantallas informativas de Cuenta (Ayuda, Cuenta e información, Acerca de y
 * Guardados). No tienen endpoint: el contenido es local y, en «Tu cuenta», se
 * alimenta con el usuario real de la sesión (E-05).
 */
export default function PantallaInformacion() {
  const parametros = useLocalSearchParams<{ tema?: string | string[] }>();
  const router = useRouter();
  const { usuario } = useSesion();
  const tema = Array.isArray(parametros.tema) ? parametros.tema[0] : parametros.tema;
  const valido = esTema(tema);
  const titulo = valido ? TITULOS[tema] : t('perfil.informacion.temaDesconocido');

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={() => router.back()} titulo={titulo} />

      {!valido ? (
        <EstadoVacio
          mensaje={t('perfil.informacion.temaDesconocidoDetalle')}
          titulo={t('perfil.informacion.temaDesconocido')}
        />
      ) : null}

      {tema === TEMAS_INFO.guardados ? (
        <Tarjeta>
          <Text allowFontScaling style={estilos.parrafo}>
            {t('perfil.informacion.guardadosDetalle')}
          </Text>
        </Tarjeta>
      ) : null}

      {tema === TEMAS_INFO.ayuda ? (
        <Tarjeta>
          <Text allowFontScaling style={estilos.parrafo}>
            {t('perfil.informacion.ayudaDetalle')}
          </Text>
          <Text allowFontScaling style={estilos.parrafo}>
            {t('perfil.informacion.ayudaOffline')}
          </Text>
        </Tarjeta>
      ) : null}

      {tema === TEMAS_INFO.cuenta ? (
        <Tarjeta>
          <Fila
            etiqueta={t('perfil.informacion.correoTitulo')}
            valor={usuario?.correo ?? t('perfil.informacion.sinDato')}
          />
          <Fila
            etiqueta={t('perfil.informacion.rolesTitulo')}
            valor={
              usuario === null || usuario.roles.length === 0
                ? t('perfil.informacion.sinDato')
                : usuario.roles.join(', ')
            }
          />
          <Fila
            etiqueta={t('perfil.informacion.modoTitulo')}
            valor={usuario?.modoActivo ?? t('perfil.informacion.sinDato')}
          />
          <Fila
            etiqueta={t('perfil.informacion.verificacionTitulo')}
            valor={
              usuario?.perfilVerificado === true
                ? t('perfil.informacion.verificado')
                : t('perfil.informacion.sinVerificar')
            }
          />
          <Text allowFontScaling style={estilos.parrafo}>
            {t('perfil.informacion.cuentaInfoDetalle')}
          </Text>
        </Tarjeta>
      ) : null}

      {tema === TEMAS_INFO.acerca ? (
        <Tarjeta>
          <Fila
            etiqueta={t('perfil.informacion.version')}
            valor={Constants.expoConfig?.version ?? t('perfil.informacion.sinDato')}
          />
          <Text allowFontScaling style={estilos.parrafo}>
            {t('perfil.informacion.acercaDetalle')}
          </Text>
          <Boton
            etiqueta={t('perfil.informacion.avisoPrivacidad')}
            onPress={() => router.push('/aviso-privacidad')}
            variante={VARIANTE.texto}
          />
        </Tarjeta>
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  parrafo: {
    ...tipografia.cuerpo,
    color: colores.textoPrimario,
  },
  fila: {
    gap: espacio.xs,
  },
  etiqueta: {
    ...tipografia.etiqueta,
    color: colores.textoSecundario,
  },
  valor: {
    ...tipografia.cuerpo,
    color: colores.textoPrimario,
  },
});
