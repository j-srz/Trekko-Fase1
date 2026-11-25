import { fireEvent, render, screen } from '@testing-library/react-native';

import type { CategoriaPublica, MunicipioPublico } from '@trekko/contracts';

import { cadenas } from '@/core/i18n/es';

import { FormularioItinerario } from '../FormularioItinerario';
import { TESTID, testIdCategoria } from '../../types';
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
    onCambiar: jest.fn(),
    onAlternarInteres: jest.fn(),
    onGenerar: jest.fn(),
    ...parcial,
  };
  await render(<FormularioItinerario {...props} />);
  return { props };
}

describe('FormularioItinerario (FRONT-06)', () => {
  it('valida el municipio y los intereses con chips accesibles', async () => {
    const { props } = await renderFormulario();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Atractivos' }),
    );
    expect(props.onAlternarInteres).toHaveBeenCalledWith('atractivo');
    expect(screen.getByTestId(testIdCategoria('atractivo'))).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Aguascalientes' }),
    );
    expect(props.onCambiar).toHaveBeenCalledWith({ municipioId: 1 });
  });

  it('deshabilita el botón mientras genera', async () => {
    await renderFormulario({ generando: true });

    const boton = screen.getByTestId(TESTID.generar);
    expect(boton.props.accessibilityState).toEqual({
      disabled: true,
      busy: true,
    });
  });

  it('deshabilita el botón si no hay catálogo local', async () => {
    await renderFormulario({ catalogosVacios: true });

    expect(
      screen.getByTestId(TESTID.generar).props.accessibilityState,
    ).toEqual({ disabled: true, busy: false });
    expect(
      screen.getByText(cadenas.itinerarios.validacion.catalogoVacio),
    ).toBeOnTheScreen();
  });

  it('muestra los errores de validación junto al campo', async () => {
    await renderFormulario({
      errores: { fecha: cadenas.itinerarios.validacion.fechaPasada },
    });

    expect(
      screen.getByText(
        `${cadenas.comun.errorDeCampo}: ${cadenas.itinerarios.validacion.fechaPasada}`,
      ),
    ).toBeOnTheScreen();
  });

  it('envía el formulario al pulsar generar', async () => {
    const { props } = await renderFormulario();

    await fireEvent.press(screen.getByTestId(TESTID.generar));
    expect(props.onGenerar).toHaveBeenCalledTimes(1);
  });
});
