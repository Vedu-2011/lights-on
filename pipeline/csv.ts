import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';

export type CsvRow = Record<string, string>;

export async function* readCsv(
  path: string,
  required: readonly string[] = [],
  expected?: { sha256: string; rows: number },
): AsyncGenerator<CsvRow> {
  const input = createReadStream(path);
  const hash = expected ? createHash('sha256') : undefined;
  if (hash) input.on('data', chunk => hash.update(chunk));
  const lines = createInterface({ input, crlfDelay: Infinity });
  let headers: string[] | undefined;
  let fields: string[] = [];
  let field = '';
  let quoted = false;
  let closed = false;
  let lineNumber = 0;
  let rows = 0;

  for await (const rawLine of lines) {
    lineNumber++;
    const line = lineNumber === 1 ? rawLine.replace(/^\uFEFF/, '') : rawLine;
    if (!line && !quoted) continue;

    for (let index = 0; index < line.length; index++) {
      const char = line[index];
      if (quoted) {
        if (char === '"' && line[index + 1] === '"') {
          field += '"';
          index++;
        } else if (char === '"') {
          quoted = false;
          closed = true;
        } else {
          field += char;
        }
      } else if (char === ',') {
        fields.push(field);
        field = '';
        closed = false;
      } else if (char === '"' && !field && !closed) {
        quoted = true;
      } else if (closed || char === '"') {
        throw new Error(`${path}:${lineNumber}: invalid CSV quoting`);
      } else {
        field += char;
      }
    }

    if (quoted) {
      field += '\n';
      continue;
    }
    fields.push(field);
    field = '';
    closed = false;

    if (!headers) {
      if (new Set(fields).size !== fields.length || required.some(column => !fields.includes(column))) {
        throw new Error(`${path}: unexpected CSV headers`);
      }
      headers = fields;
    } else {
      if (fields.length !== headers.length) throw new Error(`${path}:${lineNumber}: wrong CSV field count`);
      const row = Object.create(null) as CsvRow;
      headers.forEach((header, index) => { row[header] = fields[index]; });
      rows++;
      yield row;
    }
    fields = [];
  }
  if (quoted || !headers) throw new Error(`${path}: incomplete CSV`);
  if (expected && (hash?.digest('hex') !== expected.sha256 || rows !== expected.rows)) {
    throw new Error(`${path}: CSV checksum or row count does not match the release manifest`);
  }
}
