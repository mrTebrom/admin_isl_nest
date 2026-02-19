import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class RegistrationDto {
  @IsString({ message: 'Email должен быть строкой' })
  @IsNotEmpty({ message: 'Email не должен быть пустым' })
  email: string;

  @IsString({ message: 'Телефон должен быть строкой' })
  @IsNotEmpty({ message: 'Телефон не должен быть пустым' })
  phone: string;

  @IsString({ message: 'Пароль должен быть строкой' })
  @IsNotEmpty({ message: 'Пароль не должен быть пустым' })
  password: string;

  @IsString({ message: 'Имя должо быть строкой' })
  @IsOptional()
  username?: string; // Имя пользователя, необязательное поле
}
