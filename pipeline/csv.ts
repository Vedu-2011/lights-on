import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';

export type CsvRow = Record<string, string>;

export async function* readCsv(path: string, required: readonly string[] = []): AsyncGenerator<CsvRow> {
  const lines = createInterface({ input: createReadStream(path), crlfDelay: Infinity });
  let headers: string[] | undefined;
  let fields: string[] = [];
  let field = '';
  let quoted = false;
  let closed = false;
  let lineNumber = 0;

  for await (const line of lines) {
    lineNumber++;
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
      fields[0] = fields[0].replace(/^\uFEFF/, '');
      if (new Set(fields).size !== fields.length || required.some(column => !fields.includes(column))) {
        throw new Error(`${path}: unexpected CSV headers`);
      }
      headers = fields;
    } else {
      if (fields.length !== headers.length) throw new Error(`${path}:${lineNumber}: wrong CSV field count`);
      const row = Object.create(null) as CsvRow;
      headers.forEach((header, index) => { row[header] = fields[index]; });
      yield row;
    }
    fields = [];
  }
  if (quoted || !headers) throw new Error(`${path}: incomplete CSV`);
}
