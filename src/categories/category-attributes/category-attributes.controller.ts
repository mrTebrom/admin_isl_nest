// src/categories/category-attributes/category-attributes.controller.ts
import {
  Controller,
  Param,
  ParseIntPipe,
  Post,
  Body,
  Get,
  Patch,
  Delete,
} from '@nestjs/common';
import { CategoryAttributesService } from './category-attributes.service';
import { BindAttributeDto } from './dto/bind-attribute.dto';

@Controller('categories/:categoryId/attributes')
export class CategoryAttributesController {
  constructor(private service: CategoryAttributesService) {}

  @Post()
  bind(
    @Param('categoryId', ParseIntPipe) categoryId: number,
    @Body() dto: BindAttributeDto,
  ) {
    return this.service.bind(categoryId, dto);
  }

  @Get()
  list(@Param('categoryId', ParseIntPipe) categoryId: number) {
    return this.service.list(categoryId);
  }

  @Patch(':attributeId')
  update(
    @Param('categoryId', ParseIntPipe) categoryId: number,
    @Param('attributeId', ParseIntPipe) attributeId: number,
    @Body() dto: BindAttributeDto,
  ) {
    return this.service.update(categoryId, attributeId, dto);
  }

  @Delete(':attributeId')
  unbind(
    @Param('categoryId', ParseIntPipe) categoryId: number,
    @Param('attributeId', ParseIntPipe) attributeId: number,
  ) {
    return this.service.unbind(categoryId, attributeId);
  }
}

@Controller('categories/:categoryId/filters')
export class CategoryFiltersController {
  constructor(private service: CategoryAttributesService) {}

  @Get()
  meta(@Param('categoryId', ParseIntPipe) categoryId: number) {
    return this.service.getFilterMeta(categoryId);
  }
}
