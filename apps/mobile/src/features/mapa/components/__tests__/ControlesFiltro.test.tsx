import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ComponentProps } from 'react';

import { cadenas } from '@/core/i18n/es';

import {
  crearCategoria,
  crearMunicipio,
} from '../../../../../test/helpers/fakes-catalogo';
import { FILTROS_MAPA_INICIALES, TESTID, testIdCategoria, testIdRadio } from '../../types';
import { ControlesFiltro } from '../ControlesFiltro';

const CATEGORIAS = [
  crearCategoria({ id: 1, slug: 'restaurante', nombre: 'Restaurantes' }),
  crearCategoria({ id: 2, slug: 'atractivo', nombre: 'Atractivos y cultura' }),
];

const MUNICIPIOS = [
  crearMunicipio({ id: 1, nombre: 'Aguascalientes' }),
  crearMunicipio({ id: 2, nombre: 'Calvillo' }),
];

function props(parcial: Partial<ComponentProps<typeof ControlesFiltro>> = {}) {
  return {
    categorias: CATEGORIAS,
    municipios: MUNICIPIOS,
    filtros: FILTROS_MAPA_INICIALES,
    hayUbicacion: false,
    onAlternarCategoria: jest.fn(),
    onCambiarFiltros: jest.fn(),
    onSeleccionarMunicipio: jest.fn(),
    onLimpiar: jest.fn(),
    ...parcial,
  };
}

describe('ControlesFiltro (FRONT-05 tarea 4)', () => {
  it('alterna categorías, «Abierto ahora» y radio', async () => {
    const onAlternarCategoria = jest.fn();
    const onCambiarFiltros = jest.fn();
    await render(
      <ControlesFiltro
        {...props({ onAlternarCategoria, onCambiarFiltros })}
      />,
    );

    await fireEvent.press(screen.getByTestId(testIdCategoria('restaurante')));
    expect(onAlternarCategoria).toHaveBeenCalledWith('restaurante');

    await fireEvent.press(screen.getByTestId(TESTID.filtroAbierto));
    expect(onCambiarFiltros).toHaveBeenCalledWith({ soloAbiertos: true });

    await fireEvent.press(screen.getByTestId(testIdRadio(25000)));
    expect(onCambiarFiltros).toHaveBeenCalledWith({ radioM: 25000 });
  });

  it('sin ubicación no ofrece «Mi ubicación» y sí los municipios', async () => {
    const onSeleccionarMunicipio = jest.fn();
    await render(
      <ControlesFiltro {...props({ onSeleccionarMunicipio })} />,
    );

    expect(screen.queryByText(cadenas.mapa.filtros.miUbicacion)).toBeNull();
    expect(screen.getByText('Aguascalientes')).toBeOnTheScreen();
    expect(screen.getByText('Calvillo')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('mapa-filtro-municipio-2'));
    expect(onSeleccionarMunicipio).toHaveBeenCalledWith(2);
  });

  it('con ubicación permite volver a «Mi ubicación»', async () => {
    const onSeleccionarMunicipio = jest.fn();
    await render(
      <ControlesFiltro
        {...props({
          hayUbicacion: true,
          filtros: { ...FILTROS_MAPA_INICIALES, municipioId: 2 },
          onSeleccionarMunicipio,
        })}
      />,
    );

    await fireEvent.press(screen.getByTestId('mapa-filtro-municipio-mi-ubicacion'));
    expect(onSeleccionarMunicipio).toHaveBeenCalledWith(null);
  });

  it('solo muestra «Limpiar filtros» cuando hay filtros activos', async () => {
    const onLimpiar = jest.fn();
    const { rerender } = await render(
      <ControlesFiltro {...props({ onLimpiar })} />,
    );

    expect(screen.queryByText(cadenas.mapa.filtros.limpiar)).toBeNull();

    await rerender(
      <ControlesFiltro
        {...props({
          filtros: { ...FILTROS_MAPA_INICIALES, soloAbiertos: true },
          onLimpiar,
        })}
      />,
    );

    await fireEvent.press(screen.getByText(cadenas.mapa.filtros.limpiar));
    expect(onLimpiar).toHaveBeenCalledTimes(1);
  });
});
