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
   * Lê o offset no texto que o Intl devolve (ex.: 'GMT-03:00', 'GMT+05:30' ou 'GMT' para zero)
   */
  private static readonly OFFSET_REGEX: RegExp = /^GMT(?:(?<sign>[+-])(?<hours>\d{2}):(?<minutes>\d{2}))?$/;

  /**
   * Cache de formatadores por fuso, porque criar um Intl.DateTimeFormat é lento
   */
  private static readonly formatters: Map<string, Intl.DateTimeFormat> = new Map();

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
   * Diferença do fuso de entrada para UTC no instante guardado, em minutos
   * (ex.: -180 para -03:00, ou -120 durante o antigo horário de verão)
   */
  private readonly _offset: number;

  /**
   * Cria o value-object a partir de uma string no padrão brasileiro ou de um `Date`.
   *
   * @param input Data em texto (ex.: '01/01/2026 22:00') ou um `Date`
   * @param inputTimezone Fuso IANA em que a data informada está escrita.
   * Padrão: 'America/Sao_Paulo' (horário de Brasília).
   * Não converte nada: só diz como interpretar o texto e como exibir as partes.
   * @throws InvalidDateException quando a data é inválida ou não existe no fuso
   * @throws InvalidTimezoneException quando o fuso não existe na base IANA
   */
  constructor(input: string | Date, readonly inputTimezone: string = 'America/Sao_Paulo') {
    // Valida o fuso logo no início (lança erro se não existir)
    DateBR.formatter(inputTimezone);

    // Se recebeu um Date, valida e guarda uma cópia; se recebeu texto, faz o parse
    if (input instanceof Date) {
      // Um Date inválido tem getTime() igual a NaN
      if (Number.isNaN(input.getTime())) throw new InvalidDateException();

      // Guarda uma cópia para que alterações externas não afetem o objeto
      this._value = new Date(input.getTime());
    } else {
      // Interpreta o texto no fuso informado
      this._value = this.parse(input);
    }

    // Guarda o offset do fuso no instante final, usado pelos getters
    this._offset = DateBR.offsetAt(this._value.getTime(), inputTimezone);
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

    // Converte o offset em minutos para o formato ±HH:MM
    const sign = this._offset < 0 ? '-' : '+';
    const abs = Math.abs(this._offset);
    const offset = `${sign}${DateBR.normalize(Math.floor(abs / 60))}:${DateBR.normalize(abs % 60)}`;

    // Junta data, hora e offset no padrão ISO
    return `${year}-${month}-${day}T${this.time}${offset}`;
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

    // Converte a hora local (escrita no fuso) para o instante real
    return new Date(DateBR.toInstant(date.getTime(), this.inputTimezone));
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
   * Converte uma hora local (em milissegundos, como se fosse UTC) para o instante real no fuso.
   *
   * Por causa do horário de verão, uma mesma hora local pode existir duas vezes
   * (quando o relógio volta) ou não existir (quando o relógio adianta).
   * Na hora repetida, usa a primeira ocorrência. Na hora inexistente, lança erro.
   *
   * @throws InvalidDateException quando a hora não existe naquele fuso
   */
  private static toInstant(local: number, timezone: string): number {
    // Um dia em milissegundos, usado para olhar o offset antes e depois da data
    const day = 86_400_000;

    // Offsets possíveis: o de um dia antes e o de um dia depois (cobrem uma mudança de horário)
    const offsets = new Set([DateBR.offsetAt(local - day, timezone), DateBR.offsetAt(local + day, timezone)]);

    // Para cada offset, calcula o instante e confere se o fuso usa mesmo esse offset nele
    const candidates = [...offsets]
      .map((offset) => ({ offset, instant: local - offset * 60_000 }))
      .filter(({ offset, instant }) => DateBR.offsetAt(instant, timezone) === offset)
      .map(({ instant }) => instant);

    // Nenhum candidato válido: a hora não existe (pulada pelo horário de verão)
    if (candidates.length === 0) throw new InvalidDateException();

    // Usa o menor instante, que é a primeira ocorrência da hora
    return Math.min(...candidates);
  }

  /**
   * Offset do fuso em um instante, em minutos (ex.: -180 para -03:00)
   */
  private static offsetAt(instant: number, timezone: string): number {
    // Pede ao Intl só a parte do nome do fuso, que vem como 'GMT-03:00'
    const part = DateBR.formatter(timezone)
      .formatToParts(new Date(instant))
      .find((item) => item.type === 'timeZoneName');

    // Extrai sinal, horas e minutos do texto
    const groups = DateBR.OFFSET_REGEX.exec(part?.value ?? '')?.groups;

    // Sem grupos ('GMT' puro) o offset é zero
    if (!groups?.sign) return 0;

    // Calcula o total em minutos
    const total = Number(groups.hours) * 60 + Number(groups.minutes);

    // Aplica o sinal
    return groups.sign === '-' ? -total : total;
  }

  /**
   * Devolve (do cache ou criando) o formatador do Intl para o fuso
   *
   * @throws InvalidTimezoneException quando o fuso não existe na base IANA
   */
  private static formatter(timezone: string): Intl.DateTimeFormat {
    // Procura no cache primeiro
    const cached = DateBR.formatters.get(timezone);
    if (cached) return cached;

    // O Intl também aceita offsets fixos (ex.: '-03:00'), mas aqui só valem nomes IANA
    if (/^[+-]/.test(timezone)) throw new InvalidTimezoneException();

    // Cria o formatador; o Intl lança RangeError se o fuso não existir
    let formatter: Intl.DateTimeFormat;
    try {
      formatter = new Intl.DateTimeFormat('en-US', { timeZone: timezone, timeZoneName: 'longOffset' });
    } catch {
      throw new InvalidTimezoneException();
    }

    // Guarda no cache e devolve
    DateBR.formatters.set(timezone, formatter);
    return formatter;
  }
}
