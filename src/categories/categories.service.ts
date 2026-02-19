import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Category, Prisma } from '@prisma/client';

@Injectable()
export class CategoriesService {
  constructor(private prisma: PrismaService) {}
  async create(dto: CreateCategoryDto): Promise<Category> {
    const exit = await this.isExit(dto.name);
    if (exit) {
      throw new HttpException(
        `Категория с именем ${dto.name} уже существует`,
        HttpStatus.BAD_REQUEST,
      );
    }
    const category = await this.prisma.category.create({
      data: dto,
    });
    return category;
  }

  async findAll(): Promise<Category[]> {
    return this.prisma.category.findMany({
      orderBy: { id: 'asc' },
      include: {
        _count: { select: { products: true, attributes: true } },
        attributes: true,
      },
    });
  }

  findOne(id: number): Promise<Category> {
    const category = this.prisma.category.findUnique({
      where: { id },
    });
    if (!category) {
      throw new HttpException('Категория не найдена', HttpStatus.NOT_FOUND);
    }
    return category;
  }

  async update(id: number, dto: UpdateCategoryDto) {
    const exit = await this.isExit(dto.name, id);
    console.log('Exit:', exit);
    if (exit) {
      throw new HttpException(
        `Категория с именем ${dto.name} уже существует`,
        HttpStatus.BAD_REQUEST,
      );
    }
    return this.prisma.category.update({
      where: { id },
      data: dto,
    });
  }

  remove(id: number) {
    const category = this.prisma.category.delete({
      where: { id },
    });
    if (!category) {
      throw new HttpException('Категория не найдена', HttpStatus.NOT_FOUND);
    }
    return category;
  }

  private async isExit(name: string, id?: number) {
    const whereConditions: Prisma.CategoryWhereInput = { name };
    if (id !== undefined) {
      whereConditions['NOT'] = { id };
    }
    const exit = await this.prisma.category.findFirst({
      where: whereConditions,
    });
    return !!exit;
  }
}
