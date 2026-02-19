// src/attributes/attributes.service.ts
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAttributeDto } from './dto/create-attribute.dto';
import { UpdateAttributeDto } from './dto/update-attribute.dto';

@Injectable()
export class AttributesService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateAttributeDto) {
    return this.prisma.attribute.create({
      data: {
        code: dto.code,
        name: dto.name,
        type: dto.type,
        unit: dto.unit,
        stringOptions: dto.stringOptions ?? [],
        minNumber: dto.minNumber,
        maxNumber: dto.maxNumber,
        stepNumber: dto.stepNumber,
      },
    });
  }

  findAll(
    params: {
      q?: string;
      type?: 'BOOLEAN' | 'STRING' | 'NUMBER';
      take?: number;
      skip?: number;
    } = {},
  ) {
    const { q, type, take = 50, skip = 0 } = params;
    return this.prisma.attribute.findMany({
      where: {
        AND: [
          q
            ? {
                OR: [
                  { code: { contains: q, mode: 'insensitive' } },
                  { name: { contains: q, mode: 'insensitive' } },
                ],
              }
            : {},
          type ? { type } : {},
        ],
      },
      orderBy: [{ name: 'asc' }],
      take,
      skip,
    });
  }

  async findOne(id: number) {
    const attr = await this.prisma.attribute.findUnique({ where: { id } });
    if (!attr) throw new NotFoundException('Attribute not found');
    return attr;
  }

  async update(id: number, dto: UpdateAttributeDto) {
    await this.findOne(id);
    return this.prisma.attribute.update({
      where: { id },
      data: {
        code: dto.code,
        name: dto.name,
        type: dto.type,
        unit: dto.unit,
        stringOptions: dto.stringOptions,
        minNumber: dto.minNumber,
        maxNumber: dto.maxNumber,
        stepNumber: dto.stepNumber,
      },
    });
  }

  async remove(id: number) {
    // Если хочешь «безопасное удаление», проверь использование:
    const inUse = await this.prisma.categoryAttribute.count({
      where: { attributeId: id },
    });
    if (inUse)
      throw new BadRequestException('Attribute is bound to categories');
    return this.prisma.attribute.delete({ where: { id } });
  }
}
