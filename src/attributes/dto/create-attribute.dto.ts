// src/attributes/dto/create-attribute.dto.ts
import {
  IsEnum,
  IsOptional,
  IsString,
  IsArray,
  IsNumber,
  IsIn,
  Min,
  Max,
  IsNotEmpty,
} from 'class-validator';
import { AttributeType } from '@prisma/client';

export class CreateAttributeDto {
  @IsString()
  @IsNotEmpty()
  code!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsEnum(AttributeType)
  type!: AttributeType;

  @IsString()
  @IsOptional()
  unit?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  stringOptions?: string[]; // в БД будет [] по умолчанию

  @IsNumber()
  @IsOptional()
  minNumber?: number;

  @IsNumber()
  @IsOptional()
  maxNumber?: number;

  @IsNumber()
  @IsOptional()
  stepNumber?: number;
}
