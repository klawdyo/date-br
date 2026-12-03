import { describe, expect, test } from 'vitest';
import { DateBR, DateBRError, InvalidDateException, InvalidTimezoneException } from '../src/index';

describe('DateBR', () => {
  // Formatos de texto aceitos e a data ISO esperada no fuso padrão (America/Sao_Paulo)
  describe('constructor com string', () => {
    const tests = [
      { input: '01 de janeiro de 2026', expected: '2026-01-01T00:00:00-03:00' },
      { input: '01 de janeiro de 2026 22:00', expected: '2026-01-01T22:00:00-03:00' },
      { input: '01 de janeiro de 2026 às 22:00', expected: '2026-01-01T22:00:00-03:00' },
      { input: '01 de janeiro de 2026 às 22h', expected: '2026-01-01T22:00:00-03:00' },
      { input: '01 de janeiro de 2026 as 22h', expected: '2026-01-01T22:00:00-03:00' },
      { input: '01 de janeiro de 2026, 22h', expected: '2026-01-01T22:00:00-03:00' },
      { input: '01 de janeiro de 2026 22h', expected: '2026-01-01T22:00:00-03:00' },
      { input: '01 de janeiro de 2026 22h30', expected: '2026-01-01T22:30:00-03:00' },
      { input: '01 de janeiro de 2026 22:00:00', expected: '2026-01-01T22:00:00-03:00' },
      { input: '01/01/2026', expected: '2026-01-01T00:00:00-03:00' },
      { input: '01/01/26', expected: '2026-01-01T00:00:00-03:00' },
      { input: '01/01/2026 22:00', expected: '2026-01-01T22:00:00-03:00' },
      { input: '01/01/26 22:00', expected: '2026-01-01T22:00:00-03:00' },
      { input: '01/01/2026 22h', expected: '2026-01-01T22:00:00-03:00' },
      { input: '01/01/26 22h', expected: '2026-01-01T22:00:00-03:00' },
      { input: '01/01/2026 22h30', expected: '2026-01-01T22:30:00-03:00' },
      { input: '01/01/26 22h30', expected: '2026-01-01T22:30:00-03:00' },
      { input: '1/jan/2026', expected: '2026-01-01T00:00:00-03:00' },
      { input: '01/jan/26', expected: '2026-01-01T00:00:00-03:00' },
      { input: '1 jan 2026', expected: '2026-01-01T00:00:00-03:00' },
      { input: '01 jan 26', expected: '2026-01-01T00:00:00-03:00' },
      { input: '1-jan-2026', expected: '2026-01-01T00:00:00-03:00' },
      { input: '01-jan-26', expected: '2026-01-01T00:00:00-03:00' },
      { input: '23/fev/25 15h45:30', expected: '2025-02-23T15:45:30-03:00' },
      { input: '1 de março de 2026', expected: '2026-03-01T00:00:00-03:00' },
      { input: '1 de marco de 2026', expected: '2026-03-01T00:00:00-03:00' },
      { input: '1/jan./2026', expected: '2026-01-01T00:00:00-03:00' },
      { input: '29/02/2024', expected: '2024-02-29T00:00:00-03:00' },
      { input: '  01/01/2026  ', expected: '2026-01-01T00:00:00-03:00' },
    ];

    test.each(tests)('deve converter "$input"', ({ input, expected }) => {
      // O toString devolve a ISO com o fuso de entrada
      expect(new DateBR(input).toString()).toBe(expected);
    });
  });

  // Entradas que devem lançar InvalidDateException (regressão dos bugs da 0.0.x)
  describe('datas inválidas', () => {
    const invalid = [
      '2026-01-01', // ISO não é formato brasileiro
      'xx 01/01/2026 yy', // texto em volta
      '32/01/2026', // dia inexistente
      '01/13/2026', // mês inexistente
      '00/01/2026', // dia zero
      '31/02/2026', // fevereiro não tem 31
      '29/02/2025', // 2025 não é bissexto
      '31/04/2026', // abril tem 30 dias
      '1 de marcos de 2026', // nome de mês inventado
      '01/01/2026 24h', // hora fora do limite
      '01/01/2026 22:60', // minuto fora do limite
      '01/01/2026 22:00:60', // segundo fora do limite
      '', // vazio
    ];

    test.each(invalid)('deve rejeitar "%s"', (input) => {
      // Todos os casos lançam o erro específico
      expect(() => new DateBR(input)).toThrow(InvalidDateException);
    });

    test('o erro herda de DateBRError e tem mensagem em português', () => {
      // Captura o erro para inspecionar
      try {
        new DateBR('31/02/2026');
        expect.unreachable();
      } catch (error) {
        expect(error).toBeInstanceOf(DateBRError);
        expect((error as Error).message).toBe('Data inválida');
      }
    });
  });

  // O valor central é um Date e é imutável
  describe('value', () => {
    test('deve guardar o instante correto (bug do toDate na 0.0.x)', () => {
      // 22h em -03:00 é 01h do dia seguinte em UTC
      const date = new DateBR('01/01/2026 22:00');
      expect(date.value.toISOString()).toBe('2026-01-02T01:00:00.000Z');
    });

    test('deve devolver uma cópia a cada leitura', () => {
      // Alterar o Date devolvido não pode alterar o objeto
      const date = new DateBR('01/01/2026');
      date.value.setUTCFullYear(1990);
      expect(date.year).toBe(2026);
      expect(date.value).not.toBe(date.value);
    });
  });

  // Construção a partir de um Date
  describe('constructor com Date', () => {
    test('deve aceitar um Date e exibir no fuso de entrada', () => {
      // 01h UTC do dia 2 é 22h do dia 1 em -03:00
      const date = new DateBR(new Date('2026-01-02T01:00:00Z'));
      expect(date.iso).toBe('2026-01-01T22:00:00-03:00');
    });

    test('deve copiar o Date recebido', () => {
      // Alterar o Date original não pode afetar o objeto
      const source = new Date('2026-01-02T01:00:00Z');
      const date = new DateBR(source);
      source.setUTCFullYear(1990);
      expect(date.year).toBe(2026);
    });

    test('deve rejeitar um Date inválido', () => {
      // new Date('x') gera Invalid Date
      expect(() => new DateBR(new Date('x'))).toThrow(InvalidDateException);
    });
  });

  // Getters de cada parte
  describe('getters', () => {
    // Objeto usado em todos os testes do bloco
    const date = new DateBR('23/fev/25 15h45:30');

    test('partes numéricas', () => {
      expect(date.day).toBe(23);
      expect(date.month).toBe(2);
      expect(date.year).toBe(2025);
      expect(date.hour).toBe(15);
      expect(date.minute).toBe(45);
      expect(date.second).toBe(30);
    });

    test('textos formatados', () => {
      expect(date.date).toBe('23/02/2025');
      expect(date.time).toBe('15:45:30');
      expect(date.iso).toBe('2025-02-23T15:45:30-03:00');
      expect(date.inputTimezone).toBe('America/Sao_Paulo');
    });
  });

  // Fuso de entrada (nomes IANA)
  describe('inputTimezone', () => {
    test('o padrão é America/Sao_Paulo', () => {
      // Sem segundo parâmetro, usa o horário de Brasília
      expect(new DateBR('01/01/2026').inputTimezone).toBe('America/Sao_Paulo');
    });

    test('deve interpretar o texto no fuso informado', () => {
      // 22h em UTC é 22h UTC
      const date = new DateBR('01/01/2026 22:00', 'UTC');
      expect(date.value.toISOString()).toBe('2026-01-01T22:00:00.000Z');
      expect(date.iso).toBe('2026-01-01T22:00:00+00:00');
    });

    test('o mesmo texto em fusos diferentes gera instantes diferentes', () => {
      // Manaus está 1 hora atrás de São Paulo
      const sp = new DateBR('01/01/2026 22:00');
      const manaus = new DateBR('01/01/2026 22:00', 'America/Manaus');
      expect(manaus.value.getTime() - sp.value.getTime()).toBe(60 * 60 * 1000);
      expect(manaus.iso).toBe('2026-01-01T22:00:00-04:00');
    });

    test('aceita apelidos da base IANA', () => {
      // Brazil/East é apelido de America/Sao_Paulo
      const date = new DateBR('01/01/2026 22:00', 'Brazil/East');
      expect(date.value.toISOString()).toBe('2026-01-02T01:00:00.000Z');
    });

    test.each(['-03:00', '+00:00', '-3', 'America/Brasilia', 'horario de brasilia', ''])(
      'deve rejeitar o fuso "%s"',
      (timezone) => {
        // Só aceita nomes que existem na base IANA
        expect(() => new DateBR('01/01/2026', timezone)).toThrow(InvalidTimezoneException);
      },
    );
  });

  // Antigo horário de verão de São Paulo (até 2019)
  describe('horário de verão', () => {
    test('usa -02:00 em data com horário de verão', () => {
      // Em 15/01/2018 São Paulo estava em -02:00
      const date = new DateBR('15/01/2018 22:00');
      expect(date.value.toISOString()).toBe('2018-01-16T00:00:00.000Z');
      expect(date.iso).toBe('2018-01-15T22:00:00-02:00');
    });

    test('usa -03:00 fora do horário de verão no mesmo ano', () => {
      // Em julho não havia horário de verão
      expect(new DateBR('15/07/2018 22:00').iso).toBe('2018-07-15T22:00:00-03:00');
    });

    test('exibe um Date nas partes do fuso com horário de verão', () => {
      // 00h UTC de 16/01/2018 era 22h de 15/01 em São Paulo
      const date = new DateBR(new Date('2018-01-16T00:00:00Z'));
      expect(date.day).toBe(15);
      expect(date.hour).toBe(22);
    });

    test('rejeita hora que não existiu (relógio adiantado)', () => {
      // Em 04/11/2018 o relógio pulou de 00:00 para 01:00
      expect(() => new DateBR('04/11/2018 00:30')).toThrow(InvalidDateException);
    });

    test('usa a primeira ocorrência da hora repetida (relógio atrasado)', () => {
      // Em 17/02/2019 0h o relógio voltou para 16/02 23h, então 23:30 existiu duas vezes
      const date = new DateBR('16/02/2019 23:30');
      expect(date.value.toISOString()).toBe('2019-02-17T01:30:00.000Z');
      expect(date.iso).toBe('2019-02-16T23:30:00-02:00');
    });
  });

  describe('normalizeMonth', () => {
    test('aceita número, nome e abreviação', () => {
      expect(DateBR.normalizeMonth('2')).toBe('02');
      expect(DateBR.normalizeMonth('jan')).toBe('01');
      expect(DateBR.normalizeMonth('janeiro')).toBe('01');
      expect(DateBR.normalizeMonth('JAN')).toBe('01');
      expect(DateBR.normalizeMonth('JANEIRO')).toBe('01');
      expect(DateBR.normalizeMonth('março')).toBe('03');
      expect(DateBR.normalizeMonth('marco')).toBe('03');
      expect(DateBR.normalizeMonth('dez.')).toBe('12');
    });

    test.each(['marcos', 'janei', '0', '13', 'xyz'])('rejeita "%s"', (month) => {
      // Só nome exato ou abreviação de 3 letras
      expect(() => DateBR.normalizeMonth(month)).toThrow(InvalidDateException);
    });
  });

  describe('normalizeYear', () => {
    test('normalizeYear', () => {
      expect(DateBR.normalizeYear('2026')).toBe('2026');
      expect(DateBR.normalizeYear('26')).toBe('2026');
      expect(DateBR.normalizeYear('50')).toBe('2050');
      expect(DateBR.normalizeYear('51')).toBe('1951');
      expect(DateBR.normalizeYear('82')).toBe('1982');
      expect(DateBR.normalizeYear('1986')).toBe('1986');
    });
  });
});
