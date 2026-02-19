import { IsNotEmpty, IsString, Min, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateVariantDto {
  @IsString()
  @IsNotEmpty()
  variantName: string;

  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Цена должна быть числом, не более 2 знаков после запятой' },
  )
  @Min(0)
  price: number;
}
