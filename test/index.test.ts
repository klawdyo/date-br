import { describe, expect, test } from "vitest";
import { DateBR } from "../src/index";


describe('DateBR', () => {
  const tests = [
    { input: '01 de janeiro de 2026', expected: '2026-01-01 00:00:00Z-03:00' },
    { input: '01 de janeiro de 2026 22:00', expected: '2026-01-01 22:00:00Z-03:00' },
    { input: '01 de janeiro de 2026 às 22:00', expected: '2026-01-01 22:00:00Z-03:00' },
    { input: '01 de janeiro de 2026 às 22h', expected: '2026-01-01 22:00:00Z-03:00' },
    { input: '01 de janeiro de 2026 22h', expected: '2026-01-01 22:00:00Z-03:00' },
    { input: '01 de janeiro de 2026 22h30', expected: '2026-01-01 22:30:00Z-03:00' },
    { input: '01 de janeiro de 2026 22:00:00', expected: '2026-01-01 22:00:00Z-03:00' },
    { input: '01/01/2026', expected: '2026-01-01 00:00:00Z-03:00' },
    { input: '01/01/26', expected: '2026-01-01 00:00:00Z-03:00' },
    { input: '01/01/2026 22:00', expected: '2026-01-01 22:00:00Z-03:00' },
    { input: '01/01/26 22:00', expected: '2026-01-01 22:00:00Z-03:00' },
    { input: '01/01/2026 22h', expected: '2026-01-01 22:00:00Z-03:00' },
    { input: '01/01/26 22h', expected: '2026-01-01 22:00:00Z-03:00' },
    { input: '01/01/2026 22h30', expected: '2026-01-01 22:30:00Z-03:00' },
    { input: '01/01/26 22h30', expected: '2026-01-01 22:30:00Z-03:00' },
    { input: '1/jan/2026', expected: '2026-01-01 00:00:00Z-03:00' },
    { input: '01/jan/26', expected: '2026-01-01 00:00:00Z-03:00' },
    { input: '1 jan 2026', expected: '2026-01-01 00:00:00Z-03:00' },
    { input: '01 jan 26', expected: '2026-01-01 00:00:00Z-03:00' },
    { input: '1-jan-2026', expected: '2026-01-01 00:00:00Z-03:00' },
    { input: '01-jan-26', expected: '2026-01-01 00:00:00Z-03:00' },
    { input: '01/fev/25 15h45:30', expected: '2025-02-01 15:45:30Z-03:00' },
  ];
  describe('toString', () => {


    test.each(tests)(`deve converter "%s" corretamente`, ({ input, expected }) => {
      const date = new DateBR(input);
      expect(date.toString()).toBe(expected);
    });
  });
  describe('parse', () => {
    test.each(tests)(`deve parsear "%s" corretamente`, ({ input, expected }) => {
      const date = new DateBR(input);
      expect(date.parse()!.day).toBe('01')
    });

  });
  describe('toDate', () => {
    test.each(tests)(`deve instanciar "%s" corretamente`, ({ input, expected }) => {
      const date = new DateBR(input);
      expect(date.toDate()).toBeDefined()
    });

  });

  describe('normalizeMonth', () => {
    test('normalizeMonth', () => {
      expect(DateBR.normalizeMonth('2')).toBe('02')
      expect(DateBR.normalizeMonth('jan')).toBe('01')
      expect(DateBR.normalizeMonth('janeiro')).toBe('01')
      expect(DateBR.normalizeMonth('JAN')).toBe('01')
      expect(DateBR.normalizeMonth('JANEIRO')).toBe('01')
    })
  })

  describe('normalizeYear', () => {
    test('normalizeYear', () => {
      expect(DateBR.normalizeYear('2026')).toBe('2026')
      expect(DateBR.normalizeYear('26')).toBe('2026')
      expect(DateBR.normalizeYear('82')).toBe('1982')
      expect(DateBR.normalizeYear('1986')).toBe('1986')
    })
  })
});