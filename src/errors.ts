/**
 * Erro base da biblioteca.
 * Todas as exceções lançadas pelo DateBR herdam desta classe,
 * o que permite capturar qualquer erro da lib com um único `instanceof`.
 */
export class DateBRError extends Error {
  /**
   * Cria o erro com a mensagem informada
   */
  constructor(message: string) {
    // Repassa a mensagem para a classe Error nativa
    super(message);

    // Define o nome do erro com o nome da classe concreta
    this.name = new.target.name;
  }
}

/**
 * Lançada quando a data informada não pode ser interpretada
 * ou não existe no calendário (ex.: 31/02/2026).
 */
export class InvalidDateException extends DateBRError {
  /**
   * Cria o erro, com mensagem padrão "Data inválida"
   */
  constructor(message: string = 'Data inválida') {
    // Repassa a mensagem para o erro base
    super(message);
  }
}

/**
 * Lançada quando o fuso não existe na base IANA (ex.: 'America/Brasilia').
 */
export class InvalidTimezoneException extends DateBRError {
  /**
   * Cria o erro, com mensagem padrão "Fuso horário inválido"
   */
  constructor(message: string = 'Fuso horário inválido') {
    // Repassa a mensagem para o erro base
    super(message);
  }
}
