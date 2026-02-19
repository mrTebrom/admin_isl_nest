import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { CreateLeaderDto } from './dto/create-leader.dto';
import { UpdateLeaderDto } from './dto/update-leader.dto';

type LeaderWithProduct = Prisma.LeaderProductGetPayload<{
  include: { product: true };
}>;

@Injectable()
export class LeaderService {
  constructor(private prisma: PrismaService) {}

  private async ensureProductExists(productId: number) {
    const exists = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!exists) {
      throw new HttpException('Товар не найден', HttpStatus.BAD_REQUEST);
    }
  }

  /** Создать лидера. Если order не передан — добавим в конец. Если передан — вставим в нужное место и сдвинем остальных. */
  async create(dto: CreateLeaderDto): Promise<LeaderWithProduct> {
    await this.ensureProductExists(dto.productId);

    return this.prisma.$transaction(async (tx) => {
      const count = await tx.leaderProduct.count();
      // разрешаем создавать как в конец (count+1), так и в середину
      const target = Math.max(1, Math.min(dto.order ?? count + 1, count + 1));

      // если вставляем в середину — освободим место, сдвинув вниз всё, что >= target
      await tx.leaderProduct.updateMany({
        where: { order: { gte: target } },
        data: { order: { increment: 1 } },
      });

      // теперь создаём запись на освободившемся месте
      return tx.leaderProduct.create({
        data: { productId: dto.productId, order: target },
        include: { product: true },
      });
    });
  }

  async findAll(): Promise<LeaderWithProduct[]> {
    return this.prisma.leaderProduct.findMany({
      orderBy: { order: 'asc' },
      include: { product: true },
    });
  }

  async findOne(id: number): Promise<LeaderWithProduct> {
    const row = await this.prisma.leaderProduct.findUnique({
      where: { id },
      include: { product: true },
    });
    if (!row)
      throw new HttpException('Запись не найдена', HttpStatus.NOT_FOUND);
    return row;
  }

  async update(id: number, dto: UpdateLeaderDto): Promise<LeaderWithProduct> {
    if (dto.productId) await this.ensureProductExists(dto.productId);
    try {
      return await this.prisma.leaderProduct.update({
        where: { id },
        data: dto,
        include: { product: true },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError) {
        if (e.code === 'P2025') {
          throw new HttpException('Запись не найдена', HttpStatus.NOT_FOUND);
        }
        if (e.code === 'P2002') {
          throw new HttpException(
            'Дублирующий productId или order',
            HttpStatus.BAD_REQUEST,
          );
        }
      }
      throw e;
    }
  }

  /** Удаление с компактацией ордеров (всё, что выше, сдвигаем на -1) */
  async remove(id: number): Promise<{ success: true }> {
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.leaderProduct.findUnique({ where: { id } });
      if (!row) {
        throw new HttpException('Запись не найдена', HttpStatus.NOT_FOUND);
      }

      await tx.leaderProduct.delete({ where: { id } });

      await tx.leaderProduct.updateMany({
        where: { order: { gt: row.order } },
        data: { order: { decrement: 1 } },
      });

      return { success: true };
    });
  }

  /** Переместить запись на новую позицию, безопасно для уникального индекса */
  async reorder(id: number, toOrder: number): Promise<LeaderWithProduct> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.leaderProduct.findUnique({ where: { id } });
      if (!current)
        throw new HttpException('Запись не найдена', HttpStatus.NOT_FOUND);

      const count = await tx.leaderProduct.count();
      const fromOrder = current.order;
      const newOrder = Math.max(1, Math.min(toOrder, count));

      if (newOrder === fromOrder) return current as any;

      const TEMP_ORDER = -9999;
      // шаг 1. временно убираем перемещаемую запись
      await tx.leaderProduct.update({
        where: { id },
        data: { order: TEMP_ORDER },
      });

      if (newOrder < fromOrder) {
        // вверх
        await tx.leaderProduct.updateMany({
          where: { order: { gte: newOrder, lt: fromOrder } },
          data: { order: { increment: 1000 } }, // 1. все сдвигаем в "безопасную зону"
        });
        await tx.leaderProduct.updateMany({
          where: { order: { gte: newOrder + 1000, lt: fromOrder + 1000 } },
          data: { order: { decrement: 999 } }, // 2. нормализуем обратно (+1 к каждому)
        });
      } else {
        // вниз
        await tx.leaderProduct.updateMany({
          where: { order: { gt: fromOrder, lte: newOrder } },
          data: { order: { decrement: 1000 } },
        });
        await tx.leaderProduct.updateMany({
          where: { order: { gt: fromOrder - 1000, lte: newOrder - 1000 } },
          data: { order: { increment: 999 } },
        });
      }

      // шаг 3. возвращаем перемещаемую запись
      return tx.leaderProduct.update({
        where: { id },
        data: { order: newOrder },
        include: { product: true },
      });
    });
  }
}
