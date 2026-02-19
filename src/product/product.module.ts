import { Module } from '@nestjs/common';
import { ProductService } from './product.service';
import { ProductController } from './product.controller';
import { ProductAttributesController } from './product-attributes/product-attributes.controller';
import { ProductAttributesService } from './product-attributes/product-attributes.service';

@Module({
  controllers: [ProductController, ProductAttributesController],
  providers: [ProductService, ProductAttributesService],
})
export class ProductModule {}
