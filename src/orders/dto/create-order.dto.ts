import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateOrderItemDto {
  @IsInt() @Min(1) productId!: number;
  @IsInt() @Min(1) qty!: number;
  @IsInt() @IsOptional() variantId?: number;
  @IsString() @IsOptional() variantName?: string;
}

export class CreateOrderDto {
  @IsString() @IsNotEmpty() customerName!: string;
  @IsString() @IsNotEmpty() phone!: string;
  @IsEmail() @IsOptional() email?: string;
  @IsString() @IsOptional() comment?: string;
  @IsString() @IsOptional() address?: string;

  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  @ArrayMinSize(1)
  items!: CreateOrderItemDto[];
}
