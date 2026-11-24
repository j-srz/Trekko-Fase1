import {
  cumpleLongitudPasswordEnBytes,
  PASSWORD_MAX_BYTES,
  PASSWORD_MIN_BYTES,
} from '../register.dto';

describe('Validación de password por bytes UTF-8 (BACK-02 t3)', () => {
  it('rechaza 7 bytes y acepta 8', () => {
    expect(cumpleLongitudPasswordEnBytes('a'.repeat(7))).toBe(false);
    expect(cumpleLongitudPasswordEnBytes('a'.repeat(8))).toBe(true);
  });

  it('acepta 72 bytes y rechaza 73', () => {
    expect(cumpleLongitudPasswordEnBytes('a'.repeat(PASSWORD_MAX_BYTES))).toBe(
      true,
    );
    expect(
      cumpleLongitudPasswordEnBytes('a'.repeat(PASSWORD_MAX_BYTES + 1)),
    ).toBe(false);
  });

  it('cuenta bytes, no caracteres: 36 "ñ" = 72 bytes y 37 = 74', () => {
    expect(cumpleLongitudPasswordEnBytes('ñ'.repeat(36))).toBe(true);
    expect(cumpleLongitudPasswordEnBytes('ñ'.repeat(37))).toBe(false);
  });

  it('rechaza valores que no son texto', () => {
    expect(cumpleLongitudPasswordEnBytes(undefined)).toBe(false);
    expect(cumpleLongitudPasswordEnBytes(12345678)).toBe(false);
  });

  it('el mínimo documentado es 8 bytes', () => {
    expect(PASSWORD_MIN_BYTES).toBe(8);
  });
});
