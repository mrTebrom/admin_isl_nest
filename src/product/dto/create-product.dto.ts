import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  IsNumber,
  IsArray,
  IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateProductDto {
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  images: string[];

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsOptional()
  description?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoryId: number;

  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Цена должна быть числом, не более 2 знаков после запятой' },
  )
  @Min(0)
  price: number;

  // Поля для вариантов товаров
  @IsBoolean()
  @IsOptional()
  isVariantParent?: boolean;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  parentId?: number;

  @IsString()
  @IsOptional()
  variantName?: string;

  @IsString()
  @IsOptional()
  sku?: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsOptional()
  stock?: number;

  attributes: any;
}
