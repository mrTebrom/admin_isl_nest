// src/global-discont/dto/create-global-discont.dto.ts
import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum DiscontTypeDto {
  discont = 'discont',
  invisible = 'invisible',
}

export enum DiscountModeDto {
  PERCENT = 'PERCENT',
  FIXED = 'FIXED',
}

export class CreateGlobalDiscontDto {
  @IsEnum(DiscontTypeDto)
  @IsOptional()
  discont?: DiscontTypeDto = DiscontTypeDto.discont;

  @IsEnum(DiscountModeDto)
  @IsOptional()
  discountMode?: DiscountModeDto = DiscountModeDto.PERCENT;

  // value: для PERCENT — проценты (0<..<=100), для FIXED — сумма >=0 (валюта каталога)
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  value!: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean = false;
}
