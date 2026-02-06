export interface DateBRParsed {
  day: string;
  month: string;
  year: string;
  hour: string;
  minute: string;
  second: string;
  timezone: string;
}

export class DateBR {
  private static readonly REGEX =
    /(?<day>\d{1,2})(?:[/\-\s]|(?:\s+de\s+))(?<month>\d{1,2}|[a-zçãõáéíóú]{3,})(?:[/\-\s]|(?:\s+de\s+))(?<year>(?:\d{4}|\d{2}))(?:\s*(?:às\s+|,|(?:\s+))\s*(?<hour>\d{1,2})(?:(?:[:h](?<minute>\d{2})(?:[:m](?<second>\d{2})s?)?)|h)?)?/i;

  constructor(private date: string, private timezone: string = '-03:00') { }

  /**
   * Faz o parse da data
   */
  parse(): DateBRParsed | null {
    const match = DateBR.REGEX.exec(this.date);
    if (!match) return null;

    const groups = match.groups as Record<string, string>;
    const day = DateBR.normalize(groups.day);
    const month = DateBR.normalizeMonth(groups.month);
    const year = DateBR.normalizeYear(groups.year);
    const hour = DateBR.normalize(groups.hour ?? '0');
    const minute = DateBR.normalize(groups.minute ?? '0');
    const second = DateBR.normalize(groups.second ?? '0');

    return { day, month, year, hour, minute, second, timezone: this.timezone }
  }

  /**
   * Transforma a data em uma string no formato ISO (YYYY-MM-DD HH:mm:ssZtimezone)
   */
  toString(): string {
    const parsed = this.parse();
    if (!parsed) return '';

    return this.stringDate(
      parsed.year, parsed.month, parsed.day,
      parsed.hour, parsed.minute, parsed.second,
    );
  }

  /**
   * Retorna o objeto date
   */
  toDate(): Date {
    return new Date(this.toString());
  }

  /**
   * Normaliza o mês para o formato numérico (01-12)
   */
  static normalizeMonth(month: string): string {
    const months: Record<string, number> = {
      janeiro: 1, fevereiro: 2, março: 3, abril: 4, maio: 5, junho: 6,
      julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12,
    };

    const shortMonths: Record<string, number> = {
      jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6,
      jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12,
    };

    if (!Number.isNaN(Number(month))) return DateBR.normalize(month, 2);

    const m = month.toLowerCase();
    if (months[m]) return DateBR.normalize(months[m]);
    if (shortMonths[m]) return DateBR.normalize(shortMonths[m]);

    // Tentativa por prefixo (ex: jan.)
    for (const key in shortMonths) {
      if (m.startsWith(key)) return DateBR.normalize(shortMonths[key]);
    }

    throw new Error(`Mês inválido: ${month}`);
  }

  /**
   * Normaliza o ano para 4 dígitos
   */
  static normalizeYear(year: string): string {
    if (year.length === 4) return year;
    const y = parseInt(year);
    // Regra clássica: <= 50 assume 2000, > 50 assume 1900
    const century = y <= 50 ? 2000 : 1900;
    return (century + y).toString();
  }

  /**
   * Normaliza um número para string com padding
   */
  static normalize(num: number | string, length = 2): string {
    return num.toString().padStart(length, '0');
  }

  /**
   * Converte a data parseada para string
   */
  private stringDate(year: string, month: string, day: string, hour: string = '0', minute: string = '0', second: string = '0'): string {
    const timezone = `Z${this.timezone || ''}`;
    return `${year}-${month}-${day} ${hour}:${minute}:${second}${timezone}`;
  }

}
