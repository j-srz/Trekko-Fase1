/**
 * Tarifas por ficha (E-51). Solo puede existir una tarifa base por ficha: el
 * API responde `409 OPERACION_DUPLICADA`; el servicio lo deja subir para que la
 * pantalla muestre el mensaje accionable de `describirError`.
 */
import type {
  ActualizarTarifaPeticion,
  CrearTarifaPeticion,
  FichaDetalle,
  Tarifa,
  TipoPersonaTarifa,
  UnidadPrecio,
} from '@trekko/contracts';

import { clienteApi } from '@/core/api';

import { esNoEncontrado } from './errores-prestador';
import { aNumero, textoOpcional } from './formulario';
import { rutaFicha, rutaTarifa, rutaTarifasDeFicha } from './rutas-api';
import type { PuertoClientePrestador } from './prestador.service';

export interface DatosTarifaForm {
  nombre: string;
  tipoPersona: TipoPersonaTarifa;
  precio: string;
  unidad: UnidadPrecio;
  condiciones: string;
  vigenciaInicio: string;
  vigenciaFin: string;
  esBase: boolean;
}

export type ErrorTarifa = 'nombre' | 'precio' | 'vigencia';

export type ErroresTarifa = Partial<Record<ErrorTarifa, string>>;

export interface DependenciasTarifas {
  cliente: PuertoClientePrestador;
}

export interface ServicioTarifas {
  obtenerFicha(fichaId: string): Promise<FichaDetalle | null>;
  listar(fichaId: string): Promise<Tarifa[]>;
  validar(datos: DatosTarifaForm): ErroresTarifa;
  crear(fichaId: string, datos: DatosTarifaForm): Promise<Tarifa>;
  actualizar(id: string, datos: DatosTarifaForm): Promise<Tarifa>;
  eliminar(id: string): Promise<void>;
}

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

function aPeticion(datos: DatosTarifaForm): CrearTarifaPeticion {
  const precio = aNumero(datos.precio);
  const cuerpo: CrearTarifaPeticion = {
    nombre: datos.nombre.trim(),
    tipoPersona: datos.tipoPersona,
    precio: precio === null || Number.isNaN(precio) ? 0 : precio,
    moneda: 'MXN',
    unidad: datos.unidad,
    esBase: datos.esBase,
  };
  const condiciones = textoOpcional(datos.condiciones);
  const inicio = textoOpcional(datos.vigenciaInicio);
  const fin = textoOpcional(datos.vigenciaFin);
  if (condiciones !== undefined) cuerpo.condiciones = condiciones;
  if (inicio !== undefined) cuerpo.vigenciaInicio = inicio;
  if (fin !== undefined) cuerpo.vigenciaFin = fin;
  return cuerpo;
}

export class TarifasService implements ServicioTarifas {
  constructor(
    private readonly deps: DependenciasTarifas = dependenciasPorDefecto,
  ) {}

  async obtenerFicha(fichaId: string): Promise<FichaDetalle | null> {
    try {
      return await this.deps.cliente.get<FichaDetalle>(rutaFicha(fichaId));
    } catch (error) {
      if (esNoEncontrado(error)) {
        return null;
      }
      throw error;
    }
  }

  listar(fichaId: string): Promise<Tarifa[]> {
    return this.deps.cliente.get<Tarifa[]>(rutaTarifasDeFicha(fichaId));
  }

  validar(datos: DatosTarifaForm): ErroresTarifa {
    const errores: ErroresTarifa = {};
    if (datos.nombre.trim().length === 0) {
      errores.nombre = 'nombre';
    }
    const precio = aNumero(datos.precio);
    if (precio === null || Number.isNaN(precio) || precio < 0) {
      errores.precio = 'precio';
    }
    const inicio = textoOpcional(datos.vigenciaInicio);
    const fin = textoOpcional(datos.vigenciaFin);
    if (
      (inicio !== undefined && !FECHA.test(inicio)) ||
      (fin !== undefined && !FECHA.test(fin))
    ) {
      errores.vigencia = 'vigencia';
    }
    return errores;
  }

  crear(fichaId: string, datos: DatosTarifaForm): Promise<Tarifa> {
    return this.deps.cliente.post<Tarifa>(
      rutaTarifasDeFicha(fichaId),
      aPeticion(datos),
    );
  }

  actualizar(id: string, datos: DatosTarifaForm): Promise<Tarifa> {
    const cuerpo: ActualizarTarifaPeticion = aPeticion(datos);
    return this.deps.cliente.patch<Tarifa>(rutaTarifa(id), cuerpo);
  }

  async eliminar(id: string): Promise<void> {
    await this.deps.cliente.delete<void>(rutaTarifa(id));
  }
}

const dependenciasPorDefecto: DependenciasTarifas = {
  cliente: clienteApi,
};

export const tarifasService = new TarifasService();
