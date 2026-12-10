import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useLocalSearchParams, useRouter } from 'expo-router';

import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { FormularioTarifa } from '@/features/prestador/components/FormularioTarifa';
import { textoTarifa } from '@/features/prestador/components/etiquetas';
import { useTarifas } from '@/features/prestador/hooks/useTarifas';
import { tarifaDesde, tarifaVacia } from '@/features/prestador/services/tarifa-form';
import type { DatosTarifaForm } from '@/features/prestador/services/tarifas.service';
import {
  ICONOS,
  ROLES,
  TESTID,
  TIPO_BANNER,
  TONO_INSIGNIA,
  VARIANTE,
} from '@/features/prestador/types';
import {
  Banner,
  Boton,
  Cabecera,
  Cargando,
  EstadoVacio,
  Insignia,
  Pantalla,
  Tarjeta,
} from '@/shared/ui';

/** Tarifas de una ficha: alta, edición y borrado (E-51). */
export default function PantallaTarifasFicha() {
  const router = useRouter();
  const parametros = useLocalSearchParams<{ fichaId?: string | string[] }>();
  const fichaId = Array.isArray(parametros.fichaId)
    ? (parametros.fichaId[0] ?? '')
    : (parametros.fichaId ?? '');
  const {
    ficha,
    tarifas,
    cargando,
    errorCarga,
    noEncontrada,
    guardando,
    eliminando,
    errorGuardar,
    errores,
    guardar,
    eliminar,
    recargar,
  } = useTarifas({ fichaId });
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [borrandoId, setBorrandoId] = useState<string | null>(null);

  const enEdicion =
    editandoId === null
      ? null
      : (tarifas.find((tarifa) => tarifa.id === editandoId) ?? null);

  const guardarTarifa = async (datos: DatosTarifaForm) => {
    const guardada = await guardar(datos, editandoId ?? undefined);
    if (guardada) {
      setEditandoId(null);
      setBorrandoId(null);
      setVersion((actual) => actual + 1);
    }
  };

  const borrar = async (id: string) => {
    if (borrandoId !== id) {
      setBorrandoId(id);
      return;
    }
    const eliminada = await eliminar(id);
    if (eliminada) {
      setBorrandoId(null);
      setVersion((actual) => actual + 1);
    }
  };

  const claveFormularioTarifa = `${editandoId ?? 'nueva'}-${version}`;

  return (
    <Pantalla conScroll>
      <Cabecera onVolver={() => router.back()} titulo={t('prestador.tarifas.titulo')} />

      {errorCarga !== null ? (
        <Banner
          etiquetaReintentar={t('comun.reintentar')}
          mensaje={errorCarga}
          onReintentar={() => void recargar()}
          tipo={TIPO_BANNER.error}
          titulo={t('prestador.errorCargar')}
        />
      ) : null}

      {cargando ? <Cargando mensaje={t('prestador.tarifas.cargando')} /> : null}

      {!cargando && noEncontrada ? (
        <EstadoVacio
          mensaje={t('prestador.errores.noEncontrado')}
          titulo={t('prestador.tarifas.titulo')}
        />
      ) : null}

      {!cargando && ficha !== null ? (
        <>
          <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
            {ficha.nombre}
          </Text>
          <Text allowFontScaling style={estilos.subtitulo}>
            {t('prestador.tarifas.subtitulo')}
          </Text>

          <Tarjeta>
            <Text allowFontScaling style={estilos.ayuda}>
              {t('prestador.tarifas.esBaseAyuda')} {t('prestador.tarifas.baseUnica')}
            </Text>
          </Tarjeta>

          <View style={estilos.lista} testID={TESTID.tarifasLista}>
            {tarifas.length === 0 ? (
              <Text allowFontScaling style={estilos.ayuda}>
                {t('prestador.tarifas.sinTarifas')}
              </Text>
            ) : (
              tarifas.map((tarifa) => (
                <Tarjeta key={tarifa.id}>
                  <View style={estilos.filaTitulo}>
                    <Text allowFontScaling style={estilos.nombre}>
                      {tarifa.nombre}
                    </Text>
                    {tarifa.esBase ? (
                      <Insignia
                        etiqueta={t('prestador.tarifas.baseBadge')}
                        icono={ICONOS.base}
                        testID={TESTID.tarifaBaseBadge}
                        tono={TONO_INSIGNIA.verde}
                      />
                    ) : null}
                  </View>
                  <Text allowFontScaling style={estilos.detalle}>
                    {textoTarifa(tarifa)}
                  </Text>
                  {tarifa.condiciones !== null ? (
                    <Text allowFontScaling style={estilos.detalle}>
                      {tarifa.condiciones}
                    </Text>
                  ) : null}
                  <View style={estilos.acciones}>
                    <Boton
                      etiqueta={t('prestador.tarifas.editar')}
                      onPress={() => setEditandoId(tarifa.id)}
                      variante={VARIANTE.texto}
                    />
                    <Boton
                      cargando={eliminando && borrandoId === tarifa.id}
                      etiqueta={
                        borrandoId === tarifa.id
                          ? t('prestador.tarifas.confirmarEliminar')
                          : t('prestador.tarifas.eliminar')
                      }
                      onPress={() => void borrar(tarifa.id)}
                      variante={VARIANTE.danger}
                    />
                  </View>
                </Tarjeta>
              ))
            )}
          </View>

          <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
            {t('prestador.tarifas.nueva')}
          </Text>
          {editandoId !== null ? null : (
            <Text allowFontScaling style={estilos.ayuda}>
              {t('prestador.tarifas.esBaseAyuda')}
            </Text>
          )}
          <FormularioTarifa
            editando={editandoId !== null}
            error={errorGuardar}
            errores={errores}
            etiquetaGuardando={t('prestador.tarifas.guardando')}
            etiquetaGuardar={t('prestador.tarifas.guardar')}
            guardando={guardando}
            inicial={enEdicion === null ? tarifaVacia() : tarifaDesde(enEdicion)}
            key={claveFormularioTarifa}
            onCancelar={() => setEditandoId(null)}
            onGuardar={(datos) => void guardarTarifa(datos)}
          />
        </>
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  titulo: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  subtitulo: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  ayuda: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  lista: {
    gap: espacio.sm,
  },
  filaTitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacio.sm,
  },
  nombre: {
    ...tipografia.cuerpo,
    fontWeight: '700',
    color: colores.textoPrimario,
    flexShrink: 1,
  },
  detalle: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  acciones: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: espacio.sm,
  },
});
