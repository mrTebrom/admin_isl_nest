// src/global-discont/global-discont.service.ts
import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateGlobalDiscontDto,
  DiscountModeDto,
} from './dto/create-global-discont.dto';
import { Prisma, DiscountMode } from '@prisma/client';

function validateValue(mode: DiscountModeDto, value: number) {
  if (mode === DiscountModeDto.PERCENT) {
    if (!(value > 0 && value <= 100)) {
      throw new BadRequestException(
        'Для PERCENT значение value должно быть в диапазоне (0; 100].',
      );
    }
  } else {
    if (value < 0) {
      throw new BadRequestException(
        'Для FIXED значение value не может быть отрицательным.',
      );
    }
  }
}

@Injectable()
export class GlobalDiscontService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Создать запись глобальной скидки.
   * Если isActive=true — делаем её единственной активной (в транзакции).
   */
  async create(dto: CreateGlobalDiscontDto) {
    const mode = dto.discountMode ?? DiscountModeDto.PERCENT;
    validateValue(mode, dto.value);

    const discountMode = mode as DiscountMode; // приведение к enum Prisma

    if (dto.isActive) {
      return this.prisma.$transaction(async (tx) => {
        // выключаем все активные
        await tx.globalDiscont.updateMany({
          data: { isActive: false },
          where: { isActive: true },
        });

        // создаём новую активную
        return tx.globalDiscont.create({
          data: {
            discont: dto.discont ?? 'discont',
            discountMode,
            value: new Prisma.Decimal(dto.value),
            isActive: true,
          },
        });
      });
    }

    // создание неактивной записи
    return this.prisma.globalDiscont.create({
      data: {
        discont: dto.discont ?? 'discont',
        discountMode,
        value: new Prisma.Decimal(dto.value),
        isActive: dto.isActive ?? false,
      },
    });
  }

  /**
   * Текущая скидка: последняя активная запись.
   * Сортировка по id убыванию (надёжно даже без updatedAt).
   */
  findCurrent() {
    return this.prisma.globalDiscont.findFirst({
      where: {
        isActive: true,
      },
      orderBy: [
        { id: 'desc' }, // Только безопасные поля
      ],
    });
  }

  /**
   * Удаление по id.
   */
  async remove(id: number) {
    const row = await this.prisma.globalDiscont.findUnique({ where: { id } });
    if (!row) {
      throw new NotFoundException('GlobalDiscont не найден.');
    }
    await this.prisma.globalDiscont.delete({ where: { id } });
  }
}
