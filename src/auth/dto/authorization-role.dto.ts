import { IsString, ValidateIf, IsNotEmpty } from 'class-validator';

export class AuthorizationDto {
  @IsString({ message: 'Email должен быть строкой' })
  @IsNotEmpty({ message: 'Email не должен быть пустым' })
  @ValidateIf((o) => !o.phone)
  email?: string;

  @IsString({ message: 'Телефон должен быть строкой' })
  @IsNotEmpty({ message: 'Телефон не должен быть пустым' })
  @ValidateIf((o) => !o.email)
  phone?: string;

  @IsString({ message: 'Пароль должен быть строкой' })
  @IsNotEmpty({ message: 'Пароль не должен быть пустым' })
  password: string;
}
