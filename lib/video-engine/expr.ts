/** Безопасный вычислитель выражений: `+ - * / ( )`, числа, переменные (в т. ч. `self.size`). Без eval и new Function. */

export type Scope = Record<string, number>;
type Token = { t: "num"; v: number } | { t: "id"; v: string } | { t: "op"; v: string };

const TOKEN = /\s*(?:(\d+\.?\d*|\.\d+)|([A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*)|([-+*/()]))/y;

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let pos = 0;
  while (pos < source.length) {
    if (/^\s*$/.test(source.slice(pos))) break;
    TOKEN.lastIndex = pos;
    const match = TOKEN.exec(source);
    if (!match) throw new Error(`Недопустимый символ в выражении «${source}» (позиция ${pos})`);
    pos = TOKEN.lastIndex;
    if (match[1] !== undefined) tokens.push({ t: "num", v: Number(match[1]) });
    else if (match[2] !== undefined) tokens.push({ t: "id", v: match[2] });
    else tokens.push({ t: "op", v: match[3] });
  }
  return tokens;
}

/** Рекурсивный спуск: sum = product (("+"|"-") product)*; product = unary (("*"|"/") unary)*; unary = ("-"|"+") unary | atom. */
export function evalExpr(source: number | string, scope: Scope): number {
  if (typeof source === "number") return source;
  const tokens = tokenize(source);
  let i = 0;
  const op = (value: string) => {
    const token = tokens[i];
    if (token?.t === "op" && token.v === value) { i++; return true; }
    return false;
  };
  function atom(): number {
    const token = tokens[i++];
    if (!token) throw new Error(`Выражение «${source}» оборвано`);
    if (token.t === "num") return token.v;
    if (token.t === "id") {
      if (!Object.hasOwn(scope, token.v)) throw new Error(`Неизвестная переменная «${token.v}» в «${source}»`);
      return scope[token.v];
    }
    if (token.v === "(") {
      const value = sum();
      if (!op(")")) throw new Error(`Нет закрывающей скобки в «${source}»`);
      return value;
    }
    throw new Error(`Неожиданный «${token.v}» в «${source}»`);
  }
  function unary(): number {
    if (op("-")) return -unary();
    if (op("+")) return unary();
    return atom();
  }
  function product(): number {
    let value = unary();
    for (;;) {
      if (op("*")) value *= unary();
      else if (op("/")) { const divisor = unary(); value = divisor === 0 ? 0 : value / divisor; }
      else return value;
    }
  }
  function sum(): number {
    let value = product();
    for (;;) {
      if (op("+")) value += product();
      else if (op("-")) value -= product();
      else return value;
    }
  }
  const result = sum();
  if (i < tokens.length) throw new Error(`Лишнее в выражении «${source}»`);
  return result;
}
