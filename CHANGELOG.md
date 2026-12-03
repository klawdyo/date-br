# Changelog

Todas as mudanças relevantes deste projeto são registradas aqui.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto usa [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [1.0.0] - 2026-12-03

### Breaking

- `parse()` e `toDate()` foram removidos. Use os getters (`day`, `month`, `year`, `hour`, `minute`, `second`) e `value`.
- A interface `DateBRParsed` foi removida.
- `toString()` agora devolve uma ISO válida, `'2026-01-01T22:00:00-03:00'`. Antes devolvia `'2026-01-01T22:00:00Z-03:00'`, que não é uma data válida.
- As partes da data agora são números.
- O construtor lança exceção quando a data é inválida, em vez de `parse()` devolver `null`.
- O segundo parâmetro do construtor foi renomeado para `inputTimezone` e agora aceita somente nomes de fuso IANA, com padrão `'America/Sao_Paulo'` (horário de Brasília), em vez de offset fixo `±HH:MM` com padrão `'-03:00'`. Offsets como `'-03:00'` e `'+00:00'` lançam `InvalidTimezoneException`.
- O pacote agora é `"type": "module"`. As saídas são `dist/index.mjs` (ESM) e `dist/index.cjs` (CommonJS).

### Adicionado

- O construtor aceita um `Date`, além de texto.
- Getters `value`, `day`, `month`, `year`, `hour`, `minute`, `second`, `date`, `time` e `iso`.
- Exceções `DateBRError`, `InvalidDateException` e `InvalidTimezoneException`.
- Meses sem acento e com ponto no final (`'marco'`, `'jan.'`).
- Prefixo `as` sem acento antes da hora.
- Suporte ao histórico de horário de verão via `Intl`: o offset é calculado para a data, usando a base IANA do runtime, sem dependência nova. Hora que não existiu lança `InvalidDateException` e hora repetida usa a primeira ocorrência.

### Corrigido

- `toDate()` devolvia Invalid Date.
- A expressão regular não tinha âncoras e aceitava ISO e texto em volta da data: `'2026-01-01'` virava 26/01/2001.
- O calendário não era validado: datas como 32/13, 31/02 e 29/02 em ano comum eram aceitas.
- Hora, minuto e segundo não tinham limite.
- O mês era reconhecido por prefixo: `'marcos'` virava março.
- Datas com horário de verão (antes de 2019) usavam `-03:00` fixo: `'15/01/2018 22:00'` agora vira `'2018-01-15T22:00:00-02:00'`.

### Interno

- Build com tsdown (antes tsup).
- TypeScript 7.
- vitest 5 com `@vitest/coverage-v8`. O `coverage-c8` quebrava o `npm install`.
- `sideEffects: false` no `package.json`.
- Metadados do `package.json` preenchidos (descrição, autor, repositório, palavras-chave, `engines`).
- Testes com 100% de cobertura.

## [0.0.3] - 2026-01-31

### Corrigido

- Exportação do pacote: campo `exports` adicionado, com `dist/index.mjs` para `import` e `dist/index.js` para `require`.

## [0.0.1] - 2026-01-31

- Primeira versão estável da série 0.0.x, sem mudanças de código em relação à 0.0.0-alpha-2.

## [0.0.0-alpha-2] - 2026-01-31

### Adicionado

- Testes para novos formatos de data.

## [0.0.0-alpha-1] - 2026-01-31

### Adicionado

- Estrutura inicial do projeto e classe `DateBR` com `parse()`, `toString()` e `toDate()`.
