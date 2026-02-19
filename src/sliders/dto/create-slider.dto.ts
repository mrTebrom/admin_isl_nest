// src/slider/dto/create-slider.dto.ts
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';

export class CreateSliderDto {
  @IsString({ message: 'image должен быть строкой' })
  @IsNotEmpty({ message: 'image обязателен' })
  @Matches(/^((https?:\/\/).+|\/.+)$/, {
    message:
      'image должен быть абсолютным URL (http/https) или начинаться с "/"',
  })
  image: string;

  @IsOptional()
  @IsString({ message: 'link должен быть строкой' })
  @Matches(/^((https?:\/\/).+|\/.+)$/, {
    message:
      'link должен быть абсолютным URL (http/https) или начинаться с "/"',
  })
  link: string;

  @IsString({ message: 'alt должен быть строкой' })
  @IsNotEmpty({ message: 'alt обязателен' })
  @MinLength(2, { message: 'alt минимум 2 символа' })
  @MaxLength(120, { message: 'alt максимум 120 символов' })
  alt: string;
}
