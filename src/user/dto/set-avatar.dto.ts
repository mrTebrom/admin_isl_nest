// src/user/dto/set-avatar.dto.ts
import { IsString, IsNotEmpty, MaxLength } from 'class-validator';

export class SetAvatarDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  avatar!: string; // например: "/uploads/123.png"
}
