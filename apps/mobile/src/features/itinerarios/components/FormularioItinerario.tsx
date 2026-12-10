import type { PropsWithChildren } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { CategoriaPublica, MunicipioPublico } from '@trekko/contracts';

import { useAnuncioAccesible } from '@/core/a11y/use-anuncio';
import { t } from '@/core/i18n/es';
import { colores, espacio, tipografia } from '@/core/theme/tokens';
import { Boton, Campo, Chip, Tarjeta } from '@/shared/ui';

import { etiquetaModo } from '../formato';
import {
  AMBIENTE,
  CAMPOS_POR_PASO,
  MODO_TRANSPORTE,
  PASO,
  ROLES,
  REGION_VIVA,
  TECLADO,
  TESTID,
  testIdCategoria,
  testIdModo,
  testIdMunicipio,
  VARIANTE,
} from '../types';
import type { ErroresFormulario, ValoresFormulario } from '../types';

type Props = {
  valores: ValoresFormulario;
  errores: ErroresFormulario;
  municipios: MunicipioPublico[];
  categorias: CategoriaPublica[];
  cargando: boolean;
  generando: boolean;
  catalogosVacios: boolean;
  /** Paso visible del asistente (1 a 4). */
  paso: number;
  onCambiar: (parcial: Partial<ValoresFormulario>) => void;
  onAlternarInteres: (slug: string) => void;
  onSiguiente: () => void;
  onIrAPaso: (paso: number) => void;
  onGenerar: () => void;
};

const TITULOS = {
  [PASO.viaje]: 'itinerarios.wizard.viaje.titulo',
  [PASO.intereses]: 'itinerarios.wizard.intereses.titulo',
  [PASO.logistica]: 'itinerarios.wizard.logistica.titulo',
  [PASO.resumen]: 'itinerarios.wizard.resumen.titulo',
} as const;

const DETALLES = {
  [PASO.viaje]: 'itinerarios.wizard.viaje.detalle',
  [PASO.intereses]: 'itinerarios.wizard.intereses.detalle',
  [PASO.logistica]: 'itinerarios.wizard.logistica.detalle',
  [PASO.resumen]: 'itinerarios.wizard.resumen.detalle',
} as const;

/** Resumen de una sección para el paso 4, sin literales en JSX. */
function resumenViaje(valores: ValoresFormulario, municipios: MunicipioPublico[]): string {
  const nombre = municipios.find((m) => m.id === valores.municipioId)?.nombre ?? '—';
  return `${nombre} · ${valores.fecha || '—'} · ${valores.duracionHoras || '—'} ${t('itinerarios.unidades.hora')}`;
}

function resumenIntereses(valores: ValoresFormulario, categorias: CategoriaPublica[]): string {
  if (valores.intereses.length === 0) {
    return t('itinerarios.wizard.resumen.todas');
  }
  return categorias
    .filter((categoria) => valores.intereses.includes(categoria.slug))
    .map((categoria) => categoria.nombre)
    .join(', ');
}

function resumenLogistica(valores: ValoresFormulario): string {
  const ambiente =
    valores.ambiente === 'aire_libre'
      ? t('itinerarios.wizard.intereses.aireLibre')
      : valores.ambiente === 'bajo_techo'
        ? t('itinerarios.wizard.intereses.bajoTecho')
        : t('itinerarios.wizard.intereses.combinado');
  const transporte = etiquetaModo(valores.modoTransporte);
  const hospedaje = valores.incluirHospedaje ? t('itinerarios.formulario.incluirHospedaje') : '—';
  return `${valores.presupuestoMxn || '—'} ${t('itinerarios.unidades.pesos')} · ${ambiente} · ${transporte} · ${hospedaje}`;
}

/** Tarjeta de sección con título, opcional ayuda y contenido. */
function Bloque({ titulo, ayuda, children }: PropsWithChildren<{ titulo: string; ayuda?: string }>) {
  return (
    <Tarjeta>
      <Text allowFontScaling style={estilos.tituloBloque}>
        {titulo}
      </Text>
      {ayuda !== undefined ? (
        <Text allowFontScaling style={estilos.ayuda}>
          {ayuda}
        </Text>
      ) : null}
      {children}
    </Tarjeta>
  );
}

/** Resumen de una sección con enlace «Editar» y errores si los hay (paso 4). */
function FilaResumen({
  titulo,
  texto,
  erroresSeccion,
  onEditar,
}: {
  titulo: string;
  texto: string;
  erroresSeccion: string[];
  onEditar: () => void;
}) {
  const etiquetaEditar = `${t('itinerarios.wizard.resumen.editar')} ${titulo}`;

  return (
    <View style={estilos.resumen}>
      <View style={estilos.resumenCabecera}>
        <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.tituloBloque}>
          {titulo}
        </Text>
        <Pressable
          accessibilityLabel={etiquetaEditar}
          accessibilityRole={ROLES.boton}
          onPress={onEditar}
        >
          <Text allowFontScaling style={estilos.enlace}>
            {t('itinerarios.wizard.resumen.editar')}
          </Text>
        </Pressable>
      </View>
      <Text allowFontScaling style={estilos.ayuda}>
        {texto}
      </Text>
      {erroresSeccion.map((mensaje) => (
        <Text
          accessibilityLiveRegion={REGION_VIVA.asertiva}
          allowFontScaling
          key={mensaje}
          style={estilos.error}
        >
          {mensaje}
        </Text>
      ))}
    </View>
  );
}

/**
 * Asistente de E-12 (UI-01): cuatro pasos sobre los mismos campos y validaciones.
 * Viaje (municipio, fecha, duración)  * intereses · Logística (ambiente, transporte, presupuesto, hospedaje,
 * dividir días) · Resumen con «Generar itinerario».
 */
export function FormularioItinerario({
  valores,
  errores,
  municipios,
  categorias,
  cargando,
  generando,
  catalogosVacios,
  paso,
  onCambiar,
  onAlternarInteres,
  onSiguiente,
  onIrAPaso,
  onGenerar,
}: Props) {
  const ayudaTransporte =
    valores.modoTransporte === 'caminando'
      ? t('itinerarios.wizard.logistica.caminandoDetalle')
      : valores.modoTransporte === 'bicicleta'
        ? t('itinerarios.wizard.logistica.bicicletaDetalle')
        : t('itinerarios.wizard.logistica.autoDetalle');
  const ayudaTransporteCompleta = `${ayudaTransporte} ${t('itinerarios.wizard.logistica.ayudaTransporte')}`;

  useAnuncioAccesible(
    catalogosVacios
      ? t('itinerarios.validacion.catalogoVacio')
      : errores.municipioId ?? null,
  );

  const erroresDe = (numeroPaso: number) =>
    (CAMPOS_POR_PASO[numeroPaso] ?? [])
      .map((campo) => errores[campo])
      .filter((mensaje): mensaje is string => mensaje !== undefined)
      .map((mensaje) => `${t('comun.errorDeCampo')}: ${mensaje}`);

  const cabecera = (
    <View style={estilos.encabezado}>
      <Text accessibilityRole={ROLES.encabezado} allowFontScaling style={estilos.titulo}>
        {t(TITULOS[paso as keyof typeof TITULOS] ?? TITULOS[PASO.viaje])}
      </Text>
      <Text allowFontScaling style={estilos.detalle}>
        {t(DETALLES[paso as keyof typeof DETALLES] ?? DETALLES[PASO.viaje])}
      </Text>
    </View>
  );

  const avisoCatalogo = catalogosVacios ? (
    <Text accessibilityLiveRegion={REGION_VIVA.asertiva} allowFontScaling style={estilos.error}>
      {t('itinerarios.validacion.catalogoVacio')}
    </Text>
  ) : null;

  if (paso === PASO.viaje) {
    return (
      <View style={estilos.contenedor} testID={TESTID.formulario}>
        {cabecera}
        {cargando ? (
          <Text allowFontScaling style={estilos.ayuda}>
            {t('comun.cargando')}
          </Text>
        ) : null}
        {avisoCatalogo}
        <Bloque titulo={t('itinerarios.wizard.viaje.como')}>
          <View style={estilos.seccion}>
            <Text allowFontScaling style={estilos.etiqueta}>
              {t('itinerarios.formulario.municipio')}
            </Text>
            <ScrollView
              contentContainerStyle={estilos.chips}
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              {municipios.map((municipio) => (
                <Chip
                  etiqueta={municipio.nombre}
                  key={municipio.id}
                  onPress={() => onCambiar({ municipioId: municipio.id })}
                  seleccionado={valores.municipioId === municipio.id}
                  testID={testIdMunicipio(municipio.id)}
                />
              ))}
            </ScrollView>
            {errores.municipioId !== undefined ? (
              <Text
                accessibilityLiveRegion={REGION_VIVA.asertiva}
                allowFontScaling
                style={estilos.error}
              >
                {errores.municipioId}
              </Text>
            ) : null}
          </View>

          <Campo
            ayuda={t('itinerarios.formulario.fechaAyuda')}
            error={errores.fecha}
            etiqueta={t('itinerarios.formulario.fecha')}
            marcador={t('itinerarios.formulario.fechaMarcador')}
            onChangeText={(fecha) => onCambiar({ fecha })}
            testID={TESTID.fecha}
            valor={valores.fecha}
          />

          <Campo
            ayuda={t('itinerarios.formulario.duracionAyuda')}
            error={errores.duracionHoras}
            etiqueta={t('itinerarios.formulario.duracion')}
            onChangeText={(duracionHoras) => onCambiar({ duracionHoras })}
            testID={TESTID.duracion}
            tipoTeclado={TECLADO.numero}
            valor={valores.duracionHoras}
          />

        </Bloque>

        <Text allowFontScaling style={estilos.ayuda}>
          {t('itinerarios.wizard.viaje.despues')}
        </Text>

        <Boton
          deshabilitado={cargando}
          etiqueta={t('itinerarios.wizard.continuar')}
          onPress={onSiguiente}
          testID={TESTID.continuar}
        />
      </View>
    );
  }

  if (paso === PASO.intereses) {
    return (
      <View style={estilos.contenedor} testID={TESTID.formulario}>
        {cabecera}
        <Bloque
          ayuda={t('itinerarios.formulario.interesesAyuda')}
          titulo={t('itinerarios.wizard.intereses.explorar')}
        >
          <View style={estilos.chipsEnvueltos}>
            {categorias.map((categoria) => (
              <Chip
                etiqueta={categoria.nombre}
                key={categoria.slug}
                onPress={() => onAlternarInteres(categoria.slug)}
                seleccionado={valores.intereses.includes(categoria.slug)}
                testID={testIdCategoria(categoria.slug)}
              />
            ))}
          </View>
        </Bloque>

        <Bloque
          ayuda={t('itinerarios.wizard.intereses.ayudaAmbiente')}
          titulo={t('itinerarios.wizard.intereses.entorno')}
        >
          <View style={estilos.chipsEnvueltos}>
            <Chip
              etiqueta={t('itinerarios.wizard.intereses.combinado')}
              onPress={() => onCambiar({ ambiente: AMBIENTE.combinado })}
              seleccionado={valores.ambiente === AMBIENTE.combinado}
            />
            <Chip
              etiqueta={t('itinerarios.wizard.intereses.aireLibre')}
              onPress={() => onCambiar({ ambiente: AMBIENTE.aireLibre })}
              seleccionado={valores.ambiente === AMBIENTE.aireLibre}
            />
            <Chip
              etiqueta={t('itinerarios.wizard.intereses.bajoTecho')}
              onPress={() => onCambiar({ ambiente: AMBIENTE.bajoTecho })}
              seleccionado={valores.ambiente === AMBIENTE.bajoTecho}
            />
          </View>
        </Bloque>

        <Boton
          etiqueta={t('itinerarios.wizard.continuar')}
          onPress={onSiguiente}
          testID={TESTID.continuar}
        />
      </View>
    );
  }

  if (paso === PASO.logistica) {
    return (
      <View style={estilos.contenedor} testID={TESTID.formulario}>
        {cabecera}
        <Bloque
          ayuda={ayudaTransporteCompleta}
          titulo={t('itinerarios.wizard.logistica.mover')}
        >
          <View style={estilos.chipsEnvueltos}>
            <Chip
              etiqueta={t('itinerarios.wizard.logistica.auto')}
              onPress={() => onCambiar({ modoTransporte: MODO_TRANSPORTE.auto })}
              seleccionado={valores.modoTransporte === MODO_TRANSPORTE.auto}
              testID={testIdModo(MODO_TRANSPORTE.auto)}
            />
            <Chip
              etiqueta={t('itinerarios.wizard.logistica.caminando')}
              onPress={() =>
                onCambiar({ modoTransporte: MODO_TRANSPORTE.caminando })
              }
              seleccionado={valores.modoTransporte === MODO_TRANSPORTE.caminando}
              testID={testIdModo(MODO_TRANSPORTE.caminando)}
            />
            <Chip
              etiqueta={t('itinerarios.wizard.logistica.bicicleta')}
              onPress={() =>
                onCambiar({ modoTransporte: MODO_TRANSPORTE.bicicleta })
              }
              seleccionado={valores.modoTransporte === MODO_TRANSPORTE.bicicleta}
              testID={testIdModo(MODO_TRANSPORTE.bicicleta)}
            />
          </View>
        </Bloque>

        <Bloque titulo={t('itinerarios.wizard.logistica.presupuesto')}>
          <Campo
            ayuda={t('itinerarios.formulario.presupuestoAyuda')}
            error={errores.presupuestoMxn}
            etiqueta={t('itinerarios.formulario.presupuesto')}
            onChangeText={(presupuestoMxn) => onCambiar({ presupuestoMxn })}
            testID={TESTID.presupuesto}
            tipoTeclado={TECLADO.decimal}
            valor={valores.presupuestoMxn}
          />
        </Bloque>

        <Bloque titulo={t('itinerarios.wizard.logistica.opciones')}>
          <View style={estilos.opciones}>
            <Chip
              etiqueta={t('itinerarios.formulario.incluirHospedaje')}
              onPress={() => onCambiar({ incluirHospedaje: !valores.incluirHospedaje })}
              seleccionado={valores.incluirHospedaje}
            />
            <Chip
              etiqueta={t('itinerarios.formulario.dividirDias')}
              onPress={() => onCambiar({ permitirDividirDias: !valores.permitirDividirDias })}
              seleccionado={valores.permitirDividirDias}
            />
          </View>
        </Bloque>

        <Boton
          etiqueta={t('itinerarios.wizard.logistica.revisar')}
          onPress={onSiguiente}
          testID={TESTID.continuar}
        />
      </View>
    );
  }

  return (
    <View style={estilos.contenedor} testID={TESTID.formulario}>
      {cabecera}
      <Tarjeta>
        <FilaResumen
          erroresSeccion={erroresDe(PASO.viaje)}
          onEditar={() => onIrAPaso(PASO.viaje)}
          texto={resumenViaje(valores, municipios)}
          titulo={t('itinerarios.wizard.resumen.viaje')}
        />
        <FilaResumen
          erroresSeccion={erroresDe(PASO.intereses)}
          onEditar={() => onIrAPaso(PASO.intereses)}
          texto={resumenIntereses(valores, categorias)}
          titulo={t('itinerarios.wizard.resumen.intereses')}
        />
        <FilaResumen
          erroresSeccion={erroresDe(PASO.logistica)}
          onEditar={() => onIrAPaso(PASO.logistica)}
          texto={resumenLogistica(valores)}
          titulo={t('itinerarios.wizard.resumen.logistica')}
        />
      </Tarjeta>

      {avisoCatalogo}
      <Text allowFontScaling style={estilos.ayuda}>
        {t('itinerarios.wizard.resumen.nota')}
      </Text>

      <Boton
        cargando={generando}
        deshabilitado={catalogosVacios || cargando}
        etiqueta={
          generando
            ? t('itinerarios.formulario.generando')
            : t('itinerarios.wizard.resumen.generar')
        }
        onPress={onGenerar}
        testID={TESTID.generar}
        variante={VARIANTE.primario}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.md,
  },
  encabezado: {
    gap: espacio.xs,
  },
  titulo: {
    ...tipografia.titulo,
    color: colores.textoPrimario,
  },
  detalle: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  tituloBloque: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  mensaje: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  seccion: {
    gap: espacio.xs,
  },
  /** *Eyebrow* de sección en versalitas (DESIGN.md §3). */
  etiqueta: {
    ...tipografia.etiqueta,
    color: colores.textoSecundario,
  },
  ayuda: {
    ...tipografia.pie,
    color: colores.textoSecundario,
  },
  chips: {
    gap: espacio.xs,
    paddingVertical: espacio.xs,
  },
  chipsEnvueltos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacio.xs,
  },
  opciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacio.xs,
  },
  resumen: {
    gap: espacio.xs,
    paddingVertical: espacio.sm,
  },
  resumenCabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  enlace: {
    ...tipografia.secundario,
    fontWeight: '600',
    color: colores.verdeAventuraTexto,
  },
  error: {
    ...tipografia.secundario,
    color: colores.errorTexto,
  },
});
