/**
 * Validación local de la configuración de EAS (FRONT-07, tarea 4).
 *
 * No sustituye un `eas build` real (no hay cuenta ni credenciales en esta
 * máquina), pero impide que los perfiles se rompan o que se cuele un secreto
 * en el repositorio.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

type Perfil = {
  developmentClient?: boolean;
  distribution?: string;
  environment?: string;
  autoIncrement?: boolean;
  android?: { buildType?: string };
  ios?: { simulator?: boolean };
  env?: Record<string, string>;
};

type Eas = {
  cli?: { appVersionSource?: string; version?: string };
  build?: Record<string, Perfil>;
  submit?: Record<string, unknown>;
};

const RAIZ = join(__dirname, '..');
const EAS = JSON.parse(readFileSync(join(RAIZ, 'eas.json'), 'utf8')) as Eas;
const APP_CONFIG = readFileSync(join(RAIZ, 'app.config.ts'), 'utf8');

describe('eas.json (FRONT-07)', () => {
  it('define los tres perfiles exigidos por la spec', () => {
    expect(Object.keys(EAS.build ?? {}).sort()).toEqual([
      'development',
      'preview',
      'production',
    ]);
  });

  it('gestiona las versiones en EAS (appVersionSource remoto)', () => {
    expect(EAS.cli?.appVersionSource).toBe('remote');
  });

  it('usa dev client en development y builds internos instalables en preview', () => {
    expect(EAS.build?.development?.developmentClient).toBe(true);
    expect(EAS.build?.development?.distribution).toBe('internal');
    expect(EAS.build?.preview?.distribution).toBe('internal');
    expect(EAS.build?.preview?.android?.buildType).toBe('apk');
  });

  it('compila production como app bundle y autoincrementa la versión', () => {
    expect(EAS.build?.production?.autoIncrement).toBe(true);
    expect(EAS.build?.production?.android?.buildType).toBe('app-bundle');
    expect(EAS.submit?.production).toBeDefined();
  });

  it('no embebe secretos ni URLs en eas.json', () => {
    for (const perfil of Object.values(EAS.build ?? {})) {
      expect(perfil.env).toBeUndefined();
    }
    expect(JSON.stringify(EAS)).not.toMatch(/GOOGLE_MAPS_API_KEY|EXPO_PUBLIC_API_URL/);
  });

  it('la clave de mapas se lee del entorno y nunca se escribe en app.config.ts', () => {
    expect(APP_CONFIG).toContain('process.env.GOOGLE_MAPS_API_KEY');
    expect(APP_CONFIG).not.toMatch(/AIza[0-9A-Za-z_-]{20,}/);
  });
});
