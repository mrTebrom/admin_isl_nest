// src/product/product.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ProductService } from './product.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { QueryProductDto } from './dto/query-product.dto';
import { CreateVariantDto } from './dto/create-variant.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { Prisma } from '@prisma/client';

type ProductWithCategory = Prisma.ProductGetPayload<{
  include: { category: true };
}>;
interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

@Controller('product')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  // Создание/обновление/удаление — под защитой
  // @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() dto: CreateProductDto): Promise<ProductWithCategory> {
    return this.productService.create(dto);
  }

  @Get()
  findAll(
    @Query() q: QueryProductDto,
  ): Promise<Paginated<ProductWithCategory>> {
    return this.productService.findAll(q);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<ProductWithCategory> {
    console.log('id', id);
    return this.productService.findOne(id);
  }

  // @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductDto,
  ): Promise<ProductWithCategory> {
    return this.productService.update(id, dto);
  }

  // @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): Promise<{ success: true }> {
    return this.productService.remove(id);
  }

  @Post(':id/images')
  addImages(
    @Param('id', ParseIntPipe) id: number,
    @Body('images') images: string[],
  ): Promise<ProductWithCategory> {
    return this.productService.addImages(id, images);
  }

  @Patch(':id/images/remove')
  removeImage(
    @Param('id', ParseIntPipe) id: number,
    @Body('image') image: string,
  ): Promise<ProductWithCategory> {
    return this.productService.removeImage(id, image);
  }

  // Создать вариант товара
  @Post(':id/variants')
  createVariant(
    @Param('id', ParseIntPipe) parentId: number,
    @Body() dto: CreateVariantDto,
  ): Promise<{ id: number; variantName: string; price: any }> {
    return this.productService.createVariant(parentId, dto);
  }

  // Получить все варианты товара
  @Get(':id/variants')
  getVariants(
    @Param('id', ParseIntPipe) parentId: number,
  ): Promise<{ id: number; variantName: string; price: any }[]> {
    return this.productService.getVariants(parentId);
  }

  // Обновить вариант товара
  @Patch('variants/:variantId')
  updateVariant(
    @Param('variantId', ParseIntPipe) variantId: number,
    @Body() dto: Partial<CreateVariantDto>,
  ): Promise<{ id: number; variantName: string; price: any }> {
    return this.productService.updateVariant(variantId, dto);
  }

  // Удалить вариант товара
  @Delete('variants/:variantId')
  removeVariant(
    @Param('variantId', ParseIntPipe) variantId: number,
  ): Promise<{ success: true }> {
    return this.productService.removeVariant(variantId);
  }
}
