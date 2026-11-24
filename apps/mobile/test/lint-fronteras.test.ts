import { spawnSync } from 'node:child_process';
import path from 'node:path';

/**
 * Prueba de las reglas de frontera (FRONT-01 tarea 6): el lint debe RECHAZAR
 * imports prohibidos en pantallas/componentes y ACEPTARLOS en services y core.
 * Se ejecuta el CLI real para probar la configuración efectiva.
 */
const RAIZ = path.resolve(__dirname, '..');
const BIN_ESLINT = path.join(
  path.dirname(path.dirname(require.resolve('eslint'))),
  'bin',
  'eslint.js',
);

const TIEMPO_MAXIMO = 120_000;
jest.setTimeout(TIEMPO_MAXIMO);

function lint(archivo: string, codigo: string): { estado: number; salida: string } {
  const resultado = spawnSync(
    process.execPath,
    [BIN_ESLINT, '--stdin', '--stdin-filename', archivo],
    { cwd: RAIZ, input: codigo, encoding: 'utf8' },
  );

  return {
    estado: resultado.status ?? -1,
    salida: `${resultado.stdout ?? ''}${resultado.stderr ?? ''}`,
  };
}

const importAxios = "import axios from 'axios';\nexport const peticion = () => axios.get('/x');\n";

describe('reglas de frontera del móvil', () => {
  it('rechaza axios en un componente de feature', () => {
    const { salida } = lint('src/features/inicio/components/prueba.tsx', importAxios);

    expect(salida).toContain('no-restricted-imports');
  });

  it('rechaza axios en una pantalla de la app', () => {
    const { salida } = lint(
      'app/inicio-temporal.tsx',
      "import axios from 'axios';\nexport default function P() {\n  return null;\n}\n",
    );

    expect(salida).toContain('no-restricted-imports');
  });

  it('rechaza el cliente API en una pantalla', () => {
    const { salida } = lint(
      'app/inicio-temporal.tsx',
      "import { cliente } from '@/core/api/cliente';\nexport const obtener = () => cliente;\n",
    );

    expect(salida).toContain('no-restricted-imports');
  });

  it('rechaza WatermelonDB en un componente compartido', () => {
    const { salida } = lint(
      'src/shared/ui/temporal.tsx',
      "import { database } from '@nozbe/watermelondb';\nexport const db = database;\n",
    );

    expect(salida).toContain('no-restricted-imports');
  });

  it('rechaza el cliente API en un hook (solo services y core pueden)', () => {
    const { salida } = lint(
      'src/features/inicio/hooks/use-temporal.ts',
      "import { cliente } from '@/core/api/cliente';\nexport const usar = () => cliente;\n",
    );

    expect(salida).toContain('no-restricted-imports');
  });

  it('acepta un import permitido en un service', () => {
    const { estado, salida } = lint(
      'src/features/inicio/services/temporal.ts',
      "import { colores } from '@/core/theme/tokens';\nexport const color = colores.azulProfundo;\n",
    );

    expect(estado).toBe(0);
    expect(salida).not.toContain('no-restricted-imports');
  });

  it('rechaza texto literal en pantallas (i18n obligatorio)', () => {
    const { salida } = lint(
      'app/inicio-temporal.tsx',
      'export default function P() {\n  return <Text>Hola</Text>;\n}\n',
    );

    expect(salida).toContain('jsx-no-literals');
  });
});
