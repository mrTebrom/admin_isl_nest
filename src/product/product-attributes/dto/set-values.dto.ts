// src/products/product-attributes/dto/set-values.dto.ts
import { AttributeType } from '@prisma/client';
import {
  IsArray,
  ValidateNested,
  IsString,
  IsEnum,
  IsBoolean,
  IsNumber,
} from 'class-validator';
import { Type } from 'class-transformer';

class AnyAttr {
  @IsString() code!: string;
  // value без жёсткой валидации на уровне DTO
  value!: any;
}

class BooleanAttr {
  @IsString() code!: string;
  @IsEnum(AttributeType) type!: AttributeType; // должен быть BOOLEAN
  @IsBoolean() value!: boolean;
}

class StringAttr {
  @IsString() code!: string;
  @IsEnum(AttributeType) type!: AttributeType; // STRING
  @IsString() value!: string;
}

class NumberAttr {
  @IsString() code!: string;
  @IsEnum(AttributeType) type!: AttributeType; // NUMBER
  @IsNumber() value!: number;
}

export class SetValuesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AnyAttr)
  items!: (BooleanAttr | StringAttr | NumberAttr)[];
}
