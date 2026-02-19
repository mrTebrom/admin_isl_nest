// src/products/product-attributes/product-attributes.controller.ts
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { ProductAttributesService } from './product-attributes.service';
import { SetValuesDto } from './dto/set-values.dto';

@Controller('product/:productId/attributes')
export class ProductAttributesController {
  constructor(private service: ProductAttributesService) {}

  @Get()
  list(@Param('productId', ParseIntPipe) productId: number) {
    return this.service.getValues(productId);
  }

  @Post()
  set(
    @Param('productId', ParseIntPipe) productId: number,
    @Body() dto: SetValuesDto,
  ) {
    return this.service.setValues(productId, dto);
  }
}
