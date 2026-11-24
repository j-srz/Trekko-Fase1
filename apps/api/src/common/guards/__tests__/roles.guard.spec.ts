import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Rol } from '@trekko/contracts';
import { RolesGuard } from '../roles.guard';

/** Contexto mínimo: solo lo que RolesGuard consulta. */
function contextoCon(usuario?: { roles: Rol[] }): ExecutionContext {
  return {
    getHandler: () => function manejador(): void {},
    getClass: () => class Controlador {},
    switchToHttp: () => ({
      getRequest: () => ({ user: usuario }),
    }),
  } as unknown as ExecutionContext;
}

function guardiaCon(rolesRequeridos?: Rol[]): RolesGuard {
  const reflector = {
    getAllAndOverride: jest.fn().mockReturnValue(rolesRequeridos),
  } as unknown as Reflector;

  return new RolesGuard(reflector);
}

describe('RolesGuard — jerarquía de 01 §4', () => {
  it('sin @Roles deja pasar a cualquier autenticado', () => {
    expect(guardiaCon().canActivate(contextoCon({ roles: [] }))).toBe(true);
  });

  it('admin ⊇ creador', () => {
    const guardia = guardiaCon([Rol.Creador]);
    expect(guardia.canActivate(contextoCon({ roles: [Rol.Admin] }))).toBe(true);
  });

  it('creador ⊇ explorador', () => {
    const guardia = guardiaCon([Rol.Explorador]);
    expect(guardia.canActivate(contextoCon({ roles: [Rol.Creador] }))).toBe(
      true,
    );
  });

  it('anfitrion ⊇ explorador', () => {
    const guardia = guardiaCon([Rol.Explorador]);
    expect(guardia.canActivate(contextoCon({ roles: [Rol.Anfitrion] }))).toBe(
      true,
    );
  });

  it('institucional NO incluye explorador (solo analítica)', () => {
    const guardia = guardiaCon([Rol.Explorador]);
    expect(
      guardia.canActivate(contextoCon({ roles: [Rol.Institucional] })),
    ).toBe(false);
  });

  it('falla cerrado si no hay usuario en la petición', () => {
    const guardia = guardiaCon([Rol.Explorador]);
    expect(guardia.canActivate(contextoCon())).toBe(false);
  });
});
