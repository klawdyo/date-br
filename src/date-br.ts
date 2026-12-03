import { InvalidDateException, InvalidTimezoneException } from './errors';

/**
 * Value-object de uma data escrita no padrão brasileiro.
 *
 * O valor central é um `Date` imutável, criado no construtor.
 * Os getters devolvem cada parte da data no fuso em que ela foi informada
 * (`inputTimezone`).
 *
 * @example
 * const date = new DateBR('1 de janeiro de 2026 às 22h');
 * date.value; // Date (2026-01-02T01:00:00.000Z)
 * date.iso; // '2026-01-01T22:00:00-03:00'
 * date.date; // '01/01/2026'
 */
export class DateBR {
  /**
   * Expressão que reconhece as datas aceitas.
   * Grupos: dia, mês (número ou nome), ano (2 ou 4 dígitos) e,
   * opcionalmente, hora, minuto e segundo.
   * As âncoras `^` e `$` impedem que trechos de outros textos sejam aceitos.
   */
  private static readonly REGEX: RegExp =
    /^(?<day>\d{1,2})(?:\s+de\s+|[/\-\s])(?<month>\d{1,2}|[a-zçãõáéíóúâêô]{3,}\.?)(?:\s+de\s+|[/\-\s])(?<year>\d{4}|\d{2})(?:(?:\s*,\s*|\s+[àa]s\s+|\s+)(?<hour>\d{1,2})(?:[:h](?<minute>\d{2})(?:[:m](?<second>\d{2})s?)?|h)?)?$/i;

  /**
   * Formato aceito para o fuso: sinal, horas e minutos (ex.: -03:00)
   */
  private static readonly TIMEZONE_REGEX: RegExp = /^(?<sign>[+-])(?<hours>\d{2}):(?<minutes>\d{2})$/;

  /**
   * Nomes completos dos meses, sem acento, na ordem do calendário
   */
  private static readonly MONTHS: readonly string[] = [
    'janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho',
    'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
  ];

  /**
   * Valor central e imutável: o instante representado pela data
   */
  private readonly _value: Date;

  /**
   * Diferença do fuso de entrada para UTC, em minutos (ex.: -180 para -03:00)
   */
  private readonly _offset: number;

  /**
   * Cria o value-object a partir de uma string no padrão brasileiro ou de um `Date`.
   *
   * @param input Data em texto (ex.: '01/01/2026 22:00') ou um `Date`
   * @param inputTimezone Fuso em que a data informada está escrita. Padrão: '-03:00'.
   * Não converte nada: só diz como interpretar o texto e como exibir as partes.
   * @throws InvalidDateException quando a data é inválida
   * @throws InvalidTimezoneException quando o fuso não está no formato ±HH:MM
   */
  constructor(input: string | Date, readonly inputTimezone: string = '-03:00') {
    // Converte o fuso em minutos, validando o formato
    this._offset = DateBR.parseTimezone(inputTimezone);

    // Se recebeu um Date, só valida e guarda uma cópia
    if (input instanceof Date) {
      // Um Date inválido tem getTime() igual a NaN
      if (Number.isNaN(input.getTime())) throw new InvalidDateException();

      // Guarda uma cópia para que alterações externas não afetem o objeto
      this._value = new Date(input.getTime());
      return;
    }

    // Se recebeu texto, faz o parse
    this._value = this.parse(input);
  }

  //
  //
  // GETTERS
  //
  //

  /**
   * Devolve o `Date` correspondente.
   * É sempre uma cópia, para manter o valor interno imutável.
   */
  get value(): Date {
    // Cria um novo Date com o mesmo instante
    return new Date(this._value.getTime());
  }

  /**
   * Dia do mês (1 a 31), no fuso de entrada
   */
  get day(): number {
    // Lê o dia da data deslocada para o fuso
    return this.shifted.getUTCDate();
  }

  /**
   * Mês (1 a 12), no fuso de entrada
   */
  get month(): number {
    // getUTCMonth começa em zero, por isso soma 1
    return this.shifted.getUTCMonth() + 1;
  }

  /**
   * Ano com 4 dígitos, no fuso de entrada
   */
  get year(): number {
    // Lê o ano da data deslocada para o fuso
    return this.shifted.getUTCFullYear();
  }

  /**
   * Hora (0 a 23), no fuso de entrada
   */
  get hour(): number {
    // Lê a hora da data deslocada para o fuso
    return this.shifted.getUTCHours();
  }

  /**
   * Minuto (0 a 59), no fuso de entrada
   */
  get minute(): number {
    // Lê o minuto da data deslocada para o fuso
    return this.shifted.getUTCMinutes();
  }

  /**
   * Segundo (0 a 59), no fuso de entrada
   */
  get second(): number {
    // Lê o segundo da data deslocada para o fuso
    return this.shifted.getUTCSeconds();
  }

  /**
   * Data no formato brasileiro: dd/mm/aaaa
   */
  get date(): string {
    // Monta dia, mês e ano com zeros à esquerda
    const day = DateBR.normalize(this.day);
    const month = DateBR.normalize(this.month);
    const year = DateBR.normalize(this.year, 4);

    // Junta as partes com barras
    return `${day}/${month}/${year}`;
  }

  /**
   * Hora no formato HH:mm:ss
   */
  get time(): string {
    // Monta hora, minuto e segundo com zeros à esquerda
    const hour = DateBR.normalize(this.hour);
    const minute = DateBR.normalize(this.minute);
    const second = DateBR.normalize(this.second);

    // Junta as partes com dois-pontos
    return `${hour}:${minute}:${second}`;
  }

  /**
   * Data no formato ISO 8601 com o fuso de entrada (ex.: 2026-01-01T22:00:00-03:00)
   */
  get iso(): string {
    // Monta ano, mês e dia com zeros à esquerda
    const year = DateBR.normalize(this.year, 4);
    const month = DateBR.normalize(this.month);
    const day = DateBR.normalize(this.day);

    // Junta data, hora e fuso no padrão ISO
    return `${year}-${month}-${day}T${this.time}${this.inputTimezone}`;
  }

  /**
   * Representação em texto: a data no formato ISO com fuso
   */
  toString(): string {
    // Usa o mesmo formato do getter iso
    return this.iso;
  }

  //
  //
  // STATIC
  //
  //

  /**
   * Normaliza o mês para o formato numérico com 2 dígitos (01 a 12).
   * Aceita o número, o nome completo ou a abreviação de 3 letras,
   * com ou sem acento e com ou sem ponto no final (ex.: 'março', 'marco', 'mar', 'mar.').
   *
   * @throws InvalidDateException quando o mês não é reconhecido
   */
  static normalizeMonth(month: string): string {
    // Se for número, valida o intervalo e completa com zero
    if (/^\d{1,2}$/.test(month)) {
      // Converte para número para comparar
      const num = Number(month);

      // Só aceita de 1 a 12
      if (num < 1 || num > 12) throw new InvalidDateException(`Mês inválido: ${month}`);

      // Devolve com 2 dígitos
      return DateBR.normalize(num);
    }

    // Remove acentos, ponto final e deixa em minúsculas
    const name = month
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/\.$/, '')
      .toLowerCase();

    // Procura pelo nome completo ou pelas 3 primeiras letras
    const index = DateBR.MONTHS.findIndex((item) => item === name || item.slice(0, 3) === name);

    // Se não achou, o mês é inválido
    if (index === -1) throw new InvalidDateException(`Mês inválido: ${month}`);

    // O índice começa em zero, por isso soma 1
    return DateBR.normalize(index + 1);
  }

  /**
   * Normaliza o ano para 4 dígitos.
   * Anos com 2 dígitos: até 50 vira 20xx, acima de 50 vira 19xx.
   */
  static normalizeYear(year: string): string {
    // Ano com 4 dígitos já está pronto
    if (year.length === 4) return year;

    // Converte o ano curto para número
    const y = parseInt(year, 10);

    // Regra clássica: <= 50 assume 2000, > 50 assume 1900
    const century = y <= 50 ? 2000 : 1900;

    // Soma o século e devolve como texto
    return (century + y).toString();
  }

  /**
   * Completa um número com zeros à esquerda
   */
  static normalize(num: number | string, length: number = 2): string {
    // Converte para texto e completa até o tamanho pedido
    return num.toString().padStart(length, '0');
  }

  //
  //
  // PRIVADOS
  //
  //

  /**
   * Data deslocada pelo fuso de entrada.
   * Os métodos getUTC* dela devolvem as partes como no fuso informado.
   */
  private get shifted(): Date {
    // Soma o deslocamento do fuso, convertido em milissegundos
    return new Date(this._value.getTime() + this._offset * 60_000);
  }

  /**
   * Interpreta o texto e devolve o instante correspondente.
   *
   * @throws InvalidDateException quando o texto não é uma data válida
   */
  private parse(input: string): Date {
    // Aplica a expressão no texto sem espaços nas pontas
    const match = DateBR.REGEX.exec(input.trim());

    // Se não casou, o formato é inválido
    if (!match?.groups) throw new InvalidDateException();

    // Atalho para os grupos capturados
    const groups = match.groups;

    // Converte cada parte para número
    const day = Number(groups.day);
    const month = Number(DateBR.normalizeMonth(groups.month));
    const year = Number(DateBR.normalizeYear(groups.year));
    const hour = Number(groups.hour ?? 0);
    const minute = Number(groups.minute ?? 0);
    const second = Number(groups.second ?? 0);

    // Valida o dia conforme o mês e o ano (considera ano bissexto)
    if (day < 1 || day > DateBR.daysInMonth(year, month)) throw new InvalidDateException();

    // Valida os limites do horário
    if (hour > 23 || minute > 59 || second > 59) throw new InvalidDateException();

    // Monta a data em UTC usando setUTCFullYear, que não trata anos < 100 como 19xx
    const date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    date.setUTCHours(hour, minute, second, 0);

    // Remove o deslocamento do fuso para chegar ao instante real
    return new Date(date.getTime() - this._offset * 60_000);
  }

  /**
   * Quantidade de dias de um mês, considerando ano bissexto
   */
  private static daysInMonth(year: number, month: number): number {
    // Dia zero do mês seguinte é o último dia do mês pedido
    const date = new Date(0);
    date.setUTCFullYear(year, month, 0);

    // Devolve o dia, que é o total de dias do mês
    return date.getUTCDate();
  }

  /**
   * Converte o fuso ±HH:MM em minutos
   *
   * @throws InvalidTimezoneException quando o formato é inválido
   */
  private static parseTimezone(timezone: string): number {
    // Aplica a expressão do fuso
    const match = DateBR.TIMEZONE_REGEX.exec(timezone);

    // Se não casou, o formato é inválido
    if (!match?.groups) throw new InvalidTimezoneException();

    // Converte horas e minutos para número
    const hours = Number(match.groups.hours);
    const minutes = Number(match.groups.minutes);

    // Fusos reais vão de -12:00 a +14:00
    if (hours > 14 || minutes > 59) throw new InvalidTimezoneException();

    // Calcula o total em minutos
    const total = hours * 60 + minutes;

    // Aplica o sinal
    return match.groups.sign === '-' ? -total : total;
  }
}
