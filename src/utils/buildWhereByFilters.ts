// пример utils: buildWhereByFilters.ts
import { Prisma } from '@prisma/client';

type Filter =
  | { code: string; type: 'BOOLEAN'; value: boolean }
  | { code: string; type: 'STRING'; in?: string[]; value?: string }
  | { code: string; type: 'NUMBER'; gte?: number; lte?: number };

export function buildWhereByFilters(
  filters: Filter[],
): Prisma.ProductWhereInput {
  const AND: Prisma.ProductWhereInput[] = [];
  for (const f of filters) {
    AND.push({
      attributeValues: {
        some: {
          attribute: { code: f.code },
          ...(f.type === 'BOOLEAN' ? { boolValue: (f as any).value } : {}),
          ...(f.type === 'STRING'
            ? { stringValue: { in: (f as any).in ?? [(f as any).value] } }
            : {}),
          ...(f.type === 'NUMBER'
            ? {
                numberValue: {
                  ...((f as any).gte != null ? { gte: (f as any).gte } : {}),
                  ...((f as any).lte != null ? { lte: (f as any).lte } : {}),
                },
              }
            : {}),
        },
      },
    });
  }
  return AND.length ? { AND } : {};
}
