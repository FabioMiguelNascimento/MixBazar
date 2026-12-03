import * as XLSX from 'xlsx';
import type { ImportDataType } from '@repo/contracts';

export type ImportDiagnostic = {
  row: number;
  field?: string;
  code: string;
  message: string;
};

export type ParsedImport = {
  rows: Array<Record<string, string | number>>;
  diagnostics: ImportDiagnostic[];
};

const requiredHeaders: Record<ImportDataType, string[]> = {
  PRODUCTS: ['external_id', 'name', 'category_slug', 'price'],
  CUSTOMERS: ['external_id', 'name', 'email'],
};

export function parseConnectPlugFile(
  buffer: Buffer,
  fileName: string,
  dataType: ImportDataType,
): ParsedImport {
  const diagnostics: ImportDiagnostic[] = [];
  if (!/\.(csv|xlsx)$/i.test(fileName)) {
    return {
      rows: [],
      diagnostics: [
        {
          row: 0,
          code: 'UNSUPPORTED_FILE',
          message: 'Use um arquivo CSV ou XLSX.',
        },
      ],
    };
  }

  let rawRows: Array<Record<string, unknown>>;
  try {
    const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: false });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0] ?? ''];
    if (!firstSheet) throw new Error('empty workbook');
    rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
      defval: '',
      raw: false,
    });
  } catch {
    return {
      rows: [],
      diagnostics: [
        {
          row: 0,
          code: 'UNREADABLE_FILE',
          message: 'Não foi possível ler a planilha.',
        },
      ],
    };
  }

  const normalizedRows = rawRows.map((row) =>
    Object.fromEntries(
      Object.entries(row).map(([key, value]) => [normalizeHeader(key), value]),
    ),
  );
  const headers = new Set(normalizedRows.flatMap((row) => Object.keys(row)));
  for (const required of requiredHeaders[dataType]) {
    if (!headers.has(required)) {
      diagnostics.push({
        row: 1,
        field: required,
        code: 'MISSING_HEADER',
        message: `A coluna obrigatória ${required} não foi encontrada.`,
      });
    }
  }
  if (diagnostics.length) return { rows: [], diagnostics };

  const rows: Array<Record<string, string | number>> = [];
  normalizedRows.forEach((row, index) => {
    const rowNumber = index + 2;
    const externalId = textValue(row.external_id);
    const name = textValue(row.name);
    if (!externalId)
      diagnostics.push({
        row: rowNumber,
        field: 'external_id',
        code: 'REQUIRED',
        message: 'Identificador externo é obrigatório.',
      });
    if (!name)
      diagnostics.push({
        row: rowNumber,
        field: 'name',
        code: 'REQUIRED',
        message: 'Nome é obrigatório.',
      });

    if (dataType === 'PRODUCTS') {
      const categorySlug = textValue(row.category_slug);
      const price = parsePrice(row.price);
      if (!categorySlug)
        diagnostics.push({
          row: rowNumber,
          field: 'category_slug',
          code: 'REQUIRED',
          message: 'Categoria é obrigatória.',
        });
      if (price === null)
        diagnostics.push({
          row: rowNumber,
          field: 'price',
          code: 'INVALID_PRICE',
          message: 'Preço deve ser um valor válido.',
        });
      if (externalId && name && categorySlug && price !== null)
        rows.push({
          external_id: externalId,
          name,
          category_slug: categorySlug,
          price,
        });
    } else {
      const email = textValue(row.email).toLowerCase();
      if (!email || !/^\S+@\S+\.\S+$/.test(email))
        diagnostics.push({
          row: rowNumber,
          field: 'email',
          code: 'INVALID_EMAIL',
          message: 'E-mail deve ser válido.',
        });
      if (externalId && name && email && /^\S+@\S+\.\S+$/.test(email))
        rows.push({ external_id: externalId, name, email });
    }
  });
  return { rows, diagnostics };
}

function normalizeHeader(value: string) {
  const normalized = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const aliases: Record<string, string> = {
    id_externo: 'external_id',
    identificador_externo: 'external_id',
    preco: 'price',
    preao: 'price',
    prea_o: 'price',
    categoria_slug: 'category_slug',
    nome: 'name',
    email: 'email',
  };
  return aliases[normalized] ?? normalized;
}

function textValue(value: unknown) {
  if (typeof value === 'string' || typeof value === 'number')
    return String(value).trim();
  return '';
}

function parsePrice(value: unknown) {
  const normalized = textValue(value).replace(/[^\d,.-]/g, '');
  if (!normalized) return null;
  const decimal = normalized.includes(',')
    ? normalized.replace(/\./g, '').replace(',', '.')
    : normalized;
  const parsed = Number(decimal);
  return Number.isFinite(parsed) && parsed >= 0
    ? Math.round(parsed * 100)
    : null;
}
