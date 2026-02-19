// src/product/product.service.ts
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { QueryProductDto } from './dto/query-product.dto';
import { CreateVariantDto } from './dto/create-variant.dto';
import { Prisma } from '@prisma/client';

type ProductWithCategory = Prisma.ProductGetPayload<{
  include: { category: true };
}> & {
  variants?: { id: number; variantName: string; price: any }[];
};
interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

@Injectable()
export class ProductService {
  constructor(private prisma: PrismaService) {}

  private async ensureCategoryExists(categoryId: number) {
    const exists = await this.prisma.category.findUnique({
      where: { id: categoryId },
    });
    if (!exists) {
      throw new HttpException('Категория не найдена', HttpStatus.BAD_REQUEST);
    }
  }

  // product.service.ts
  async create(dto: CreateProductDto): Promise<ProductWithCategory> {
    await this.ensureCategoryExists(dto.categoryId);

    // больше НЕ принимаем attributes на этапе создания
    const { attributes: _ignore, ...rest } = dto;

    const product = await this.prisma.product.create({
      data: rest, // title, description, categoryId, price, images
      include: { category: true },
    });

    return product;
  }

  // ⬇️ q делаем опциональным, чтобы исключить TS "An argument for 'q' was not provided."
  async findAll(q?: QueryProductDto): Promise<Paginated<ProductWithCategory>> {
    const page = Number(q?.page ?? 1);
    const limit = Number(q?.limit ?? 20);

    // построение where
    const where: Prisma.ProductWhereInput = {
      // категории: либо IN, либо одиночная
      ...(q?.categoryIds?.length
        ? { categoryId: { in: q.categoryIds } }
        : q?.categoryId
          ? { categoryId: q.categoryId }
          : {}),

      // поиск
      ...(q?.search
        ? {
            OR: [
              {
                title: {
                  contains: q.search,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
              {
                description: {
                  contains: q.search,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
            ],
          }
        : {}),

      // цена (Decimal!)
      ...(q?.minPrice != null || q?.maxPrice != null
        ? {
            price: {
              ...(q?.minPrice != null
                ? { gte: new Prisma.Decimal(q.minPrice) }
                : {}),
              ...(q?.maxPrice != null
                ? { lte: new Prisma.Decimal(q.maxPrice) }
                : {}),
            },
          }
        : {}),
    };

    // сортировка
    let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' };
    switch (q?.sort) {
      case 'price_asc':
        orderBy = { price: 'asc' };
        break;
      case 'price_desc':
        orderBy = { price: 'desc' };
        break;
      case 'created_asc':
        orderBy = { createdAt: 'asc' };
        break;
      case 'created_desc':
      default:
        orderBy = { createdAt: 'desc' };
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        include: { category: true },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.product.count({ where }),
    ]);

    // Загружаем варианты для всех товаров
    const productIds = items.map((item) => item.id);
    const variants =
      productIds.length > 0
        ? await this.prisma.productVariant.findMany({
            where: { productId: { in: productIds } },
            select: {
              id: true,
              variantName: true,
              price: true,
              productId: true,
            },
            orderBy: { variantName: 'asc' },
          })
        : [];

    // Группируем варианты по productId
    const variantsByProductId = variants.reduce(
      (acc, variant) => {
        if (!acc[variant.productId]) {
          acc[variant.productId] = [];
        }
        acc[variant.productId].push({
          id: variant.id,
          variantName: variant.variantName,
          price: variant.price,
        });
        return acc;
      },
      {} as Record<number, { id: number; variantName: string; price: any }[]>,
    );

    // Добавляем варианты к товарам
    const itemsWithVariants = items.map((item) => ({
      ...item,
      variants: variantsByProductId[item.id] || [],
    }));

    return {
      items: itemsWithVariants,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number): Promise<ProductWithCategory> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        attributeValues: {
          include: { attribute: true },
        },
      },
    });
    if (!product) {
      throw new HttpException('Продукт не найден', HttpStatus.NOT_FOUND);
    }
    // Подтягиваем варианты из новой таблицы ProductVariant
    const variants = await this.prisma.productVariant.findMany({
      where: { productId: id },
      select: { id: true, variantName: true, price: true },
      orderBy: { variantName: 'asc' },
    });
    return { ...(product as any), variants } as unknown as ProductWithCategory;
  }

  async update(
    id: number,
    dto: UpdateProductDto,
  ): Promise<ProductWithCategory> {
    if (dto.categoryId) {
      await this.ensureCategoryExists(dto.categoryId);
    }
    try {
      return await this.prisma.product.update({
        where: { id },
        data: dto,
        include: { category: true },
      });
    } catch {
      throw new HttpException('Продукт не найден', HttpStatus.NOT_FOUND);
    }
  }

  async remove(id: number): Promise<{ success: true }> {
    try {
      await this.prisma.product.delete({ where: { id } });
      return { success: true };
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2025'
      ) {
        throw new HttpException('Продукт не найден', HttpStatus.NOT_FOUND);
      }
      throw e;
    }
  }

  async addImages(id: number, images: string[]): Promise<ProductWithCategory> {
    if (!Array.isArray(images) || images.length === 0) {
      throw new HttpException(
        'Нужен непустой массив images',
        HttpStatus.BAD_REQUEST,
      );
    }

    const prod = await this.prisma.product.findUnique({
      where: { id },
      select: { images: true },
    });
    if (!prod)
      throw new HttpException('Продукт не найден', HttpStatus.NOT_FOUND);

    const toAdd = images.filter((u) => !prod.images.includes(u));
    if (toAdd.length === 0) {
      // нечего добавлять — просто вернуть актуальный продукт
      return (await this.prisma.product.findUnique({
        where: { id },
        include: { category: true },
      })) as ProductWithCategory;
    }

    await this.prisma.product.update({
      where: { id },
      data: { images: { push: toAdd } },
    });

    return (await this.prisma.product.findUnique({
      where: { id },
      include: { category: true },
    })) as ProductWithCategory;
  }

  // Мини-метод: удалить один URL из массива images
  async removeImage(id: number, image: string): Promise<ProductWithCategory> {
    if (!image) {
      throw new HttpException('Пустой image', HttpStatus.BAD_REQUEST);
    }

    const prod = await this.prisma.product.findUnique({
      where: { id },
      select: { images: true },
    });
    if (!prod)
      throw new HttpException('Продукт не найден', HttpStatus.NOT_FOUND);

    const next = prod.images.filter((u) => u !== image);
    await this.prisma.product.update({
      where: { id },
      data: { images: { set: next } }, // у scalar list нет "remove", делаем полную замену
    });

    return (await this.prisma.product.findUnique({
      where: { id },
      include: { category: true },
    })) as ProductWithCategory;
  }

  // Создать вариант товара (V2: отдельная таблица ProductVariant)
  async createVariant(parentId: number, dto: CreateVariantDto): Promise<any> {
    const parent = await this.prisma.product.findUnique({
      where: { id: parentId },
    });
    if (!parent) {
      throw new HttpException(
        'Родительский товар не найден',
        HttpStatus.NOT_FOUND,
      );
    }
    const created = await this.prisma.productVariant.create({
      data: {
        productId: parentId,
        variantName: dto.variantName,
        price: new Prisma.Decimal(dto.price as any),
      },
      select: { id: true, variantName: true, price: true },
    });
    return created;
  }

  // Получить все варианты товара (V2)
  async getVariants(
    parentId: number,
  ): Promise<{ id: number; variantName: string; price: any }[]> {
    const parent = await this.prisma.product.findUnique({
      where: { id: parentId },
    });
    if (!parent) {
      throw new HttpException('Товар не найден', HttpStatus.NOT_FOUND);
    }
    return this.prisma.productVariant.findMany({
      where: { productId: parentId },
      select: { id: true, variantName: true, price: true },
      orderBy: { variantName: 'asc' },
    });
  }

  // Обновить вариант товара (V2)
  async updateVariant(
    variantId: number,
    dto: Partial<CreateVariantDto>,
  ): Promise<{ id: number; variantName: string; price: any }> {
    // Проверим наличие
    const exists = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
    });
    if (!exists) {
      throw new HttpException('Вариант товара не найден', HttpStatus.NOT_FOUND);
    }

    const updated = await this.prisma.productVariant.update({
      where: { id: variantId },
      data: {
        ...(dto.variantName ? { variantName: dto.variantName } : {}),
        ...(dto.price != null
          ? { price: new Prisma.Decimal(dto.price as any) }
          : {}),
      },
      select: { id: true, variantName: true, price: true },
    });
    return updated;
  }

  // Удалить вариант товара (V2)
  async removeVariant(variantId: number): Promise<{ success: true }> {
    const variant = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
    });
    if (!variant) {
      throw new HttpException('Вариант товара не найден', HttpStatus.NOT_FOUND);
    }
    await this.prisma.productVariant.delete({ where: { id: variantId } });
    return { success: true };
  }
}
