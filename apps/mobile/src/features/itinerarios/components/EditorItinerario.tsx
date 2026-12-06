import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { ItinerarioPropuesta } from '@trekko/contracts';

import { t } from '@/core/i18n/es';
import { colores, espacio, radio, tipografia } from '@/core/theme/tokens';
import { Boton, Cabecera, Icono, Insignia, Tarjeta } from '@/shared/ui';

import { textoLlegada } from '../formato';
import { claveParada, ICONOS, TESTID, testIdSugerenciaParada, VARIANTE, type SugerenciaParada } from '../types';

/** Parada editable del itinerario guardado (solo estado de la pantalla). */
export interface ParadaEditable {
  clave: string;
  dia: number;
  poiId: string;
  nombre: string;
  horaLlegada: string;
}

type PasoEdicion = 'lista' | 'confirmar' | 'libre' | 'sugerencias' | 'revisar';

/** Paradas del itinerario aplanadas, con su clave estable. */
export function paradasEditables(propuesta: ItinerarioPropuesta): ParadaEditable[] {
  return propuesta.dias.flatMap((dia) =>
    dia.paradas.map((parada) => ({
      clave: claveParada(dia.dia, parada.orden, parada.poiId),
      dia: dia.dia,
      poiId: parada.poiId,
      nombre: parada.nombre,
      horaLlegada: parada.horaLlegada,
    })),
  );
}

function etiquetaDia(dia: number): string {
  return `${t('itinerarios.parada.dia')} ${dia}`;
}

/** Línea de una parada: día y hora de llegada. */
function resumenParada(parada: ParadaEditable): string {
  return `${etiquetaDia(parada.dia)} · ${textoLlegada(parada.horaLlegada)}`;
}

function filaParada(parada: ParadaEditable): string {
  return `${textoLlegada(parada.horaLlegada)} · ${parada.nombre}`;
}

function filaReemplazo(hueco: ParadaEditable, nombre: string): string {
  return `${textoLlegada(hueco.horaLlegada)} · ${nombre}`;
}

function agrupaPorDia(paradas: ParadaEditable[]): [number, ParadaEditable[]][] {
  const mapa = new Map<number, ParadaEditable[]>();
  paradas.forEach((parada) => {
    mapa.set(parada.dia, [...(mapa.get(parada.dia) ?? []), parada]);
  });
  return [...mapa.entries()].sort(([a], [b]) => a - b);
}

type Props = {
  paradasIniciales: ParadaEditable[];
  /** Alternativas reales del catálogo local para el horario libre. */
  sugerencias: SugerenciaParada[];
  cargandoSugerencias?: boolean;
  onVolver: () => void;
};

/**
 * Edición de paradas (UI-01, Edición 01–05). Los cambios viven solo en esta
 * pantalla: no hay endpoint de edición en E-14, así que «Guardar cambios» queda
 * deshabilitado.
 */
export function EditorItinerario({
  paradasIniciales,
  sugerencias,
  cargandoSugerencias = false,
  onVolver,
}: Props) {
  const [paso, setPaso] = useState<PasoEdicion>('lista');
  const [paradas, setParadas] = useState<ParadaEditable[]>(paradasIniciales);
  const [seleccion, setSeleccion] = useState<ParadaEditable | null>(null);
  const [hueco, setHueco] = useState<ParadaEditable | null>(null);
  const [reemplazo, setReemplazo] = useState<SugerenciaParada | null>(null);

  const volver = () => {
    if (paso === 'lista') {
      onVolver();
      return;
    }
    setPaso('lista');
  };

  const quitar = (parada: ParadaEditable) => {
    setSeleccion(parada);
    setPaso('confirmar');
  };

  const confirmarQuitar = () => {
    if (seleccion === null) {
      return;
    }
    setParadas((actuales) => actuales.filter((parada) => parada.clave !== seleccion.clave));
    setHueco(seleccion);
    setSeleccion(null);
    setPaso('libre');
  };

  const dejarLibre = () => {
    setHueco(null);
    setReemplazo(null);
    setPaso('lista');
  };

  const elegir = (sugerencia: SugerenciaParada) => {
    setReemplazo(sugerencia);
    setPaso('revisar');
  };

  const bloqueHueco = (titulo: string, parada: ParadaEditable | null) =>
    parada === null ? null : (
      <Tarjeta>
        <Text allowFontScaling style={estilos.tituloBloque}>
          {titulo}
        </Text>
        <Text allowFontScaling style={estilos.detalle}>
          {resumenParada(parada)}
        </Text>
        <Text allowFontScaling style={estilos.detalle}>
          {parada.nombre}
        </Text>
      </Tarjeta>
    );

  if (paso === 'lista') {
    return (
      <View style={estilos.contenedor}>
        <Cabecera
          eyebrow={t('itinerarios.edicion.paso1Eyebrow')}
          onVolver={volver}
          titulo={t('itinerarios.edicion.paso1Titulo')}
        />
        <Text allowFontScaling style={estilos.detalle}>
          {t('itinerarios.edicion.paso1Detalle')}
        </Text>

        {agrupaPorDia(paradas).map(([dia, lista]) => (
          <Tarjeta key={dia}>
            <Insignia etiqueta={etiquetaDia(dia)} tono={TONO_OSCURO} />
            {lista.map((parada) => (
              <View key={parada.clave} style={estilos.filaParada}>
                <View style={estilos.textoParada}>
                  <Text allowFontScaling style={estilos.pie}>
                    {textoLlegada(parada.horaLlegada)}
                  </Text>
                  <Text allowFontScaling style={estilos.cuerpo}>
                    {parada.nombre}
                  </Text>
                </View>
                <Boton
                  etiqueta={t('itinerarios.edicion.quitar')}
                  onPress={() => quitar(parada)}
                  testID={TESTID.edicionQuitar}
                  variante={VARIANTE.danger}
                />
              </View>
            ))}
          </Tarjeta>
        ))}

        <View style={estilos.aviso}>
          <Icono color={colores.textoSecundario} name={ICONOS.editar} size={16} />
          <Text allowFontScaling style={estilos.pie}>
            {t('itinerarios.edicion.avisoCambios')}
          </Text>
        </View>

        <Boton
          etiqueta={t('itinerarios.edicion.volverRevision')}
          onPress={onVolver}
          variante={VARIANTE.secundario}
        />
      </View>
    );
  }

  if (paso === 'confirmar') {
    return (
      <View style={estilos.contenedor}>
        <Cabecera
          eyebrow={t('itinerarios.edicion.confirmarEyebrow')}
          onVolver={volver}
          titulo={t('itinerarios.edicion.confirmarTitulo')}
        />
        <Text allowFontScaling style={estilos.detalle}>
          {t('itinerarios.edicion.confirmarDetalle')}
        </Text>
        {seleccion !== null ? (
          <View style={estilos.tarjetaQuitar}>
            <Text allowFontScaling style={estilos.quitarTitulo}>
              {seleccion.nombre}
            </Text>
            <Text allowFontScaling style={estilos.quitarDetalle}>
              {resumenParada(seleccion)}
            </Text>
          </View>
        ) : null}
        <View style={estilos.aviso}>
          <Icono color={colores.textoSecundario} name={ICONOS.alternativas} size={16} />
          <Text allowFontScaling style={estilos.pie}>
            {t('itinerarios.edicion.avisoReemplazo')}
          </Text>
        </View>
        <View style={estilos.fila}>
          <Boton
            etiqueta={t('itinerarios.edicion.cancelar')}
            onPress={volver}
            variante={VARIANTE.secundario}
          />
          <Boton
            etiqueta={t('itinerarios.edicion.quitarParada')}
            onPress={confirmarQuitar}
            testID={TESTID.edicionConfirmar}
            variante={VARIANTE.danger}
          />
        </View>
      </View>
    );
  }

  if (paso === 'libre') {
    return (
      <View style={estilos.contenedor}>
        <Cabecera
          eyebrow={t('itinerarios.edicion.libreEyebrow')}
          onVolver={volver}
          titulo={t('itinerarios.edicion.libreTitulo')}
        />
        <Text allowFontScaling style={estilos.detalle}>
          {t('itinerarios.edicion.libreDetalle')}
        </Text>
        {bloqueHueco(t('itinerarios.edicion.horarioDisponible'), hueco)}
        <Text allowFontScaling style={estilos.pie}>
          {t('itinerarios.edicion.parada')}
        </Text>
        <Boton
          etiqueta={t('itinerarios.edicion.buscarSugerencias')}
          onPress={() => setPaso('sugerencias')}
          variante={VARIANTE.primario}
        />
        <Boton
          etiqueta={t('itinerarios.edicion.dejarLibre')}
          onPress={dejarLibre}
          variante={VARIANTE.secundario}
        />
      </View>
    );
  }

  if (paso === 'sugerencias') {
    return (
      <View style={estilos.contenedor}>
        <Cabecera
          eyebrow={t('itinerarios.edicion.sugerenciasEyebrow')}
          onVolver={volver}
          titulo={t('itinerarios.edicion.sugerenciasTitulo')}
        />
        <Text allowFontScaling style={estilos.detalle}>
          {t('itinerarios.edicion.sugerenciasDetalle')}
        </Text>
        {bloqueHueco(t('itinerarios.edicion.horarioDisponible'), hueco)}
        {cargandoSugerencias ? (
          <Text allowFontScaling style={estilos.pie}>
            {t('comun.cargando')}
          </Text>
        ) : null}
        {!cargandoSugerencias && sugerencias.length === 0 ? (
          <Text allowFontScaling style={estilos.detalle}>
            {t('itinerarios.edicion.sinSugerencias')}
          </Text>
        ) : null}
        {sugerencias.map((sugerencia) => (
          <Tarjeta key={sugerencia.poiId}>
            <Insignia
              etiqueta={
                sugerencia.recomendada
                  ? t('itinerarios.edicion.recomendada')
                  : t('itinerarios.edicion.alternativa')
              }
              tono={sugerencia.recomendada ? TONO_VERDE : TONO_NEUTRO}
            />
            <Text allowFontScaling style={estilos.tituloBloque}>
              {sugerencia.nombre}
            </Text>
            <Text allowFontScaling style={estilos.pie}>
              {sugerencia.detalle}
            </Text>
            <Text allowFontScaling style={estilos.cuerpo}>
              {sugerencia.descripcion}
            </Text>
            <Boton
              etiqueta={
                sugerencia.recomendada
                  ? t('itinerarios.edicion.agregarRecomendada')
                  : t('itinerarios.edicion.elegirParada')
              }
              onPress={() => elegir(sugerencia)}
              testID={testIdSugerenciaParada(sugerencia.poiId)}
              variante={sugerencia.recomendada ? VARIANTE.primario : VARIANTE.secundario}
            />
          </Tarjeta>
        ))}
        <Text allowFontScaling style={estilos.pie}>
          {t('itinerarios.edicion.duracionesOrientativas')}
        </Text>
      </View>
    );
  }

  return (
    <View style={estilos.contenedor}>
      <Cabecera
        eyebrow={t('itinerarios.edicion.revisarEyebrow')}
        onVolver={volver}
        titulo={t('itinerarios.edicion.revisarTitulo')}
      />
      {agrupaPorDia(paradas).map(([dia, lista]) => (
        <Tarjeta key={dia}>
          <Insignia etiqueta={etiquetaDia(dia)} tono={TONO_OSCURO} />
          {lista.map((parada) => (
            <Text allowFontScaling key={parada.clave} style={estilos.cuerpo}>
              {filaParada(parada)}
            </Text>
          ))}
          {reemplazo !== null && hueco !== null && hueco.dia === dia ? (
            <Text allowFontScaling style={estilos.cuerpo}>
              {filaReemplazo(hueco, reemplazo.nombre)}
            </Text>
          ) : null}
        </Tarjeta>
      ))}
      <View style={estilos.aviso}>
        <Icono color={colores.textoSecundario} name={ICONOS.editar} size={16} />
        <Text allowFontScaling style={estilos.pie}>
          {t('itinerarios.edicion.guardarCambiosAviso')}
        </Text>
      </View>
      {/* La edición de E-14 no tiene `PATCH /itinerarios/:id`: los cambios
          viven en esta pantalla y el guardado queda deshabilitado (UI-01-06). */}
      <Boton
        deshabilitado
        etiqueta={t('itinerarios.edicion.guardarCambios')}
        onPress={() => undefined}
        testID={TESTID.edicionGuardar}
      />
    </View>
  );
}

const TONO_OSCURO = 'oscuro' as const;
const TONO_VERDE = 'verde' as const;
const TONO_NEUTRO = 'neutro' as const;

const estilos = StyleSheet.create({
  contenedor: {
    gap: espacio.md,
  },
  detalle: {
    ...tipografia.secundario,
    color: colores.textoSecundario,
  },
  tituloBloque: {
    ...tipografia.subtitulo,
    color: colores.textoPrimario,
  },
  cuerpo: {
    ...tipografia.cuerpo,
    color: colores.textoPrimario,
  },
  pie: {
    ...tipografia.pie,
    color: colores.textoSecundario,
  },
  filaParada: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacio.sm,
  },
  textoParada: {
    flex: 1,
    gap: espacio.xs,
  },
  fila: {
    flexDirection: 'row',
    gap: espacio.sm,
  },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.xs,
    padding: espacio.sm,
    borderRadius: radio.boton,
    backgroundColor: colores.superficieSuave,
  },
  tarjetaQuitar: {
    gap: espacio.xs,
    padding: espacio.md,
    borderRadius: radio.tarjeta,
    backgroundColor: colores.errorFondo,
  },
  quitarTitulo: {
    ...tipografia.subtitulo,
    color: colores.errorTexto,
  },
  quitarDetalle: {
    ...tipografia.secundario,
    color: colores.errorTexto,
  },
});
