// src/products/product-attributes/product-attributes.service.ts
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { SetValuesDto } from './dto/set-values.dto';
import { AttributeType } from '@prisma/client';

@Injectable()
export class ProductAttributesService {
  constructor(private prisma: PrismaService) {}

  async setValues(productId: number, dto: SetValuesDto) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) throw new NotFoundException('Product not found');

    // Загружаем все атрибуты разом по code
    const codes = [...new Set(dto.items.map((i) => String(i.code)))];
    const attrs = await this.prisma.attribute.findMany({
      where: { code: { in: codes } },
    });
    const byCode = new Map(attrs.map((a) => [a.code, a]));

    return this.prisma.$transaction(async (tx) => {
      for (const i of dto.items) {
        const code = String((i as any).code);
        const attr = byCode.get(code);
        if (!attr) {
          throw new BadRequestException(`Unknown attribute: ${code}`);
        }

        // Приводим value в зависимости от attr.type (а НЕ от i.type)
        let boolValue: boolean | null = null;
        let stringValue: string | null = null;
        let numberValue: number | null = null;

        if (attr.type === AttributeType.BOOLEAN) {
          const v = (i as any).value;
          // поддержка true/false, "true"/"false", 1/0, "1"/"0", "on"/"off"
          boolValue =
            v === true || v === 'true' || v === 1 || v === '1' || v === 'on';
        } else if (attr.type === AttributeType.STRING) {
          const v = String((i as any).value ?? '');
          if (
            Array.isArray(attr.stringOptions) &&
            attr.stringOptions.length > 0
          ) {
            if (!attr.stringOptions.includes(v)) {
              throw new BadRequestException(
                `Invalid value for ${code}: ${v} (allowed: ${attr.stringOptions.join(', ')})`,
              );
            }
          }
          stringValue = v;
        } else if (attr.type === AttributeType.NUMBER) {
          const raw = (i as any).value;
          const n = typeof raw === 'number' ? raw : Number(raw);
          if (!Number.isFinite(n)) {
            throw new BadRequestException(`${code} must be a number`);
          }
          if (attr.minNumber != null && n < attr.minNumber) {
            throw new BadRequestException(`${code} < min ${attr.minNumber}`);
          }
          if (attr.maxNumber != null && n > attr.maxNumber) {
            throw new BadRequestException(`${code} > max ${attr.maxNumber}`);
          }
          numberValue = n;
        } else {
          throw new BadRequestException(
            `Unsupported attribute type for ${code}: ${attr.type}`,
          );
        }

        await tx.productAttributeValue.upsert({
          where: { productId_attributeId: { productId, attributeId: attr.id } },
          update: { type: attr.type, boolValue, stringValue, numberValue },
          create: {
            productId,
            attributeId: attr.id,
            type: attr.type,
            boolValue,
            stringValue,
            numberValue,
          },
        });
      }

      return tx.product.findUnique({
        where: { id: productId },
        include: { attributeValues: { include: { attribute: true } } },
      });
    });
  }

  getValues(productId: number) {
    return this.prisma.productAttributeValue.findMany({
      where: { productId },
      include: { attribute: true },
      orderBy: { attributeId: 'asc' },
    });
  }
}
