import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { parseConnectPlugFile } from './import-parser.js';

function workbookBuffer(rows: Array<Record<string, string>>) {
  const sheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Produtos');
  return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

describe('ConnectPlug import parser', () => {
  it('normalizes a valid product xlsx and prices to cents', () => {
    const result = parseConnectPlugFile(
      workbookBuffer([
        {
          'ID Externo': 'cp-1',
          Nome: 'Buquê',
          'Categoria Slug': 'flores',
          Preço: 'R$ 12,50',
        },
      ]),
      'produtos.xlsx',
      'PRODUCTS',
    );
    expect(result.diagnostics).toEqual([]);
    expect(result.rows[0]).toMatchObject({ external_id: 'cp-1', price: 1250 });
  });

  it('rejects missing headers and invalid customer rows', () => {
    const result = parseConnectPlugFile(
      Buffer.from('external_id,name\ncp-1,Cliente'),
      'clientes.csv',
      'CUSTOMERS',
    );
    expect(result.rows).toEqual([]);
    expect(result.diagnostics.map((item) => item.code)).toContain(
      'MISSING_HEADER',
    );
  });

  it('parses a valid csv export', () => {
    const result = parseConnectPlugFile(
      Buffer.from(
        'ID Externo,Nome,Categoria Slug,Preço\ncp-2,Produto,flores,9.90\n',
      ),
      'produtos.csv',
      'PRODUCTS',
    );
    expect(result.diagnostics).toEqual([]);
    expect(result.rows[0]).toMatchObject({ external_id: 'cp-2', price: 990 });
  });
});
