// src/categories/category-attributes/dto/bind-attribute.dto.ts
import { IsBoolean, IsInt, IsOptional, Min } from 'class-validator';
export class BindAttributeDto {
  @IsInt() attributeId!: number;
  @IsBoolean() @IsOptional() isRequired?: boolean;
  @IsBoolean() @IsOptional() isFilterable?: boolean;
  @IsInt() @Min(0) @IsOptional() sortOrder?: number;
}
