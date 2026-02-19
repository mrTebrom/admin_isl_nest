import {
  HttpException,
  HttpStatus,
  Injectable,
  OnModuleInit,
} from '@nestjs/common';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Brand } from '@prisma/client';

@Injectable()
export class BrandsService implements OnModuleInit {
  constructor(private prisma: PrismaService) {}
  async onModuleInit() {}

  async create(dto: CreateBrandDto): Promise<Brand> {
    const brand = await this.prisma.brand.create({ data: dto });
    return brand;
  }

  async findAll(): Promise<Brand[]> {
    const brands = await this.prisma.brand.findMany();
    return brands;
  }

  async findOne(id: number): Promise<Brand> {
    const brand = await this.prisma.brand.findUnique({ where: { id } });
    if (!brand) {
      throw new HttpException('Брэнд не найден', HttpStatus.NOT_FOUND);
    }
    return brand;
  }

  async update(id: number, dto: UpdateBrandDto): Promise<Brand> {
    const brand = await this.prisma.brand.update({ where: { id }, data: dto });
    return brand;
  }

  async remove(id: number): Promise<Brand> {
    const brand = await this.prisma.brand.delete({ where: { id } });
    return brand;
  }
}
