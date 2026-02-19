// src/product/dto/query-product.dto.ts
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Min,
} from 'class-validator';

export class QueryProductDto {
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @IsPositive()
  limit?: number = 20;

  // одиночная категория — для обратной совместимости
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  categoryId?: number;

  // мультивыбор: ?categoryIds=1,2,3
  @Transform(({ value }) =>
    String(value ?? '')
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n)),
  )
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  categoryIds?: number[];

  // фильтр цены
  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  minPrice?: number;

  @Type(() => Number)
  @IsOptional()
  @IsNumber()
  maxPrice?: number;

  // поиск
  @IsString()
  @IsOptional()
  search?: string;

  // сортировка
  @IsOptional()
  @IsIn(['price_asc', 'price_desc', 'created_asc', 'created_desc'])
  sort?: 'price_asc' | 'price_desc' | 'created_asc' | 'created_desc';
}
