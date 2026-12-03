import { Inject, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import type { ImportRequestInput } from '@repo/contracts';
import { createAppError } from '@repo/utils';
import { DRIZZLE, type Db } from '../../db/drizzle.module.js';
import { categories, importRuns, products, users } from '../../db/schema.js';
import {
  parseConnectPlugFile,
  type ImportDiagnostic,
} from './connectplug/import-parser.js';

const SOURCE = 'CONNECTPLUG';

@Injectable()
export class ImportsService {
  constructor(@Inject(DRIZZLE) private readonly db: Db) {}

  async importFile(
    actorId: string,
    file: {
      buffer: Buffer;
      originalname: string;
      mimetype: string;
      size: number;
    },
    input: ImportRequestInput,
  ) {
    const runId = crypto.randomUUID();
    const parsed = parseConnectPlugFile(
      file.buffer,
      file.originalname,
      input.dataType,
    );
    const diagnostics = [...parsed.diagnostics];
    const checksum = await this.checksum(file.buffer);
    await this.db.insert(importRuns).values({
      id: runId,
      dataType: input.dataType,
      fileName: file.originalname,
      mimeType: file.mimetype,
      fileSize: file.size,
      checksum,
      actorId,
      status: diagnostics.length ? 'REJECTED' : 'VALIDATING',
      rejectedCount: diagnostics.length,
      diagnostics,
      completedAt: diagnostics.length ? new Date() : null,
    });

    if (diagnostics.length) return this.getRun(runId);

    const result =
      input.dataType === 'PRODUCTS'
        ? await this.applyProducts(parsed.rows, diagnostics)
        : await this.applyCustomers(parsed.rows, diagnostics);
    const status = diagnostics.length ? 'REJECTED' : 'APPLIED';
    await this.db
      .update(importRuns)
      .set({
        status,
        insertedCount: result.inserted,
        updatedCount: result.updated,
        ignoredCount: result.ignored,
        rejectedCount: diagnostics.length,
        diagnostics,
        completedAt: new Date(),
      })
      .where(eq(importRuns.id, runId));
    return this.getRun(runId);
  }

  async listRuns() {
    return this.db.select().from(importRuns).orderBy(importRuns.startedAt);
  }

  async getRun(id: string) {
    const [run] = await this.db
      .select()
      .from(importRuns)
      .where(eq(importRuns.id, id))
      .limit(1);
    if (!run)
      throw createAppError({
        code: 'NOT_FOUND',
        message: 'Import run not found.',
        status: 404,
      });
    return run;
  }

  private async applyProducts(
    rows: Array<Record<string, string | number>>,
    diagnostics: ImportDiagnostic[],
  ) {
    const categoriesBySlug = new Map(
      (await this.db.select().from(categories)).map((category) => [
        category.slug,
        category,
      ]),
    );
    for (const [index, row] of rows.entries()) {
      if (!categoriesBySlug.has(String(row.category_slug))) {
        diagnostics.push({
          row: index + 2,
          field: 'category_slug',
          code: 'UNKNOWN_CATEGORY',
          message: 'Categoria não encontrada.',
        });
      }
    }
    if (diagnostics.length) return { inserted: 0, updated: 0, ignored: 0 };

    let inserted = 0;
    let updated = 0;
    await this.db.transaction(async (tx) => {
      for (const row of rows) {
        const externalId = String(row.external_id);
        const category = categoriesBySlug.get(String(row.category_slug))!;
        const [existing] = await tx
          .select()
          .from(products)
          .where(
            and(
              eq(products.externalSource, SOURCE),
              eq(products.externalId, externalId),
            ),
          )
          .limit(1);
        if (existing) {
          await tx
            .update(products)
            .set({
              name: String(row.name),
              categoryId: category.id,
              price: Number(row.price),
              updatedAt: new Date(),
            })
            .where(eq(products.id, existing.id));
          updated += 1;
        } else {
          await tx.insert(products).values({
            id: crypto.randomUUID(),
            categoryId: category.id,
            name: String(row.name),
            slug: `connectplug-${slugify(externalId)}`,
            price: Number(row.price),
            externalSource: SOURCE,
            externalId,
          });
          inserted += 1;
        }
      }
    });
    return { inserted, updated, ignored: 0 };
  }

  private async applyCustomers(
    rows: Array<Record<string, string | number>>,
    diagnostics: ImportDiagnostic[],
  ) {
    const seenEmails = new Set<string>();
    for (const [index, row] of rows.entries()) {
      const email = String(row.email).toLowerCase();
      if (seenEmails.has(email))
        diagnostics.push({
          row: index + 2,
          field: 'email',
          code: 'DUPLICATE_EMAIL',
          message: 'E-mail repetido no arquivo.',
        });
      seenEmails.add(email);
    }
    if (diagnostics.length) return { inserted: 0, updated: 0, ignored: 0 };

    let inserted = 0;
    let updated = 0;
    await this.db.transaction(async (tx) => {
      for (const row of rows) {
        const externalId = String(row.external_id);
        const email = String(row.email).toLowerCase();
        const [existing] = await tx
          .select()
          .from(users)
          .where(
            and(
              eq(users.externalSource, SOURCE),
              eq(users.externalId, externalId),
            ),
          )
          .limit(1);
        if (existing) {
          await tx
            .update(users)
            .set({ name: String(row.name), updatedAt: new Date() })
            .where(eq(users.id, existing.id));
          updated += 1;
        } else {
          await tx.insert(users).values({
            id: crypto.randomUUID(),
            email,
            name: String(row.name),
            role: 'CUSTOMER',
            externalSource: SOURCE,
            externalId,
          });
          inserted += 1;
        }
      }
    });
    return { inserted, updated, ignored: 0 };
  }

  private async checksum(buffer: Buffer) {
    return createHash('sha256').update(buffer).digest('hex');
  }
}

function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || crypto.randomUUID()
  );
}
