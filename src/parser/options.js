//2026.12.16 by codex, Read data literals without evaluating expressions or resolving globals.
export function readParserOptions(source, safe) {
  const text = String(source || '').trim();
  let index = 0;

  function error(reason) {
    throw new SyntaxError(reason + ' at data-options offset ' + index);
  }

  function peek() {
    while (/\s/.test(text[index] || '')) index++;
    return text[index];
  }

  function string() {
    const quote = text[index++];
    let value = '';
    while (index < text.length) {
      let ch = text[index++];
      if (ch === quote) return value;
      if (ch === '\\') {
        ch = text[index++];
        if (ch === 'u') {
          const hex = text.slice(index, index + 4);
          if (!/^[0-9a-f]{4}$/i.test(hex)) error('Invalid Unicode escape');
          index += 4;
          ch = String.fromCharCode(parseInt(hex, 16));
        } else {
          const escapes = { n: '\n', r: '\r', b: '\b', f: '\f', t: '\t' };
          ch = escapes[ch] || ch;
        }
      }
      value += ch;
    }
    error('Unterminated string');
  }

  //2026.12.16 by codex, Ignore legacy event expressions in preview, including balanced callback bodies.
  function skipEvent() {
    let depth = 0;
    while (index < text.length) {
      const ch = text[index];
      if (ch === '"' || ch === "'" || ch === '\u0060') {
        string();
        continue;
      }
      if (!depth && (ch === ',' || ch === '}')) break;
      if ('([{'.includes(ch)) depth++;
      if (')]}'.includes(ch)) depth--;
      index++;
    }
    if (depth) error('Invalid event expression');
  }

  function value(depth) {
    const ch = peek();
    if (ch === '"' || ch === "'") return string();
    if (ch === '{' || ch === '[') {
      index++;
      return group(ch === '{' ? '}' : ']', depth + 1);
    }
    const match = /^(true|false|null|-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/.exec(text.slice(index));
    if (!match) error('Expected a literal');
    index += match[0].length;
    if (match[0] === 'null') return null;
    if (match[0] === 'true' || match[0] === 'false') return match[0] === 'true';
    const number = Number(match[0]);
    if (!Number.isFinite(number)) error('Invalid number');
    return number;
  }

  function group(end, depth) {
    if (depth > 64) error('Nesting limit exceeded');
    const result = end === ']' ? [] : {};
    while (peek() !== end) {
      if (end === ']') {
        result.push(value(depth));
      } else {
        let key;
        if (peek() === '"' || peek() === "'") {
          key = string();
        } else {
          const match = /^[a-z_$][\w$-]*/i.exec(text.slice(index));
          if (!match) error('Expected an option name');
          key = match[0];
          index += key.length;
        }
        if (['constructor', 'prototype', '__proto__'].includes(key)) error('Unsafe option name');
        if (peek() !== ':') error('Expected a colon');
        index++;
        if (safe && key !== 'onText' && /^(on[a-z]|handler$|callback$|formatter$|loader$|parser$)/i.test(key)) {
          skipEvent();
        } else {
          result[key] = value(depth);
        }
      }
      if (peek() === end) break;
      if (peek() !== ',') error('Expected a comma');
      index++;
    }
    if (end) index++;
    return result;
  }

  const options = peek() === '{' ? value(0) : group(undefined, 0);
  if (peek() !== undefined) error('Unexpected input');
  return options;
}
