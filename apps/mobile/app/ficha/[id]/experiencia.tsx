import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { CriterioResena } from '@trekko/contracts';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useConectividad } from '@/core/conectividad/use-conectividad';
import { t, type ClaveCadena } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { SelectorCalificacion } from '@/features/fichas/components/SelectorCalificacion';
import { useExperiencia } from '@/features/fichas/hooks/useExperiencia';
import { useFicha } from '@/features/fichas/hooks/useFicha';
import {
  CRITERIOS_RESENA,
  PASOS_EXPERIENCIA,
  ROLES,
  RUTAS_FICHA,
  TECLADO,
  TESTID,
  TIPO_BANNER,
  VARIANTE,
  prefijoCalificacionCriterio,
  type CriterioResenaSlug,
} from '@/features/fichas/types';
import {
  Banner,
  Boton,
  Campo,
  Cargando,
  EstadoVacio,
  Pantalla,
  ProgresoPasos,
  Tarjeta,
} from '@/shared/ui';

const CLAVES_PASO: Record<(typeof PASOS_EXPERIENCIA)[number], ClaveCadena> = {
  checkin: 'ficha.experiencia.pasos.checkin',
  resena: 'ficha.experiencia.pasos.resena',
  aporte: 'ficha.experiencia.pasos.aporte',
  fin: 'ficha.experiencia.pasos.fin',
};

const CLAVES_CRITERIO: Record<CriterioResenaSlug, ClaveCadena> = {
  precio: 'ficha.experiencia.criterio.precio',
  servicio: 'ficha.experiencia.criterio.servicio',
  accesibilidad: 'ficha.experiencia.criterio.accesibilidad',
};

const PASO_CHECKIN = 0;

/** Flujo «Ya estuve aquí»: check-in, reseña y aporte (online-only). */
export default function PantallaExperiencia() {
  const parametros = useLocalSearchParams<{ id?: string | string[] }>();
  const router = useRouter();
  const id = Array.isArray(parametros.id) ? parametros.id[0] : parametros.id;
  const fichaId = id ?? '';
  const { conectado } = useConectividad();
  const { ficha, cargando, noEncontrada } = useFicha(fichaId);
  const experiencia = useExperiencia(fichaId);

  const [calificacion, setCalificacion] = useState(0);
  const [texto, setTexto] = useState('');
  const [criterios, setCriterios] = useState<Record<CriterioResenaSlug, number>>({
    precio: 0,
    servicio: 0,
    accesibilidad: 0,
  });
  const [duracion, setDuracion] = useState('');
  const [aporteTexto, setAporteTexto] = useState('');

  const pasos = PASOS_EXPERIENCIA.map((paso) => t(CLAVES_PASO[paso]));
  const sinConexion = conectado === false || experiencia.sinRed;

  const publicar = async () => {
    const lista: CriterioResena[] = CRITERIOS_RESENA.filter(
      (slug) => criterios[slug] > 0,
    ).map((slug) => ({ criterioSlug: slug, valor: criterios[slug] }));
    await experiencia.publicarResena(calificacion, texto, lista);
  };

  const enviarAporte = async () => {
    const minutos = Number.parseInt(duracion, 10);
    await experiencia.enviarAporte(
      aporteTexto,
      Number.isNaN(minutos) ? null : minutos,
    );
  };

  const nombre = ficha?.nombre ?? '';

  return (
    <Pantalla conScroll testID={TESTID.experiencia}>
      <Boton
        etiqueta={t('ficha.experiencia.volver')}
        onPress={() => router.back()}
        testID={TESTID.detalleVolver}
        variante={VARIANTE.texto}
      />

      {cargando && ficha === null ? <Cargando /> : null}

      {!cargando && (ficha === null || noEncontrada) ? (
        <EstadoVacio
          mensaje={t('ficha.noEncontradaDetalle')}
          titulo={t('ficha.noEncontrada')}
        />
      ) : null}

      {ficha !== null ? (
        <>
          <View style={estilos.encabezado}>
            <Text allowFontScaling style={estilos.eyebrow}>
              {nombre}
            </Text>
            <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
              {t('ficha.experiencia.titulo')}
            </Text>
            <Text allowFontScaling style={estilos.parrafo}>
              {t('ficha.experiencia.subtitulo')}
            </Text>
          </View>

          <ProgresoPasos actual={experiencia.paso} pasos={pasos} />

          {sinConexion ? (
            <Banner
              mensaje={t('ficha.experiencia.offlineDetalle')}
              testID={TESTID.experienciaOffline}
              tipo={TIPO_BANNER.aviso}
              titulo={t('ficha.experiencia.offlineTitulo')}
            />
          ) : null}

          {experiencia.error !== null ? (
            <Banner
              mensaje={experiencia.error}
              testID={TESTID.experienciaError}
              tipo={TIPO_BANNER.error}
              titulo={t('comun.error')}
            />
          ) : null}

          {experiencia.paso === PASO_CHECKIN ? (
            <Tarjeta>
              <Text allowFontScaling style={estilos.subtitulo}>
                {t('ficha.experiencia.checkinTitulo')}
              </Text>
              <Text allowFontScaling style={estilos.parrafo}>
                {t('ficha.experiencia.checkinDetalle')}
              </Text>
              <Boton
                cargando={experiencia.guardando}
                deshabilitado={conectado === false}
                etiqueta={t('ficha.experiencia.checkinBoton')}
                onPress={() => void experiencia.registrarVisita()}
                testID={TESTID.experienciaCheckin}
              />
            </Tarjeta>
          ) : null}

          {experiencia.paso === 1 ? (
            <>
              <View style={estilos.confirmacion} testID={TESTID.experienciaCheckinEstado}>
                <Text allowFontScaling style={estilos.exito}>
                  {t('ficha.experiencia.checkinHecho')}
                </Text>
              </View>
              <Tarjeta>
                <Text allowFontScaling style={estilos.subtitulo}>
                  {t('ficha.experiencia.resenaTitulo')}
                </Text>
                <Text allowFontScaling style={estilos.parrafo}>
                  {t('ficha.experiencia.resenaDetalle')}
                </Text>
                <SelectorCalificacion
                  etiqueta={t('ficha.experiencia.calificacion')}
                  onCambiar={setCalificacion}
                  prefijo={TESTID.experienciaCalificacion}
                  valor={calificacion}
                />
                <Text allowFontScaling style={estilos.subtitulo}>
                  {t('ficha.experiencia.criterios')}
                </Text>
                {CRITERIOS_RESENA.map((slug) => (
                  <SelectorCalificacion
                    etiqueta={t(CLAVES_CRITERIO[slug])}
                    key={slug}
                    onCambiar={(valor) =>
                      setCriterios((actual) => ({ ...actual, [slug]: valor }))
                    }
                    prefijo={prefijoCalificacionCriterio(slug)}
                    valor={criterios[slug]}
                  />
                ))}
                <Campo
                  ayuda={t('ficha.experiencia.texto')}
                  etiqueta={t('ficha.experiencia.texto')}
                  marcador={t('ficha.experiencia.textoMarcador')}
                  onChangeText={setTexto}
                  testID={TESTID.experienciaTexto}
                  valor={texto}
                />
                <Boton
                  cargando={experiencia.guardando}
                  etiqueta={
                    experiencia.guardando
                      ? t('ficha.experiencia.publicando')
                      : t('ficha.experiencia.publicar')
                  }
                  onPress={() => void publicar()}
                  testID={TESTID.experienciaPublicar}
                />
                <Boton
                  etiqueta={t('ficha.experiencia.omitirResena')}
                  onPress={experiencia.omitirResena}
                  testID={TESTID.experienciaOmitirResena}
                  variante={VARIANTE.texto}
                />
              </Tarjeta>
            </>
          ) : null}

          {experiencia.paso === 2 ? (
            <Tarjeta>
              <Text allowFontScaling style={estilos.subtitulo}>
                {t('ficha.experiencia.aporteTitulo')}
              </Text>
              <Text allowFontScaling style={estilos.parrafo}>
                {t('ficha.experiencia.aporteDetalle')}
              </Text>
              <Campo
                ayuda={t('ficha.experiencia.duracionAyuda')}
                etiqueta={t('ficha.experiencia.duracionReal')}
                onChangeText={setDuracion}
                testID={TESTID.experienciaDuracion}
                tipoTeclado={TECLADO.numero}
                valor={duracion}
              />
              <Campo
                etiqueta={t('ficha.experiencia.aporteTexto')}
                marcador={t('ficha.experiencia.aporteMarcador')}
                onChangeText={setAporteTexto}
                testID={TESTID.experienciaAporteTexto}
                valor={aporteTexto}
              />
              <Boton
                cargando={experiencia.guardando}
                etiqueta={
                  experiencia.guardando
                    ? t('ficha.experiencia.enviando')
                    : t('ficha.experiencia.enviarAporte')
                }
                onPress={() => void enviarAporte()}
                testID={TESTID.experienciaEnviarAporte}
              />
              <Boton
                etiqueta={t('ficha.experiencia.omitirAporte')}
                onPress={experiencia.omitirAporte}
                testID={TESTID.experienciaOmitirAporte}
                variante={VARIANTE.texto}
              />
            </Tarjeta>
          ) : null}

          {experiencia.paso === 3 ? (
            <Tarjeta>
              <View style={estilos.confirmacion} testID={TESTID.experienciaFin}>
                <Text allowFontScaling style={estilos.subtitulo}>
                  {t('ficha.experiencia.finTitulo')}
                </Text>
                <Text allowFontScaling style={estilos.parrafo}>
                  {t('ficha.experiencia.finDetalle')}
                </Text>
                {experiencia.mensajeExito !== null ? (
                  <Text allowFontScaling style={estilos.exito}>
                    {experiencia.mensajeExito}
                  </Text>
                ) : null}
              </View>
              <Boton
                etiqueta={t('ficha.experiencia.verFicha')}
                onPress={() => router.replace(RUTAS_FICHA.detalle(fichaId))}
              />
            </Tarjeta>
          ) : null}
        </>
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  encabezado: {
    gap: espacio.xs,
  },
  eyebrow: {
    ...tipografia.etiqueta,
    color: colores.verdeAventuraTexto,
  },
  titulo: {
    ...tipografia.titulo,
    color: colores.textoPrimario,
  },
  subtitulo: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  parrafo: {
    ...tipografia.cuerpo,
    color: colores.textoPrimario,
  },
  confirmacion: {
    gap: espacio.xs,
    padding: espacio.md,
    borderRadius: 12,
    backgroundColor: colores.verdeSuave,
  },
  exito: {
    ...tipografia.secundario,
    fontWeight: '700',
    color: colores.verdeAventuraTexto,
  },
});
