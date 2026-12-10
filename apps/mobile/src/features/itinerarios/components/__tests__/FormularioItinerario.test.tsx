import { fireEvent, render, screen } from '@testing-library/react-native';

import type { CategoriaPublica, MunicipioPublico } from '@trekko/contracts';

import { cadenas } from '@/core/i18n/es';

import { FormularioItinerario } from '../FormularioItinerario';
import { PASO, TESTID, testIdCategoria } from '../../types';
import { VALORES_INICIALES } from '../../validacion';

const MUNICIPIOS: MunicipioPublico[] = [
  {
    id: 1,
    clave: 'aguascalientes',
    nombre: 'Aguascalientes',
    esPuebloMagico: false,
    centroide: { lat: 21.88, lng: -102.3 },
  },
];

const CATEGORIAS: CategoriaPublica[] = [
  {
    id: 1,
    slug: 'atractivo',
    nombre: 'Atractivos',
    tipoGasto: 'acceso',
    icono: null,
  },
];

async function renderFormulario(parcial: Partial<Parameters<typeof FormularioItinerario>[0]> = {}) {
  const props = {
    valores: { ...VALORES_INICIALES, municipioId: 1, fecha: '2026-12-01' },
    errores: {},
    municipios: MUNICIPIOS,
    categorias: CATEGORIAS,
    cargando: false,
    generando: false,
    catalogosVacios: false,
    paso: PASO.viaje,
    onCambiar: jest.fn(),
    onAlternarInteres: jest.fn(),
    onSiguiente: jest.fn(),
    onIrAPaso: jest.fn(),
    onGenerar: jest.fn(),
    ...parcial,
  };
  await render(<FormularioItinerario {...props} />);
  return { props };
}

describe('FormularioItinerario (asistente UI-01)', () => {
  it('paso 1: elige municipio y avanza con «Continuar»', async () => {
    const { props } = await renderFormulario();

    await fireEvent.press(screen.getByRole('button', { name: 'Aguascalientes' }));
    expect(props.onCambiar).toHaveBeenCalledWith({ municipioId: 1 });

    await fireEvent.press(screen.getByTestId(TESTID.continuar));
    expect(props.onSiguiente).toHaveBeenCalledTimes(1);
  });

  it('paso 2: alterna los intereses', async () => {
    const { props } = await renderFormulario({ paso: PASO.intereses });

    await fireEvent.press(screen.getByRole('button', { name: 'Atractivos' }));
    expect(props.onAlternarInteres).toHaveBeenCalledWith('atractivo');
    expect(screen.getByTestId(testIdCategoria('atractivo'))).toBeOnTheScreen();
  });

  it('paso 2: activa la preferencia de ambiente', async () => {
    const { props } = await renderFormulario({ paso: PASO.intereses });

    await fireEvent.press(
      screen.getByRole('button', {
        name: cadenas.itinerarios.wizard.intereses.aireLibre,
      }),
    );
    expect(props.onCambiar).toHaveBeenCalledWith({ ambiente: 'aire_libre' });
  });

  it('paso 3: muestra el presupuesto y las opciones de hospedaje', async () => {
    await renderFormulario({ paso: PASO.logistica });

    expect(screen.getByTestId(TESTID.presupuesto)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: cadenas.itinerarios.formulario.incluirHospedaje })).toBeOnTheScreen();
  });

  it('paso 3: permite elegir caminando', async () => {
    const { props } = await renderFormulario({ paso: PASO.logistica });

    await fireEvent.press(
      screen.getByRole('button', {
        name: cadenas.itinerarios.wizard.logistica.caminando,
      }),
    );
    expect(props.onCambiar).toHaveBeenCalledWith({
      modoTransporte: 'caminando',
    });
  });

  it('paso 3: permite elegir bicicleta y marca el modo activo', async () => {
    const { props } = await renderFormulario({
      paso: PASO.logistica,
      valores: {
        ...VALORES_INICIALES,
        municipioId: 1,
        fecha: '2026-12-01',
        modoTransporte: 'bicicleta',
      },
    });

    expect(screen.getByTestId('itinerario-modo-bicicleta').props.accessibilityState).toEqual({
      selected: true,
      disabled: false,
    });
    await fireEvent.press(
      screen.getByRole('button', {
        name: cadenas.itinerarios.wizard.logistica.auto,
      }),
    );
    expect(props.onCambiar).toHaveBeenCalledWith({ modoTransporte: 'auto' });
  });

  it('paso 4: deshabilita el botón mientras genera', async () => {
    await renderFormulario({ paso: PASO.resumen, generando: true });

    expect(screen.getByTestId(TESTID.generar).props.accessibilityState).toEqual({
      disabled: true,
      busy: true,
    });
  });

  it('paso 4: deshabilita generar si no hay catálogo local', async () => {
    await renderFormulario({ paso: PASO.resumen, catalogosVacios: true });

    expect(screen.getByTestId(TESTID.generar).props.accessibilityState).toEqual({
      disabled: true,
      busy: false,
    });
    expect(screen.getByText(cadenas.itinerarios.validacion.catalogoVacio)).toBeOnTheScreen();
  });

  it('paso 4: muestra en el resumen el error de un campo de un paso anterior', async () => {
    await renderFormulario({
      paso: PASO.resumen,
      errores: { fecha: cadenas.itinerarios.validacion.fechaPasada },
    });

    expect(
      screen.getByText(
        `${cadenas.comun.errorDeCampo}: ${cadenas.itinerarios.validacion.fechaPasada}`,
      ),
    ).toBeOnTheScreen();
  });

  it('paso 4: «Editar» de una sección vuelve a ese paso', async () => {
    const { props } = await renderFormulario({ paso: PASO.resumen });

    await fireEvent.press(
      screen.getByRole('button', {
        name: `${cadenas.itinerarios.wizard.resumen.editar} ${cadenas.itinerarios.wizard.resumen.intereses}`,
      }),
    );
    expect(props.onIrAPaso).toHaveBeenCalledWith(PASO.intereses);
  });

  it('paso 4: envía el formulario al pulsar generar', async () => {
    const { props } = await renderFormulario({ paso: PASO.resumen });

    await fireEvent.press(screen.getByTestId(TESTID.generar));
    expect(props.onGenerar).toHaveBeenCalledTimes(1);
  });
});
