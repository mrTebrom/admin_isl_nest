import { Module } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CategoriesController } from './categories.controller';
import { CategoryAttributesController } from './category-attributes/category-attributes.controller';
import { CategoryAttributesService } from './category-attributes/category-attributes.service';

@Module({
  controllers: [CategoriesController, CategoryAttributesController],
  providers: [CategoriesService, CategoryAttributesService],
})
export class CategoriesModule {}
