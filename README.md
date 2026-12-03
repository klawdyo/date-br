# date-br

Value-object de datas escritas no padrão brasileiro. Zero dependências, ESM e CommonJS, com tipos.

## Instalação

```sh
npm install date-br
```

## Uso básico

```ts
import { DateBR } from 'date-br';
// ou: const { DateBR } = require('date-br');

const date = new DateBR('01/01/2026 22:00');

date.value;      // Date: 2026-01-02T01:00:00.000Z
date.day;        // 1
date.month;      // 1
date.year;       // 2026
date.hour;       // 22
date.minute;     // 0
date.second;     // 0
date.date;       // '01/01/2026'
date.time;       // '22:00:00'
date.iso;        // '2026-01-01T22:00:00-03:00'
date.toString(); // '2026-01-01T22:00:00-03:00' (igual a iso)
```

As partes (`day`, `month`, `year`, `hour`, `minute`, `second`) são números. O mês vai de 1 a 12, não de 0 a 11 como no `Date`.

## Construir a partir de um `Date`

```ts
const date = new DateBR(new Date('2026-01-02T01:00:00Z'));

date.date; // '01/01/2026'
date.time; // '22:00:00'
date.iso;  // '2026-01-01T22:00:00-03:00'
```

## Formatos aceitos

O texto precisa ter dia, mês e ano, nessa ordem. Espaços nas pontas são ignorados. Maiúsculas e minúsculas são indiferentes.

| Formato | Exemplo |
| --- | --- |
| dd/mm/aaaa | `01/01/2026` |
| dd/mm/aa | `01/01/26` |
| dd-mm-aaaa | `01-01-2026` |
| dd mm aaaa | `01 01 2026` |
| Mês por extenso | `1 de janeiro de 2026` |
| Mês com ou sem acento | `1 de março de 2026`, `1 de marco de 2026` |
| Mês abreviado | `1/jan/2026`, `1 jan 2026` |
| Mês abreviado com ponto | `1/jan./2026` |
| Mês abreviado e ano curto | `01-jan-26` |

O dia pode ter 1 ou 2 dígitos. O mês pode ser o número, o nome completo ou a abreviação de 3 letras.

### Hora (opcional)

A hora vem depois da data, separada por espaço, por vírgula ou pela palavra `às` (ou `as`, sem acento).

| Formato | Exemplo | Resultado |
| --- | --- | --- |
| HH:mm | `01/01/2026 22:00` | `22:00:00` |
| HH:mm:ss | `01/01/2026 22:00:00` | `22:00:00` |
| HHh | `01/01/2026 22h` | `22:00:00` |
| HHhmm | `01/01/2026 22h30` | `22:30:00` |
| HHhmm:ss | `23/fev/25 15h45:30` | `15:45:30` |
| Com `às` | `1 de janeiro de 2026 às 22h` | `22:00:00` |
| Com `as` | `1 de janeiro de 2026 as 22h` | `22:00:00` |
| Com vírgula | `1 de janeiro de 2026, 22h` | `22:00:00` |

Sem hora, a data fica à meia-noite (`00:00:00`) no fuso de entrada (padrão `America/Sao_Paulo`).

### Ano com 2 dígitos

Anos com 2 dígitos são completados assim: até 50 vira 20xx, acima de 50 vira 19xx.

- `26` vira `2026`
- `50` vira `2050`
- `51` vira `1951`

## Fuso de entrada

O segundo parâmetro, `inputTimezone`, é o fuso em que o texto foi escrito. Ele aceita somente nomes de fuso IANA, como `'America/Sao_Paulo'`, `'America/Manaus'` ou `'UTC'`. O padrão é `'America/Sao_Paulo'`, que é o horário de Brasília. Não existe `'America/Brasilia'` na base IANA: o horário de Brasília é representado por `America/Sao_Paulo`.

Ele não converte a data para outro fuso na saída. Ele diz como interpretar o texto. Por isso o mesmo texto com fusos diferentes gera instantes diferentes:

```ts
const sp = new DateBR('01/01/2026 22:00');
sp.value.toISOString(); // '2026-01-02T01:00:00.000Z'
sp.iso;                 // '2026-01-01T22:00:00-03:00'

const manaus = new DateBR('01/01/2026 22:00', 'America/Manaus');
manaus.value.toISOString(); // '2026-01-02T02:00:00.000Z' (1 hora depois de São Paulo)
manaus.iso;                 // '2026-01-01T22:00:00-04:00'

const utc = new DateBR('01/01/2026 22:00', 'UTC');
utc.value.toISOString(); // '2026-01-01T22:00:00.000Z'
utc.iso;                 // '2026-01-01T22:00:00+00:00'
```

`iso` e `toString()` mostram o offset real daquele instante, não o nome do fuso. A propriedade `inputTimezone` guarda o nome como foi informado.

Apelidos da base IANA também funcionam. `'Brazil/East'`, por exemplo, é o mesmo que `'America/Sao_Paulo'`:

```ts
const date = new DateBR('01/01/2026 22:00', 'Brazil/East');
date.iso;           // '2026-01-01T22:00:00-03:00'
date.inputTimezone; // 'Brazil/East'
```

Para um `Date`, o instante já está definido. O fuso só afeta como as partes são exibidas pelos getters:

```ts
const date = new DateBR(new Date('2026-01-02T01:00:00Z'), 'UTC');

date.date; // '02/01/2026'
date.time; // '01:00:00'
date.iso;  // '2026-01-02T01:00:00+00:00'
```

### Horário de verão

O offset é calculado para a data informada, seguindo o histórico do fuso. São Paulo teve horário de verão até 2019, então uma data de janeiro de 2018 usa `-02:00` e uma de julho do mesmo ano usa `-03:00`:

```ts
const verao = new DateBR('15/01/2018 22:00');
verao.iso;                 // '2018-01-15T22:00:00-02:00'
verao.value.toISOString(); // '2018-01-16T00:00:00.000Z'

new DateBR('15/07/2018 22:00').iso; // '2018-07-15T22:00:00-03:00'
```

Nas mudanças de horário há dois casos especiais:

- **Hora que não existiu.** Quando o relógio foi adiantado, algumas horas foram puladas. Em 04/11/2018 o relógio de São Paulo passou de 00:00 direto para 01:00, então `new DateBR('04/11/2018 00:30')` lança `InvalidDateException`.
- **Hora repetida.** Quando o relógio foi atrasado, algumas horas aconteceram duas vezes. Em 17/02/2019 o relógio voltou de 00:00 para 23:00 do dia 16, então `'16/02/2019 23:30'` existiu duas vezes. Nesse caso vale a primeira ocorrência, ainda no horário de verão: `iso` é `'2019-02-16T23:30:00-02:00'`.

### Quais fusos estão disponíveis

A base de fusos IANA (tzdata) vem do próprio runtime: o Node usa a do ICU e os navegadores têm a própria cópia. Não há dependência extra, e a base é atualizada junto com o runtime. O fuso é validado com `Intl.DateTimeFormat`.

Para listar todos os fusos aceitos:

```ts
Intl.supportedValuesOf('timeZone');
// ['Africa/Abidjan', 'Africa/Accra', ..., 'America/Sao_Paulo', ...]
```

Para filtrar, por exemplo, só os fusos das Américas:

```ts
Intl.supportedValuesOf('timeZone').filter((zone) => zone.startsWith('America/'));
// ['America/Adak', 'America/Anchorage', 'America/Anguilla', ...]
```

`Intl.supportedValuesOf` requer Node 18+ ou um navegador moderno.

Fusos do Brasil e o offset atual de cada um:

| Offset | Fusos |
| --- | --- |
| `-02:00` | `America/Noronha` |
| `-03:00` | `America/Sao_Paulo`, `America/Bahia`, `America/Fortaleza`, `America/Recife`, `America/Belem`, `America/Maceio`, `America/Araguaina`, `America/Santarem` |
| `-04:00` | `America/Manaus`, `America/Cuiaba`, `America/Campo_Grande`, `America/Porto_Velho`, `America/Boa_Vista` |
| `-05:00` | `America/Rio_Branco`, `America/Eirunepe` |

## Imutabilidade

O objeto não muda depois de criado.

- `value` devolve sempre uma cópia do `Date` interno. Alterar a cópia não afeta o objeto.
- O `Date` recebido no construtor é copiado. Alterar o original depois não afeta o objeto.

```ts
const source = new Date('2026-01-02T01:00:00Z');
const date = new DateBR(source);

source.setUTCFullYear(1990);
date.value.setUTCFullYear(1990);

date.year; // 2026
```

## Validação e erros

O construtor valida a entrada e lança exceção quando algo está errado.

`InvalidDateException`, com mensagem `'Data inválida'` ou `'Mês inválido: x'`, é lançada quando:

- o formato é desconhecido ou o texto está vazio;
- há texto em volta da data (`'xx 01/01/2026 yy'`);
- a data está em ISO (`'2026-01-01'`), que não é formato brasileiro;
- o dia ou o mês não existe (`'32/01/2026'`, `'01/13/2026'`, `'00/01/2026'`, `'1 de marcos de 2026'`);
- o dia não existe naquele mês (`'31/02/2026'`, `'31/04/2026'`);
- é 29/02 em ano não bissexto (`'29/02/2025'`);
- a hora, o minuto ou o segundo passa do limite (`'24h'`, `'22:60'`, `'22:00:60'`);
- a hora não existiu no fuso, por causa do início do horário de verão (`'04/11/2018 00:30'` em `America/Sao_Paulo`);
- o `Date` recebido é inválido (`new Date('x')`).

`InvalidTimezoneException`, com mensagem `'Fuso horário inválido'`, é lançada quando o fuso não é um nome da base IANA (ex.: `'America/Brasilia'`, `'horario de brasilia'`, `''`) ou é um offset (ex.: `'-03:00'`, `'+00:00'`, `'-3'`). Offsets são rejeitados de propósito: use o nome do fuso, como `'America/Sao_Paulo'` ou `'UTC'`.

As duas herdam de `DateBRError`, então um único `instanceof` captura qualquer erro da biblioteca:

```ts
import { DateBR, DateBRError, InvalidDateException } from 'date-br';

try {
  new DateBR('31/02/2026');
} catch (error) {
  if (error instanceof InvalidDateException) {
    console.log(error.message); // 'Data inválida'
  }

  if (error instanceof DateBRError) {
    // qualquer erro do date-br
  }
}
```

## Métodos estáticos

### `DateBR.normalizeMonth(month: string): string`

Converte o mês para número com 2 dígitos. Aceita o número, o nome completo ou a abreviação de 3 letras, com ou sem acento e com ou sem ponto no final. Lança `InvalidDateException` (`'Mês inválido: x'`) se não reconhecer.

```ts
DateBR.normalizeMonth('2');      // '02'
DateBR.normalizeMonth('janeiro'); // '01'
DateBR.normalizeMonth('março');  // '03'
DateBR.normalizeMonth('marco');  // '03'
DateBR.normalizeMonth('dez.');   // '12'
DateBR.normalizeMonth('13');     // lança InvalidDateException
```

### `DateBR.normalizeYear(year: string): string`

Completa o ano para 4 dígitos, seguindo a regra do ano com 2 dígitos.

```ts
DateBR.normalizeYear('26');   // '2026'
DateBR.normalizeYear('51');   // '1951'
DateBR.normalizeYear('2026'); // '2026'
```

### `DateBR.normalize(num: number | string, length = 2): string`

Completa um número com zeros à esquerda.

```ts
DateBR.normalize(1);     // '01'
DateBR.normalize(26, 4); // '0026'
```

## Migrando da 0.0.x

A 1.0.0 muda a API:

- `parse()` e `toDate()` foram removidos. Use os getters (`day`, `month`, ...) e `value`.
- `toString()` agora devolve uma ISO válida: `'2026-01-01T22:00:00-03:00'`.
- Data inválida lança `InvalidDateException` no construtor, em vez de `parse()` devolver `null`.
- O segundo parâmetro agora se chama `inputTimezone` e aceita somente nomes de fuso IANA, com padrão `'America/Sao_Paulo'`. Offsets como `'-03:00'` lançam `InvalidTimezoneException`: troque `'-03:00'` por `'America/Sao_Paulo'` e `'+00:00'` por `'UTC'`.
- O pacote agora é `"type": "module"`.

A lista completa está no [CHANGELOG](./CHANGELOG.md).

## Desenvolvimento

```sh
npm test           # testes em modo watch
npm run test:ci    # testes uma vez
npm run coverage   # testes com cobertura
npm run typecheck  # checagem de tipos
npm run build      # gera dist/
```

## Licença

MIT
