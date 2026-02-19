// src/sliders/sliders.service.ts
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { Prisma, Slider } from '@prisma/client';
import { CreateSliderDto } from './dto/create-slider.dto';
import { UpdateSliderDto } from './dto/update-slider.dto';

@Injectable()
export class SlidersService {
  constructor(private readonly prisma: PrismaService) {}

  // Создать слайд
  async create(dto: CreateSliderDto): Promise<Slider> {
    return this.prisma.slider.create({
      data: dto,
    });
  }

  // Вернуть все слайды (для админки и клиента)
  async findAll(): Promise<Slider[]> {
    return this.prisma.slider.findMany({
      orderBy: { id: 'asc' }, // подряд для клиента
    });
  }

  // Один слайд по id
  async findOne(id: number): Promise<Slider> {
    const slide = await this.prisma.slider.findUnique({ where: { id } });
    if (!slide)
      throw new HttpException('Слайд не найден', HttpStatus.NOT_FOUND);
    return slide;
  }

  // Обновить слайд
  async update(id: number, dto: UpdateSliderDto): Promise<Slider> {
    try {
      return await this.prisma.slider.update({ where: { id }, data: dto });
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2025'
      ) {
        throw new HttpException('Слайд не найден', HttpStatus.NOT_FOUND);
      }
      throw e;
    }
  }

  // Удалить слайд
  async remove(id: number): Promise<{ success: true }> {
    try {
      await this.prisma.slider.delete({ where: { id } });
      return { success: true };
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2025'
      ) {
        throw new HttpException('Слайд не найден', HttpStatus.NOT_FOUND);
      }
      throw e;
    }
  }
}
