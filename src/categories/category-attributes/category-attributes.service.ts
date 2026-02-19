// src/categories/category-attributes/category-attributes.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { BindAttributeDto } from './dto/bind-attribute.dto';

@Injectable()
export class CategoryAttributesService {
  constructor(private prisma: PrismaService) {}

  async bind(categoryId: number, dto: BindAttributeDto) {
    // проверим наличие
    const [cat, attr] = await Promise.all([
      this.prisma.category.findUnique({ where: { id: categoryId } }),
      this.prisma.attribute.findUnique({ where: { id: dto.attributeId } }),
    ]);
    if (!cat) throw new NotFoundException('Category not found');
    if (!attr) throw new NotFoundException('Attribute not found');

    return this.prisma.categoryAttribute.upsert({
      where: {
        categoryId_attributeId: { categoryId, attributeId: dto.attributeId },
      },
      update: {
        isRequired: dto.isRequired ?? undefined,
        isFilterable: dto.isFilterable ?? undefined,
        sortOrder: dto.sortOrder ?? undefined,
      },
      create: {
        categoryId,
        attributeId: dto.attributeId,
        isRequired: dto.isRequired ?? false,
        isFilterable: dto.isFilterable ?? true,
        sortOrder: dto.sortOrder ?? 0,
      },
      include: { attribute: true },
    });
  }

  list(categoryId: number) {
    return this.prisma.categoryAttribute.findMany({
      where: { categoryId },
      orderBy: { sortOrder: 'asc' },
      include: { attribute: true },
    });
  }

  update(categoryId: number, attributeId: number, dto: BindAttributeDto) {
    return this.prisma.categoryAttribute.update({
      where: { categoryId_attributeId: { categoryId, attributeId } },
      data: {
        isRequired: dto.isRequired ?? undefined,
        isFilterable: dto.isFilterable ?? undefined,
        sortOrder: dto.sortOrder ?? undefined,
      },
      include: { attribute: true },
    });
  }

  unbind(categoryId: number, attributeId: number) {
    return this.prisma.categoryAttribute.delete({
      where: { categoryId_attributeId: { categoryId, attributeId } },
    });
  }

  // «паспорт фильтров» для UI
  async getFilterMeta(categoryId: number) {
    const list = await this.list(categoryId);
    return list.map((ca) => {
      const a = ca.attribute;
      return {
        code: a.code,
        label: a.name,
        type: a.type,
        isRequired: ca.isRequired,
        isFilterable: ca.isFilterable,
        sortOrder: ca.sortOrder,
        unit: a.unit,
        options: a.stringOptions,
        min: a.minNumber,
        max: a.maxNumber,
        step: a.stepNumber ?? 1,
      };
    });
  }
}
