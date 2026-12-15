// Fastest Nested JSON Flattener to Dotted CSV (make.fun program/v1, node22).
//
// The rules bound the input in ways that make a raw-text scan exact:
// numbers are already written as JSON.stringify writes them, and an
// array's own text minus the whitespace between its tokens is its
// JSON.stringify text. So this scanner never builds the object graph:
// it walks the input once, slicing number/boolean/array cells straight
// out of the text, decoding only strings that actually contain escapes,
// interning dotted column names in a null-prototype dictionary, and
// storing each row as flat [columnIndex, cell] pairs. A single default
// sort of the column names (UTF-16 code-unit order, as specified) and a
// fill-and-join writer finish the table.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';

const NEEDS_QUOTE = /[",\n\r]/;

function quote(s) {
  if (!NEEDS_QUOTE.test(s)) return s;
  return s.indexOf('"') === -1 ? '"' + s + '"' : '"' + s.replaceAll('"', '""') + '"';
}

function solve(s) {
  const n = s.length;
  let i = 0;
  const colIndex = Object.create(null);
  const columns = [];
  const rows = [];

  // s[i] is the opening quote. Plain strings slice straight out; a
  // string with escapes goes through JSON.parse for exact decoding
  // (including \uXXXX pairs) once its true end is found.
  function parseString() {
    let j = i + 1;
    let hasEsc = false;
    while (j < n) {
      const c = s.charCodeAt(j);
      if (c === 92) { hasEsc = true; j += 2; continue; }
      if (c === 34) break;
      j++;
    }
    const raw = s.slice(i + 1, j);
    i = j + 1;
    return hasEsc ? JSON.parse('"' + raw + '"') : raw;
  }

  // s[i] is '['. Copy the array text dropping whitespace between tokens;
  // whitespace inside strings is kept. Per the rules the result is
  // exactly JSON.stringify(array).
  function arrayText() {
    let depth = 0;
    let out = '';
    let segStart = i;
    while (i < n) {
      const c = s.charCodeAt(i);
      if (c === 34) {
        i++;
        while (i < n) {
          const d = s.charCodeAt(i);
          if (d === 92) { i += 2; continue; }
          if (d === 34) { i++; break; }
          i++;
        }
        continue;
      }
      if (c === 91 || c === 123) { depth++; i++; continue; }
      if (c === 93 || c === 125) { depth--; i++; if (depth === 0) break; continue; }
      if (c === 32 || c === 10 || c === 13 || c === 9) {
        out += s.slice(segStart, i);
        i++;
        segStart = i;
        continue;
      }
      i++;
    }
    return out + s.slice(segStart, i);
  }

  // Between tokens only JSON whitespace can appear, so charCode <= 32
  // is a safe whitespace test here.
  function parseObject(prefix, row) {
    i++; // {
    while (s.charCodeAt(i) <= 32) i++;
    if (s.charCodeAt(i) === 125) { i++; return; }
    for (;;) {
      while (s.charCodeAt(i) <= 32) i++;
      const key = parseString();
      while (s.charCodeAt(i) <= 32) i++;
      i++; // :
      while (s.charCodeAt(i) <= 32) i++;
      const name = prefix === '' ? key : prefix + '.' + key;
      const c = s.charCodeAt(i);
      if (c === 123) {
        parseObject(name, row);
      } else {
        let cell;
        if (c === 91) cell = quote(arrayText());
        else if (c === 34) cell = quote(parseString());
        else {
          let j = i;
          while (j < n) {
            const d = s.charCodeAt(j);
            if (d === 44 || d === 125 || d <= 32) break;
            j++;
          }
          const tok = s.slice(i, j);
          i = j;
          cell = tok === 'null' ? '' : tok; // numbers/booleans are canonical
        }
        let idx = colIndex[name];
        if (idx === undefined) {
          idx = columns.length;
          colIndex[name] = idx;
          columns.push(name);
        }
        row.push(idx, cell);
      }
      while (s.charCodeAt(i) <= 32) i++;
      const d = s.charCodeAt(i);
      i++;
      if (d === 125) break;
    }
  }

  while (s.charCodeAt(i) <= 32) i++;
  i++; // [
  while (s.charCodeAt(i) <= 32) i++;
  if (s.charCodeAt(i) === 93) {
    i++;
  } else {
    for (;;) {
      while (s.charCodeAt(i) <= 32) i++;
      const row = [];
      rows.push(row);
      parseObject('', row);
      while (s.charCodeAt(i) <= 32) i++;
      const d = s.charCodeAt(i);
      i++;
      if (d === 93) break;
    }
  }

  const sorted = columns.slice().sort();
  const pos = new Int32Array(columns.length);
  for (let k = 0; k < sorted.length; k++) pos[colIndex[sorted[k]]] = k;

  const parts = new Array(rows.length + 1);
  parts[0] = sorted.map(quote).join(',');
  const cells = new Array(sorted.length);
  for (let r = 0; r < rows.length; r++) {
    cells.fill('');
    const row = rows[r];
    for (let k = 0; k < row.length; k += 2) cells[pos[row[k]]] = row[k + 1];
    parts[r + 1] = cells.join(',');
  }
  return parts.join('\n') + '\n';
}

let inputPath = process.argv[2];
let outputPath = process.argv[3];
if (!inputPath) {
  const name = readdirSync('/input')[0];
  inputPath = '/input/' + name;
  mkdirSync('/output', { recursive: true });
  outputPath = '/output/' + name.replace(/\.[^.]*$/, '') + '.out';
}
const out = solve(readFileSync(inputPath, 'utf8'));
if (outputPath) writeFileSync(outputPath, out);
else process.stdout.write(out);
